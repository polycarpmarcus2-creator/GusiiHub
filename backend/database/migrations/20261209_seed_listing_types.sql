INSERT INTO listing_types (name, category)
SELECT requested.name, requested.category
FROM (VALUES
    ('Single room', 'Room'),
    ('Bedsitter', 'Room'),
    ('Studio', 'Room'),
    ('1 bedroom', 'Apartment'),
    ('2 bedroom', 'Apartment'),
    ('3 bedroom', 'Apartment'),
    ('4 bedroom', 'Apartment'),
    ('5+ bedroom', 'Apartment'),
    ('Shared room', 'Shared accommodation'),
    ('Hostel room', 'Shared accommodation'),
    ('Shop', 'Commercial'),
    ('Office space', 'Commercial'),
    ('Commercial space', 'Commercial'),
    ('Store or warehouse', 'Commercial')
) AS requested(name, category)
WHERE NOT EXISTS (
    SELECT 1 FROM listing_types existing
    WHERE LOWER(existing.name) = LOWER(requested.name)
);
