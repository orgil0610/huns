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
