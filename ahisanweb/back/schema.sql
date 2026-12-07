-- 001_schema.sql: tables, constraints and the five-livestock reference data.
-- Requires PostgreSQL 13+ (gen_random_uuid is built in).

CREATE TYPE user_role        AS ENUM ('herder', 'customer');
CREATE TYPE animal_status    AS ENUM ('healthy', 'vaccinated', 'for_sale', 'sold');
CREATE TYPE product_category AS ENUM ('dairy', 'meat', 'wool', 'cashmere', 'other');
-- Order stages follow the Artifact: Received, Preparing, Ready or shipped, Completed.
CREATE TYPE order_status     AS ENUM ('received', 'preparing', 'ready', 'completed');
CREATE TYPE fulfilment       AS ENUM ('pickup', 'delivery');

CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role          user_role   NOT NULL,
  email         text        NOT NULL CHECK (position('@' IN email) > 1 AND length(email) <= 254),
  password_hash text        NOT NULL,
  full_name     text        NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 120),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

-- Public herder page: name, location (province / soum / bag) and story.
CREATE TABLE herder_profiles (
  user_id      uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  slug         text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{3,60}$'),
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 120),
  province     text NOT NULL,
  soum         text,
  bag          text,
  story        text NOT NULL DEFAULT '' CHECK (length(story) <= 2000),
  phone        text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- The five traditional animals (Tavan khoshuu mal). Allowed sexes and purposes
-- differ per species and are enforced by a trigger on animals.
CREATE TABLE species (
  code           text PRIMARY KEY CHECK (code ~ '^[a-z]+$'),
  mongolian_name text NOT NULL,
  english_name   text NOT NULL,
  young_name     text NOT NULL,
  sexes          text[] NOT NULL CHECK (cardinality(sexes) > 0),
  purposes       text[] NOT NULL CHECK (cardinality(purposes) > 0),
  sort_order     smallint NOT NULL UNIQUE
);
INSERT INTO species (code, mongolian_name, english_name, young_name, sexes, purposes, sort_order) VALUES
 ('horse',  'Адуу',  'Horse',  'Foal',  '{Mare,Stallion,Gelding}', '{Breeding,Riding,Meat}',  1),
 ('cattle', 'Үхэр',  'Cattle', 'Calf',  '{Cow,Bull}',              '{Dairy,Beef,Breeding}',   2),
 ('camel',  'Тэмээ', 'Camel',  'Calf',  '{Female,Male}',           '{Milk,Breeding,Wool}',    3),
 ('sheep',  'Хонь',  'Sheep',  'Lamb',  '{Ewe,Ram}',               '{Meat,Wool,Breeding}',    4),
 ('goat',   'Ямаа',  'Goat',   'Kid',   '{Doe,Buck}',              '{Cashmere,Meat,Breeding}',5);

-- Dashboard herd totals per species (may exceed individually registered animals).
CREATE TABLE herd_counts (
  herder_id    uuid     NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  species_code text     NOT NULL REFERENCES species(code),
  head_count   integer  NOT NULL DEFAULT 0 CHECK (head_count >= 0),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (herder_id, species_code)
);

-- Insights page: herd size over time plus births, purchases, sales, losses.
CREATE TABLE herd_yearly (
  herder_id  uuid     NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  year       smallint NOT NULL CHECK (year BETWEEN 1990 AND 2100),
  total_head integer  NOT NULL CHECK (total_head >= 0),
  births     integer  NOT NULL DEFAULT 0 CHECK (births >= 0),
  purchases  integer  NOT NULL DEFAULT 0 CHECK (purchases >= 0),
  sales      integer  NOT NULL DEFAULT 0 CHECK (sales >= 0),
  losses     integer  NOT NULL DEFAULT 0 CHECK (losses >= 0),
  PRIMARY KEY (herder_id, year)
);

