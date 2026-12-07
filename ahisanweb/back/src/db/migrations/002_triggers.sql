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
