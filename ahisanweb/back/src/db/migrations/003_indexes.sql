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
