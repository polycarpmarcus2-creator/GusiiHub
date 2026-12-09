INSERT INTO listing_types (name, category)
SELECT requested.name, requested.category
FROM (VALUES
    ('Single room', 'residential'),
    ('Bedsitter', 'residential'),
    ('Studio', 'residential'),
    ('1 bedroom', 'residential'),
    ('2 bedroom', 'residential'),
    ('3 bedroom', 'residential'),
    ('4 bedroom', 'residential'),
    ('5+ bedroom', 'residential'),
    ('Shared room', 'residential'),
    ('Hostel room', 'residential'),
    ('Shop', 'Commercial'),
    ('Office space', 'Commercial'),
    ('Commercial space', 'Commercial'),
    ('Store or warehouse', 'Commercial')
) AS requested(name, category)
WHERE NOT EXISTS (
    SELECT 1 FROM listing_types existing
    WHERE LOWER(existing.name) = LOWER(requested.name)
);
