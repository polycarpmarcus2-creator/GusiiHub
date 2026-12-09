CREATE TABLE IF NOT EXISTS mission_source_links (
    id BIGSERIAL PRIMARY KEY,
    source_platform TEXT NOT NULL CHECK (source_platform IN ('facebook', 'tiktok', 'whatsapp', 'other')),
    source_url TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'reviewed', 'converted', 'rejected')),
    admin_notes TEXT,
    created_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS mission_source_links_review_idx
    ON mission_source_links (status, created_at DESC);