CREATE TABLE animals (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  herder_id        uuid NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  tag              text NOT NULL CHECK (tag ~ '^[A-Za-z]-?[0-9]{1,5}$'),
  species_code     text NOT NULL REFERENCES species(code),
  breed            text NOT NULL CHECK (length(btrim(breed)) > 0),
  sex              text NOT NULL,
  purpose          text NOT NULL,
  birth_date       date NOT NULL CHECK (birth_date >= DATE '1990-01-01'),
  status           animal_status NOT NULL DEFAULT 'healthy',
  is_public        boolean NOT NULL DEFAULT false,
  care_notes       text NOT NULL DEFAULT '' CHECK (length(care_notes) <= 1000),
  production_note  text,
  registered_at    timestamptz NOT NULL DEFAULT now(),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (herder_id, tag)
);

-- Weight history; feeds the growth chart and growth timeline.
CREATE TABLE animal_weights (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id   uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  recorded_on date NOT NULL,
  weight_kg   numeric(7,2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 1500),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (animal_id, recorded_on)
);

-- Growth photos on the timeline. url points to object storage (upload is a placeholder).
CREATE TABLE animal_photos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id  uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  url        text NOT NULL CHECK (url ~ '^https?://'),
  taken_on   date NOT NULL,
  caption    text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One row per vaccination. Done = administered_on set; otherwise upcoming or overdue by due_on.
CREATE TABLE vaccinations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id       uuid NOT NULL REFERENCES animals(id) ON DELETE CASCADE,
  vaccine         text NOT NULL CHECK (length(btrim(vaccine)) > 0),
  due_on          date,
  administered_on date,
  verified_by_vet boolean NOT NULL DEFAULT false,
  verified_by     text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (due_on IS NOT NULL OR administered_on IS NOT NULL),
  -- Never present unverified data as certified: vet verification needs a done date and a name.
  CHECK (NOT verified_by_vet OR (administered_on IS NOT NULL AND verified_by IS NOT NULL))
);

CREATE TABLE products (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  herder_id          uuid NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  species_code       text REFERENCES species(code),
  name               text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  category           product_category NOT NULL,
  description        text NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  price_mnt          integer NOT NULL CHECK (price_mnt > 0),
  unit               text NOT NULL,
  quantity_available integer NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  produced_on        date,
  pickup_available   boolean NOT NULL DEFAULT true,
  delivery_available boolean NOT NULL DEFAULT false,
  image_url          text CHECK (image_url IS NULL OR image_url ~ '^https?://'),
  is_active          boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (pickup_available OR delivery_available)
);

CREATE TABLE orders (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no    bigint GENERATED ALWAYS AS IDENTITY (START WITH 1042) UNIQUE,
  customer_id uuid NOT NULL REFERENCES users(id),
  herder_id   uuid NOT NULL REFERENCES herder_profiles(user_id),
  fulfilment  fulfilment NOT NULL,
  status      order_status NOT NULL DEFAULT 'received',
  total_mnt   integer NOT NULL CHECK (total_mnt >= 0),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Name and price are copied at purchase time so history survives later edits.
CREATE TABLE order_items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id     uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name   text NOT NULL,
  unit_price_mnt integer NOT NULL CHECK (unit_price_mnt > 0),
  quantity       integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE favorites (
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  herder_id   uuid NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, herder_id)
);

CREATE TABLE reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  herder_id   uuid NOT NULL REFERENCES herder_profiles(user_id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     text NOT NULL DEFAULT '' CHECK (length(comment) <= 1000),
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (herder_id, customer_id)
);
-- 002_triggers.sql: updated_at upkeep and rules a CHECK cannot express.

CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','herder_profiles','herd_counts','animals','vaccinations','products','orders'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t || '_updated_at', t);
  END LOOP;
END $$;

-- Referenced user must have the expected role (herder profile, customer on orders/favorites/reviews).
CREATE FUNCTION enforce_user_role() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r user_role;
BEGIN
  SELECT role INTO r FROM users WHERE id = (to_jsonb(NEW) ->> TG_ARGV[0])::uuid;
  IF r IS DISTINCT FROM TG_ARGV[1]::user_role THEN
    RAISE EXCEPTION '% must belong to a % account', TG_ARGV[0], TG_ARGV[1] USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER herder_profiles_role BEFORE INSERT OR UPDATE OF user_id ON herder_profiles
  FOR EACH ROW EXECUTE FUNCTION enforce_user_role('user_id', 'herder');
