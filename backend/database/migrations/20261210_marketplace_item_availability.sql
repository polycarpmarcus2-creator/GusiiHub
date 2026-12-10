ALTER TABLE marketplace_items
    ADD COLUMN IF NOT EXISTS availability_status VARCHAR(20) NOT NULL DEFAULT 'available'
        CHECK (availability_status IN ('available', 'sold'));

CREATE INDEX IF NOT EXISTS marketplace_items_availability_idx
    ON marketplace_items (availability_status, updated_at DESC);
