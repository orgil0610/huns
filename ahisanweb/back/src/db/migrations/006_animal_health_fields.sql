-- 006_animal_health_fields.sql: animal_overview gains vet_verified, next_due_on and last_vaccinated_on
-- so cards can show a vaccinated check mark, a vet badge and "due in N days" without extra queries.
-- New columns are appended at the end, so existing columns keep their position.
CREATE OR REPLACE VIEW animal_overview AS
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
  END AS vaccination_status,
  COALESCE(vx.vet_verified, false)                                           AS vet_verified,
  vx.next_due_on,
  vx.last_vaccinated_on
FROM animals a
LEFT JOIN LATERAL (
  SELECT weight_kg FROM animal_weights w WHERE w.animal_id = a.id ORDER BY recorded_on DESC LIMIT 1
) lw ON true
LEFT JOIN LATERAL (
  SELECT bool_or(v.verified_by_vet)                              AS vet_verified,
         min(v.due_on) FILTER (WHERE v.administered_on IS NULL)  AS next_due_on,
         max(v.administered_on)                                  AS last_vaccinated_on
  FROM vaccinations v WHERE v.animal_id = a.id
) vx ON true;
