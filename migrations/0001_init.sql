CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  username text NOT NULL UNIQUE,
  username_changed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

-- A previous username stays reserved for its owner (and redirects) until expires_at.
CREATE TABLE username_holds (
  username text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE pages (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  display_name jsonb NOT NULL DEFAULT '{}',
  bio jsonb NOT NULL DEFAULT '{}',
  avatar_url text,
  theme text NOT NULL DEFAULT 'classic',
  languages jsonb NOT NULL DEFAULT '["tr"]',
  default_lang text NOT NULL DEFAULT 'tr',
  socials jsonb NOT NULL DEFAULT '{}',
  show_products boolean NOT NULL DEFAULT true,
  meta_pixel_id text,
  ga_measurement_id text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('link', 'heading')),
  label jsonb NOT NULL DEFAULT '{}',
  url text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX blocks_user_idx ON blocks(user_id, position);

CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('physical', 'digital', 'service')),
  name jsonb NOT NULL DEFAULT '{}',
  description jsonb NOT NULL DEFAULT '{}',
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  currency text NOT NULL DEFAULT 'TRY',
  emoji text,
  image_url text,
  delivery_url text,
  delivery_note text,
  is_active boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_user_idx ON products(user_id, position);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  amount_cents integer NOT NULL,
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
  buyer_email text NOT NULL,
  buyer_name text,
  access_token text NOT NULL,
  stripe_session_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX orders_seller_idx ON orders(seller_id, created_at DESC);

CREATE TABLE events (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('view', 'click', 'social', 'product_view')),
  block_id uuid,
  product_id uuid,
  social text,
  lang text,
  referrer_host text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX events_user_created_idx ON events(user_id, created_at);