CREATE TRIGGER orders_customer_role BEFORE INSERT OR UPDATE OF customer_id ON orders
  FOR EACH ROW EXECUTE FUNCTION enforce_user_role('customer_id', 'customer');
CREATE TRIGGER favorites_customer_role BEFORE INSERT OR UPDATE OF customer_id ON favorites
  FOR EACH ROW EXECUTE FUNCTION enforce_user_role('customer_id', 'customer');
CREATE TRIGGER reviews_customer_role BEFORE INSERT OR UPDATE OF customer_id ON reviews
  FOR EACH ROW EXECUTE FUNCTION enforce_user_role('customer_id', 'customer');

-- Sex and purpose must be valid for the species (a ram cannot be a "Mare").
CREATE FUNCTION validate_animal() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s species%ROWTYPE;
BEGIN
  SELECT * INTO s FROM species WHERE code = NEW.species_code;
  IF NOT (NEW.sex = ANY (s.sexes)) THEN
    RAISE EXCEPTION 'Sex "%" is not valid for %. Use one of: %', NEW.sex, NEW.species_code, array_to_string(s.sexes, ', ') USING ERRCODE = 'P0001';
  END IF;
  IF NOT (NEW.purpose = ANY (s.purposes)) THEN
    RAISE EXCEPTION 'Purpose "%" is not valid for %. Use one of: %', NEW.purpose, NEW.species_code, array_to_string(s.purposes, ', ') USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER animals_validate BEFORE INSERT OR UPDATE OF species_code, sex, purpose ON animals
  FOR EACH ROW EXECUTE FUNCTION validate_animal();

-- Orders only move forward through the four stages.
CREATE FUNCTION orders_forward_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status < OLD.status THEN
    RAISE EXCEPTION 'Order status cannot move backwards (% to %)', OLD.status, NEW.status USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_status_forward BEFORE UPDATE OF status ON orders
  FOR EACH ROW EXECUTE FUNCTION orders_forward_only();
-- 003_indexes.sql: indexes for the queries the app runs most (UNIQUE/PK indexes already exist).
CREATE INDEX herder_profiles_province_idx ON herder_profiles (province);
CREATE INDEX animals_herder_species_idx   ON animals (herder_id, species_code);
CREATE INDEX animals_herder_reg_idx       ON animals (herder_id, registered_at DESC);
CREATE INDEX animals_public_species_idx   ON animals (species_code) WHERE is_public;
CREATE INDEX animals_for_sale_idx         ON animals (species_code) WHERE status = 'for_sale' AND is_public;
CREATE INDEX animal_photos_animal_idx     ON animal_photos (animal_id, taken_on);
CREATE INDEX vaccinations_animal_idx      ON vaccinations (animal_id);
CREATE INDEX vaccinations_pending_idx     ON vaccinations (due_on) WHERE administered_on IS NULL;
CREATE INDEX products_herder_idx          ON products (herder_id);
CREATE INDEX products_browse_idx          ON products (species_code, category, price_mnt) WHERE is_active;
CREATE INDEX orders_customer_idx          ON orders (customer_id, created_at DESC);
CREATE INDEX orders_herder_idx            ON orders (herder_id, status, created_at DESC);
CREATE INDEX order_items_order_idx        ON order_items (order_id);
CREATE INDEX order_items_product_idx      ON order_items (product_id);
CREATE INDEX reviews_herder_idx           ON reviews (herder_id);
CREATE INDEX favorites_herder_idx         ON favorites (herder_id);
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
-- 005_favorite_products.sql: customers can heart individual products (herders were already supported by favorites).
CREATE TABLE favorite_products (
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id  uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, product_id)
);
CREATE INDEX favorite_products_product_idx ON favorite_products (product_id);
CREATE TRIGGER favorite_products_customer_role BEFORE INSERT OR UPDATE OF customer_id ON favorite_products
  FOR EACH ROW EXECUTE FUNCTION enforce_user_role('customer_id', 'customer');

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
