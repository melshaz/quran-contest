ALTER TABLE registrations ADD COLUMN is_azhar_graduate INTEGER NOT NULL DEFAULT 0;

UPDATE competition_levels SET active = 0, fee_piasters = 0, age_min = NULL, age_max = NULL, updated_at = CURRENT_TIMESTAMP;

INSERT INTO competition_levels (id, name, description, fee_piasters, age_min, age_max, active, sort_order, updated_at)
VALUES
('quran-level-01', 'المستوى الأول', 'القرآن الكريم كاملًا', 0, NULL, NULL, 1, 1, CURRENT_TIMESTAMP),
('quran-level-02', 'المستوى الثاني', '٢٥ جزءًا', 0, NULL, NULL, 1, 2, CURRENT_TIMESTAMP),
('quran-level-03', 'المستوى الثالث', '٢٠ جزءًا', 0, NULL, NULL, 1, 3, CURRENT_TIMESTAMP),
('quran-level-04', 'المستوى الرابع', '١٥ جزءًا', 0, NULL, NULL, 1, 4, CURRENT_TIMESTAMP),
('quran-level-05', 'المستوى الخامس', '١٠ أجزاء', 0, NULL, NULL, 1, 5, CURRENT_TIMESTAMP),
('quran-level-06', 'المستوى السادس', 'ربع القرآن الكريم', 0, NULL, NULL, 1, 6, CURRENT_TIMESTAMP),
('quran-level-07', 'المستوى السابع', '٥ أجزاء', 0, NULL, NULL, 1, 7, CURRENT_TIMESTAMP)
ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description, fee_piasters=0, age_min=NULL, age_max=NULL, active=1, sort_order=excluded.sort_order, updated_at=CURRENT_TIMESTAMP;
