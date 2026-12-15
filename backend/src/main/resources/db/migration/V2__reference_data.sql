-- =====================================================================
--  ACJM — Données de référence (rôles, missions, catégories, paramètres)
--  Les textes institutionnels restent modifiables depuis le back-office.
-- =====================================================================

INSERT INTO roles (id, name) VALUES
    ('00000000-0000-0000-0000-000000000001', 'ADMIN'),
    ('00000000-0000-0000-0000-000000000002', 'EDITOR');

INSERT INTO missions (id, title, summary, description, icon, display_order, active, created_at, updated_at) VALUES
    ('10000000-0000-0000-0000-000000000001',
     'Changement de comportements',
     'Sensibiliser et accompagner les jeunes vers des comportements responsables et citoyens.',
     '<p>Par des campagnes de sensibilisation, des causeries éducatives et des actions de proximité, l''ACJM contribue à la prise de conscience des jeunes sur les enjeux de santé, de citoyenneté, de civisme et de vivre-ensemble.</p>',
     'heart', 1, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000002',
     'Autonomisation des jeunes',
     'Renforcer les capacités et favoriser l''insertion socio-professionnelle.',
     '<p>Formations, ateliers pratiques et accompagnement vers l''emploi et l''entrepreneuriat afin d''améliorer durablement les conditions socio-économiques des jeunes.</p>',
     'rocket', 2, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000003',
     'Jeunes femmes et enfants',
     'Promouvoir l''égalité, la protection et l''épanouissement des jeunes femmes et des enfants.',
     '<p>Activités génératrices de revenus, soutien scolaire et actions de protection en faveur des jeunes femmes et des enfants, au cœur de la mission de l''association.</p>',
     'users', 3, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('10000000-0000-0000-0000-000000000004',
     'Environnement et communauté',
     'Mobiliser la jeunesse pour un Mali plus vert et plus solidaire.',
     '<p>Reboisement, salubrité et engagement communautaire : l''ACJM mobilise les jeunes autour d''actions concrètes au service de leur environnement.</p>',
     'leaf', 4, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO categories (id, name, slug, description, created_at, updated_at) VALUES
    ('20000000-0000-0000-0000-000000000001', 'Vie de l''association', 'vie-association', 'Annonces et vie interne de l''ACJM', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000002', 'Sensibilisation', 'sensibilisation', 'Campagnes et causeries éducatives', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000003', 'Formation', 'formation', 'Formations et renforcement des capacités', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('20000000-0000-0000-0000-000000000004', 'Partenariats', 'partenariats', 'Collaborations et partenaires', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Paramètres du site (coordonnées officielles à compléter par l'ACJM depuis le back-office)
INSERT INTO site_settings (setting_key, setting_value, is_public, updated_at) VALUES
    ('site.name',            'ACJM', TRUE, CURRENT_TIMESTAMP),
    ('site.fullName',        'Association pour le Changement de Comportements de la Jeunesse Malienne', TRUE, CURRENT_TIMESTAMP),
    ('site.slogan',          'Ensemble pour un changement positif des comportements', TRUE, CURRENT_TIMESTAMP),
    ('site.tagline',         'Agir aujourd''hui pour une jeunesse responsable, une société plus forte et un Mali meilleur.', TRUE, CURRENT_TIMESTAMP),
    ('site.foundedOn',       '2011-09-05', TRUE, CURRENT_TIMESTAMP),
    ('site.mission',         'Contribuer à la prise de conscience et à l''amélioration des conditions socio-économiques des jeunes en général, et des jeunes femmes et des enfants en particulier, afin de favoriser un meilleur changement de comportements.', TRUE, CURRENT_TIMESTAMP),
    ('site.vision',          'Une jeunesse malienne consciente, responsable et actrice du développement de son pays.', TRUE, CURRENT_TIMESTAMP),
    ('site.values',          'Engagement|Solidarité|Intégrité|Respect|Inclusion', TRUE, CURRENT_TIMESTAMP),
    ('contact.email',        '', TRUE, CURRENT_TIMESTAMP),
    ('contact.phone',        '', TRUE, CURRENT_TIMESTAMP),
    ('contact.address',      'Bamako, Mali', TRUE, CURRENT_TIMESTAMP),
    ('contact.hours',        'Du lundi au vendredi, 8h – 17h', TRUE, CURRENT_TIMESTAMP),
    ('contact.mapUrl',       '', TRUE, CURRENT_TIMESTAMP),
    ('social.facebook',      '', TRUE, CURRENT_TIMESTAMP),
    ('social.youtube',       '', TRUE, CURRENT_TIMESTAMP),
    ('social.linkedin',      '', TRUE, CURRENT_TIMESTAMP),
    ('social.whatsapp',      '', TRUE, CURRENT_TIMESTAMP),
    ('home.heroImage',       '', TRUE, CURRENT_TIMESTAMP),
    ('about.history',        '', TRUE, CURRENT_TIMESTAMP),
    ('stats.members',        '', TRUE, CURRENT_TIMESTAMP),
    ('stats.beneficiaries',  '', TRUE, CURRENT_TIMESTAMP),
    ('privacy.retentionMonths', '24', TRUE, CURRENT_TIMESTAMP),
    ('notify.email',         '', FALSE, CURRENT_TIMESTAMP);
