const { query, tx } = require('../config/db');
const herders = require('./herders');
const { bad } = require('../utils/httpError');

const LIST_COLS = `a.id, a.tag, a.species_code, a.breed, a.sex, a.purpose, a.birth_date, a.age_months, a.is_young,
  a.status, a.is_public, a.latest_weight_kg, a.vaccination_status, a.vet_verified, a.next_due_on, a.last_vaccinated_on, a.registered_at,
  (SELECT ph.url FROM animal_photos ph WHERE ph.animal_id = a.id ORDER BY ph.taken_on DESC, ph.created_at DESC LIMIT 1) AS photo_url,
  (SELECT ph.taken_on FROM animal_photos ph WHERE ph.animal_id = a.id ORDER BY ph.taken_on DESC, ph.created_at DESC LIMIT 1) AS photo_taken_on,
  (SELECT count(*)::int FROM animal_photos ph WHERE ph.animal_id = a.id) AS photo_count`;

// Shared filter builder: every value is bound as a parameter.
function filters(f, p, w) {
  const add = (sql, v) => { p.push(v); w.push(sql.replace('?', '$' + p.length)); };
  if (f.species) add('a.species_code = ?', f.species);
  if (f.stage === 'young') w.push('a.is_young'); else if (f.stage === 'adult') w.push('NOT a.is_young');
  if (f.sex) add('a.sex = ?', f.sex);
  if (f.breed) add('a.breed = ?', f.breed);
  if (f.vaccination) add('a.vaccination_status = ?', f.vaccination);
  if (f.forSale === 'true') w.push("a.status = 'for_sale'");
  if (f.breeding === 'true') w.push("a.purpose = 'Breeding'");
  // "Recently registered" = the two newest animals of the same species, as in the app.
  if (f.recent === 'true') w.push(`a.id IN (SELECT r.id FROM animals r WHERE r.herder_id = a.herder_id
    AND r.species_code = a.species_code ORDER BY r.registered_at DESC LIMIT 2)`);
}

exports.listForHerder = async (herderId, f) => {
  const p = [herderId], w = ['a.herder_id = $1'];
  filters(f, p, w);
  return (await query(`SELECT ${LIST_COLS} FROM animal_overview a WHERE ${w.join(' AND ')} ORDER BY a.registered_at DESC`, p)).rows;
};

exports.listPublic = async (f) => {
  const p = [], w = ['a.is_public'];
  filters(f, p, w);
  if (f.herder) { p.push(f.herder); w.push(`h.slug = $${p.length}`); }
  return (await query(`SELECT ${LIST_COLS}, h.slug AS herder_slug, h.display_name AS herder_name, h.province AS herder_province
    FROM animal_overview a JOIN herder_profiles h ON h.user_id = a.herder_id
    WHERE ${w.join(' AND ')} ORDER BY a.registered_at DESC, a.id LIMIT 200`, p)).rows;
};

// scope = { herderId } for the owner, or { publicOnly: true } for customers.
exports.getDetail = async (id, scope) => {
  const p = [id], w = ['a.id = $1'];
  if (scope.herderId) { p.push(scope.herderId); w.push('a.herder_id = $2'); } else w.push('a.is_public');
  const a = (await query(`SELECT a.*, h.slug AS herder_slug, h.display_name AS herder_name, h.province AS herder_province
    FROM animal_overview a JOIN herder_profiles h ON h.user_id = a.herder_id WHERE ${w.join(' AND ')}`, p)).rows[0];
  if (!a) return null;
  const [weights, photos, vax] = await Promise.all([
    query('SELECT id, recorded_on, weight_kg FROM animal_weights WHERE animal_id = $1 ORDER BY recorded_on', [id]),
    query('SELECT id, url, taken_on, caption FROM animal_photos WHERE animal_id = $1 ORDER BY taken_on, created_at', [id]),
    query(`SELECT id, vaccine, due_on, administered_on, verified_by_vet, verified_by,
      CASE WHEN administered_on IS NOT NULL THEN 'done' WHEN due_on < current_date THEN 'overdue' ELSE 'upcoming' END AS status
      FROM vaccinations WHERE animal_id = $1 ORDER BY COALESCE(administered_on, due_on) DESC`, [id]),
  ]);
  if (!scope.herderId) delete a.care_notes; // the herder's private notes are not for customers
  return { ...a, weights: weights.rows, photos: photos.rows, vaccinations: vax.rows };
};

// Registering an animal and its first weight must succeed or fail together.
exports.create = (herderId, a) => tx(async (c) => {
  await herders.lock(c, herderId);
  const n = (await c.query('SELECT count(*)::int AS n FROM animals WHERE herder_id = $1', [herderId])).rows[0].n;
  if (n >= herders.MAX.animals) throw bad(`Нэг малчин ${herders.MAX.animals} хүртэл мал бүртгэнэ.`);
  const row = (await c.query(
    `INSERT INTO animals (herder_id, tag, species_code, breed, sex, purpose, birth_date, care_notes, production_note)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [herderId, a.tag, a.speciesCode, a.breed, a.sex, a.purpose, a.birthDate, a.careNotes, a.productionNote])).rows[0];
  await c.query('INSERT INTO animal_weights (animal_id, recorded_on, weight_kg) VALUES ($1, current_date, $2)', [row.id, a.weightKg]);
  return row.id;
});

exports.update = async (id, herderId, f) => (await query(
  `UPDATE animals SET status = COALESCE($3, status), is_public = COALESCE($4, is_public),
   care_notes = COALESCE($5, care_notes), production_note = COALESCE($6, production_note), purpose = COALESCE($7, purpose)
   WHERE id = $1 AND herder_id = $2 RETURNING id`,
  [id, herderId, f.status, f.isPublic, f.careNotes, f.productionNote, f.purpose])).rows[0];

const owns = async (animalId, herderId) =>
  (await query('SELECT 1 FROM animals WHERE id = $1 AND herder_id = $2', [animalId, herderId])).rowCount > 0;
exports.owns = owns;

exports.addWeight = async (animalId, w) => (await query(
  `INSERT INTO animal_weights (animal_id, recorded_on, weight_kg) VALUES ($1,$2,$3)
   ON CONFLICT (animal_id, recorded_on) DO UPDATE SET weight_kg = EXCLUDED.weight_kg RETURNING *`,
  [animalId, w.recordedOn, w.weightKg])).rows[0];

exports.addPhoto = (animalId, p) => tx(async (c) => {
  await c.query('SELECT 1 FROM animals WHERE id = $1 FOR UPDATE', [animalId]);
  const n = (await c.query('SELECT count(*)::int AS n FROM animal_photos WHERE animal_id = $1', [animalId])).rows[0].n;
  if (n >= herders.MAX.photosPerAnimal) throw bad(`Нэг малд ${herders.MAX.photosPerAnimal} хүртэл зураг хадгална. Хуучнаасаа устгана уу.`);
  return (await c.query('INSERT INTO animal_photos (animal_id, url, taken_on, caption) VALUES ($1,$2,$3,$4) RETURNING *',
    [animalId, p.url, p.takenOn, p.caption])).rows[0];
});

// Returns the deleted row so the controller can remove an uploaded file from disk.
exports.deletePhoto = async (animalId, photoId) => (await query(
  'DELETE FROM animal_photos WHERE id = $1 AND animal_id = $2 RETURNING *', [photoId, animalId])).rows[0];
