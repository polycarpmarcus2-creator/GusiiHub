CREATE TABLE IF NOT EXISTS mission_leads (
    id BIGSERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    house_type TEXT NOT NULL,
    area TEXT NOT NULL,
    rent_amount NUMERIC(12, 2) NOT NULL CHECK (rent_amount >= 0),
    description TEXT,
    image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    source_platform TEXT NOT NULL DEFAULT 'manual',
    source_url TEXT,
    poster_name TEXT,
    poster_contact TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    availability_status TEXT NOT NULL DEFAULT 'unknown'
        CHECK (availability_status IN ('vacant', 'occupied', 'unknown')),
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    admin_notes TEXT,
    created_by BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS mission_leads_review_idx
    ON mission_leads (verification_status, is_published, created_at DESC);

CREATE TABLE IF NOT EXISTS mission_inquiries (
    id BIGSERIAL PRIMARY KEY,
    lead_id BIGINT NOT NULL REFERENCES mission_leads(id) ON DELETE CASCADE,
    tenant_name TEXT NOT NULL,
    tenant_phone TEXT NOT NULL,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'contacted', 'closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS mission_inquiries_admin_idx
    ON mission_inquiries (status, created_at DESC);
