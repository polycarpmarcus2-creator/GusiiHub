ALTER TABLE photos
    ADD COLUMN IF NOT EXISTS listing_type_id INTEGER
    REFERENCES listing_types(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS photos_property_type_idx
    ON photos (property_id, listing_type_id)
    WHERE property_id IS NOT NULL;
