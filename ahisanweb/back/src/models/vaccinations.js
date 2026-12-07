const { query, tx } = require('../config/db');
const STATUS = `CASE WHEN v.administered_on IS NOT NULL THEN 'done' WHEN v.due_on < current_date THEN 'overdue' ELSE 'upcoming' END`;

exports.listForHerder = async (herderId) => (await query(
  `SELECT v.id, v.animal_id, a.tag, a.species_code, v.vaccine, v.due_on, v.administered_on, v.verified_by_vet, v.verified_by, ${STATUS} AS status
   FROM vaccinations v JOIN animals a ON a.id = v.animal_id WHERE a.herder_id = $1
   ORDER BY (v.administered_on IS NOT NULL), COALESCE(v.due_on, v.administered_on)`, [herderId])).rows;

exports.create = async (animalId, v) => (await query(
  `INSERT INTO vaccinations (animal_id, vaccine, due_on, administered_on, verified_by_vet, verified_by)
   VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
  [animalId, v.vaccine, v.dueOn, v.administeredOn, v.verifiedByVet, v.verifiedBy])).rows[0];

// Ownership is checked in the same statement.
exports.markDone = async (id, herderId, { administeredOn, verifiedByVet, verifiedBy }) => (await query(
  `UPDATE vaccinations v SET administered_on = $3, verified_by_vet = $4, verified_by = $5
   FROM animals a WHERE v.id = $1 AND a.id = v.animal_id AND a.herder_id = $2 RETURNING v.*`,
  [id, herderId, administeredOn, verifiedByVet, verifiedBy])).rows[0];

// One vaccine for many animals at once, all-or-nothing.
// Given today (administeredOn): a matching pending record of the same vaccine is completed instead of duplicated.
// Scheduled (dueOn): a new pending record is added for each animal.
// Returns null when any animal does not belong to this herder.
exports.createMany = (herderId, animalIds, { vaccine, dueOn, administeredOn }) => tx(async (c) => {
  const owned = (await c.query('SELECT id FROM animals WHERE id = ANY($1::uuid[]) AND herder_id = $2', [animalIds, herderId])).rowCount;
  if (owned !== animalIds.length) return null;
  let completed = new Set();
  if (administeredOn) {
    const r = await c.query(
      `UPDATE vaccinations SET administered_on = $3::date
       WHERE animal_id = ANY($1::uuid[]) AND lower(vaccine) = lower($2) AND administered_on IS NULL RETURNING animal_id`,
      [animalIds, vaccine, administeredOn]);
    completed = new Set(r.rows.map((x) => x.animal_id));
  }
  const rest = animalIds.filter((id) => !completed.has(id));
  if (rest.length) {
    await c.query(
      `INSERT INTO vaccinations (animal_id, vaccine, due_on, administered_on, verified_by_vet, verified_by)
       SELECT unnest($1::uuid[]), $2::text, $3::date, $4::date, false, NULL`,
      [rest, vaccine, administeredOn ? null : dueOn, administeredOn || null]);
  }
  return { animals: animalIds.length, completed: completed.size, created: rest.length };
});
