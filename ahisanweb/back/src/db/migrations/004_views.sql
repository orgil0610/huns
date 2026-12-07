-- 004_views.sql: animal_overview adds the computed fields the UI shows on every animal card.
-- If columns are added to animals later, recreate this view in a new migration.
CREATE VIEW animal_overview AS
SELECT a.*,
  (a.birth_date > (current_date - INTERVAL '1 year'))                        AS is_young,
  (EXTRACT(year FROM age(current_date, a.birth_date)) * 12
   + EXTRACT(month FROM age(current_date, a.birth_date)))::int               AS age_months,
  lw.weight_kg                                                               AS latest_weight_kg,
  CASE
    WHEN EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id AND v.administered_on IS NULL AND v.due_on < current_date) THEN 'overdue'
    WHEN EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id AND v.administered_on IS NULL) THEN 'upcoming'
    WHEN EXISTS (SELECT 1 FROM vaccinations v WHERE v.animal_id = a.id AND v.administered_on IS NOT NULL) THEN 'up_to_date'
    ELSE 'no_record'
  END AS vaccination_status
FROM animals a
LEFT JOIN LATERAL (
  SELECT weight_kg FROM animal_weights w WHERE w.animal_id = a.id ORDER BY recorded_on DESC LIMIT 1
) lw ON true;
