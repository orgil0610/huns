-- 008_product_images_avatars.sql
-- 1) A product can have several photos. The first one (lowest position) is the cover shown on cards.
-- 2) Every account (herder or customer) can have a profile picture.
CREATE TABLE product_images (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url        text NOT NULL CHECK (url ~ '^(https?://|/uploads/)'),
  position   smallint NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_order_idx ON product_images (product_id, position, created_at);

-- The old single image_url may now also be an uploaded file; existing links move into product_images.
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_image_url_check;
ALTER TABLE products ADD CONSTRAINT products_image_url_check CHECK (image_url IS NULL OR image_url ~ '^(https?://|/uploads/)');
INSERT INTO product_images (product_id, url, position) SELECT id, image_url, 0 FROM products WHERE image_url IS NOT NULL;

ALTER TABLE users ADD COLUMN avatar_url text CHECK (avatar_url IS NULL OR avatar_url ~ '^(https?://|/uploads/)');
