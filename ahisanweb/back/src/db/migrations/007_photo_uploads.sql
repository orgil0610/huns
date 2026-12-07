-- 007_photo_uploads.sql: herders now upload animal photos from their phone or computer.
-- Uploaded files are served by the API under /uploads/..., so the stored URL may be a relative /uploads/ path
-- (it keeps working if the API host or port changes). Full http(s) links are still allowed.
ALTER TABLE animal_photos DROP CONSTRAINT IF EXISTS animal_photos_url_check;
ALTER TABLE animal_photos ADD CONSTRAINT animal_photos_url_check CHECK (url ~ '^(https?://|/uploads/)');

-- The card always shows the newest photo, so look it up quickly.
CREATE INDEX IF NOT EXISTS animal_photos_latest_idx ON animal_photos (animal_id, taken_on DESC, created_at DESC);
