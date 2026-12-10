CREATE TABLE IF NOT EXISTS marketplace_items (
    id BIGSERIAL PRIMARY KEY,
    seller_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_name VARCHAR(140) NOT NULL,
    category VARCHAR(40) NOT NULL CHECK (category IN ('electronics', 'furniture', 'clothing', 'books', 'appliances', 'beauty', 'other')),
    description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 2000),
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    location VARCHAR(160) NOT NULL,
    seller_name VARCHAR(120) NOT NULL,
    contact_phone VARCHAR(40) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketplace_item_photos (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES marketplace_items(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    storage_id TEXT,
    sort_order SMALLINT NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (item_id, sort_order)
);

CREATE INDEX IF NOT EXISTS marketplace_items_public_idx
    ON marketplace_items (status, created_at DESC);
CREATE INDEX IF NOT EXISTS marketplace_items_seller_idx
    ON marketplace_items (seller_id, created_at DESC);
