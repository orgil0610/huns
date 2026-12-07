const { query } = require('../config/db');

// Dashboard: five species cards with registered-animal breakdowns and vaccination summary.
exports.dashboard = async (id) => {
  const [cards, reminders, open, listings] = await Promise.all([
    query(`SELECT s.code AS species_code, s.mongolian_name, s.english_name, s.young_name, COALESCE(c.head_count, 0)::int AS head_count,
        count(a.id)::int AS recorded,
        count(a.id) FILTER (WHERE a.sex IN ('Mare','Cow','Female','Ewe','Doe'))::int AS females,
        count(a.id) FILTER (WHERE a.sex NOT IN ('Mare','Cow','Female','Ewe','Doe'))::int AS males,
        count(a.id) FILTER (WHERE a.is_young)::int AS young,
        count(a.id) FILTER (WHERE NOT a.is_young)::int AS adult,
        count(a.id) FILTER (WHERE a.vaccination_status = 'up_to_date')::int AS vax_up_to_date,
        count(a.id) FILTER (WHERE a.vaccination_status = 'upcoming')::int AS vax_upcoming,
        count(a.id) FILTER (WHERE a.vaccination_status = 'overdue')::int AS vax_overdue
      FROM species s
      LEFT JOIN herd_counts c ON c.species_code = s.code AND c.herder_id = $1
      LEFT JOIN animal_overview a ON a.species_code = s.code AND a.herder_id = $1
      GROUP BY s.code, s.mongolian_name, s.english_name, s.young_name, s.sort_order, c.head_count ORDER BY s.sort_order`, [id]),
    query(`SELECT v.id, a.tag, v.vaccine, v.due_on, (v.due_on < current_date) AS overdue FROM vaccinations v
      JOIN animals a ON a.id = v.animal_id WHERE a.herder_id = $1 AND v.administered_on IS NULL ORDER BY v.due_on LIMIT 10`, [id]),
    query("SELECT count(*)::int AS n FROM orders WHERE herder_id = $1 AND status <> 'completed'", [id]),
    query('SELECT count(*)::int AS n FROM products WHERE herder_id = $1 AND is_active', [id]),
  ]);
  return { species: cards.rows, total_head: cards.rows.reduce((s, r) => s + r.head_count, 0),
    vaccination_reminders: reminders.rows, open_orders: open.rows[0].n, active_listings: listings.rows[0].n };
};

// Insights page: herd size over time, yearly flows, vaccination coverage and weight growth.
exports.insights = async (id) => {
  const [yearly, coverage, growth] = await Promise.all([
    query('SELECT year, total_head, births, purchases, sales, losses FROM herd_yearly WHERE herder_id = $1 ORDER BY year', [id]),
    query(`SELECT species_code, count(*)::int AS recorded,
        count(*) FILTER (WHERE vaccination_status = 'up_to_date')::int AS up_to_date FROM animal_overview
      WHERE herder_id = $1 GROUP BY species_code`, [id]),
    query(`SELECT a.species_code, ROUND(AVG((l.weight_kg / f.weight_kg - 1) * 100), 1) AS growth_pct
      FROM animals a
      JOIN LATERAL (SELECT weight_kg FROM animal_weights WHERE animal_id = a.id ORDER BY recorded_on ASC LIMIT 1) f ON true
      JOIN LATERAL (SELECT weight_kg FROM animal_weights WHERE animal_id = a.id ORDER BY recorded_on DESC LIMIT 1) l ON true
      WHERE a.herder_id = $1 AND (SELECT count(*) FROM animal_weights w WHERE w.animal_id = a.id) > 1
      GROUP BY a.species_code`, [id]),
  ]);
  return { herd_by_year: yearly.rows, vaccination_coverage: coverage.rows, weight_growth: growth.rows };
};
