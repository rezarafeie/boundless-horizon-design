-- Website sales on top of the Mirza bot (edge function "shop").
-- Customers, products and services stay in the bot; only orders and logins are kept here.

CREATE TABLE public.shop_orders (
  id uuid PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('new', 'renewal')),
  status text NOT NULL CHECK (status IN ('pending', 'paid', 'fulfilling', 'done', 'needs_review')),
  version integer NOT NULL DEFAULT 0,
  attempts integer NOT NULL DEFAULT 0,
  chat_id text NOT NULL,
  linked_telegram boolean NOT NULL,
  contact text,
  product_code text NOT NULL,
  product_name text NOT NULL,
  volume_gb integer NOT NULL,
  days integer NOT NULL,
  price_toman bigint NOT NULL CHECK (price_toman > 0),
  panel_code text NOT NULL,
  panel_name text NOT NULL,
  service_username text NOT NULL,
  invoice_id text,
  authority text NOT NULL UNIQUE,
  ref_id text,
  last_error text,
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_orders_ip_idx ON public.shop_orders (ip_hash, created_at);

CREATE TABLE public.shop_login_codes (
  id uuid PRIMARY KEY,
  chat_id text NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_login_codes_chat_idx ON public.shop_login_codes (chat_id, created_at);

CREATE TABLE public.shop_sessions (
  token_hash text PRIMARY KEY,
  chat_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Only the edge function (service role) may touch these: RLS on, no policies.
ALTER TABLE public.shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_login_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shop_orders, public.shop_login_codes, public.shop_sessions FROM anon, authenticated;
