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
