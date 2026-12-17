-- 009_checkout_key.sql: the browser sends one key per checkout. When the answer gets lost and the customer presses
-- "order" again, the first orders are returned instead of buying everything twice.
ALTER TABLE orders ADD COLUMN checkout_key uuid;
CREATE UNIQUE INDEX orders_checkout_key ON orders (customer_id, checkout_key, herder_id) WHERE checkout_key IS NOT NULL;
