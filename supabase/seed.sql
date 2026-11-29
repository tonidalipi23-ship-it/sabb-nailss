-- =====================================================================
--  Données de départ — toutes modifiables depuis l'espace admin.
--  Remplacez les textes, tarifs et horaires par les vôtres.
-- =====================================================================

insert into public.settings (
  id, brand_name, brand_tagline, owner_name, email, phone, instagram_handle,
  address, city, payment_methods,
  cancellation_policy, late_policy, booking_terms,
  hero_title, hero_subtitle, about_title, about_text, seo_description
) values (
  1, 'sabb_nailss', 'Atelier d''ongles', 'Léa',
  'contact@sabb-nailss.ch', '+41 79 000 00 00', 'sabb_nailss',
  'Rue de l''Atelier 12, 1201 Genève', 'Genève', 'TWINT, carte ou espèces, sur place',
  'Vous pouvez annuler ou déplacer votre rendez-vous gratuitement jusqu''à 48 heures avant, depuis le lien reçu par e-mail. Passé ce délai, l''acompte éventuel est conservé. Une absence sans prévenir entraîne le refus des prochaines réservations en ligne.',
  'Au-delà de 15 minutes de retard, la prestation peut être raccourcie pour ne pas décaler les clientes suivantes, ou reportée si le temps restant ne suffit pas. Le tarif complet reste dû.',
  'Merci d''arriver avec des ongles propres et sans vernis classique. Signalez toute allergie ou ongle abîmé dans les précisions de réservation. Les poses réalisées ailleurs sont déposées avant toute nouvelle pose (option « dépose »).',
  'Des ongles qui se remarquent de loin et se regardent de près.',
  'Gel, semi-permanent et nail art sur mesure dans un atelier privé à Genève. Choisissez votre prestation et votre créneau : la confirmation arrive aussitôt par e-mail.',
  'Un atelier, une seule cliente à la fois',
  'Je reçois une seule personne à la fois, sans file d''attente ni téléphone qui sonne. Chaque pose commence par un vrai diagnostic de vos ongles naturels : forme, longueur, résistance. Puis on choisit ensemble la teinte et la finition, et je prends le temps qu''il faut pour un résultat qui tient trois à quatre semaines.' || E'\n\n' || 'Le matériel est désinfecté et stérilisé entre chaque cliente, les limes sont à usage unique.',
  'Prothésiste ongulaire à Genève : pose gel, semi-permanent, remplissage et nail art. Réservation en ligne, confirmation immédiate.'
)
on conflict (id) do nothing;

-- Catégories ---------------------------------------------------------------
insert into public.categories (name, slug, description, position) values
  ('Pose complète',   'pose-complete',  'Extensions en gel sur chablon ou capsules, forme et longueur au choix.', 1),
  ('Gel',             'gel',            'Gainage sur ongles naturels pour les renforcer sans les rallonger.',     2),
  ('Remplissage',     'remplissage',    'Entretien de votre pose, idéalement toutes les 3 à 4 semaines.',         3),
  ('Semi-permanent',  'semi-permanent', 'Couleur brillante qui tient deux à trois semaines, sans extension.',      4),
  ('Nail art',        'nail-art',       'Décors dessinés à la main, chrome, french, baby boomer.',                5),
  ('Dépose',          'depose',         'Retrait en douceur, sans abîmer l''ongle naturel.',                      6),
  ('Réparation',      'reparation',     'Un ongle cassé ou décollé entre deux rendez-vous.',                      7);

-- Prestations -------------------------------------------------------------
insert into public.services (category_id, name, slug, description, price_cents, duration_minutes, finish, popular, position)
select c.id, s.name, s.slug, s.description, s.price, s.duration, s.finish, s.popular, s.position
from (values
  ('pose-complete',  'Pose gel sur chablon',            'pose-gel-chablon',      'Extension sur mesure modelée en gel, pour une forme parfaitement fine : amande, ballerine, carrée ou stiletto. Couleur unie incluse.', 12000, 150, 'cerise',       true,  1),
  ('pose-complete',  'Pose capsules et gel',            'pose-capsules-gel',     'Capsules adaptées à votre ongle puis recouvertes de gel. Plus rapide que le chablon, tout aussi solide.',                         10500, 120, 'lait',         false, 2),
  ('gel',            'Gainage gel',                     'gainage-gel',           'Une fine couche de gel sur vos ongles naturels pour les protéger et les laisser pousser. Couleur unie incluse.',                     8500,  90, 'nude',         true,  1),
  ('remplissage',    'Remplissage gel',                 'remplissage-gel',       'Comblement de la repousse, reprise de la forme et nouvelle couleur unie. Jusqu''à 4 semaines après la pose.',                       8000,  90, 'french',       true,  1),
  ('semi-permanent', 'Semi-permanent mains',            'semi-permanent-mains',  'Préparation des cuticules, mise en forme et couleur semi-permanente au choix parmi le nuancier.',                                  5500,  60, 'cerise',       true,  1),
  ('semi-permanent', 'Semi-permanent pieds',            'semi-permanent-pieds',  'Mise en forme, soin des cuticules et couleur semi-permanente pour les pieds.',                                                     6000,  60, 'noir',         false, 2),
  ('nail-art',       'Pose gel et nail art signature',  'pose-nail-art',         'Pose complète en gel avec un décor dessiné à la main sur l''ensemble des ongles. Apportez vos inspirations.',                       14500, 180, 'marbre',       true,  1),
  ('nail-art',       'Baby boomer',                     'baby-boomer',           'Dégradé blanc laiteux vers rose naturel, la finition la plus demandée pour un rendu élégant au quotidien.',                         9500,  105, 'baby-boomer', false, 2),
  ('depose',         'Dépose gel ou capsules',          'depose-gel',            'Retrait complet en douceur, limage et soin nourrissant des ongles naturels.',                                                        3000,  30, 'lait',         false, 1),
  ('depose',         'Dépose semi-permanent',           'depose-semi-permanent', 'Retrait du semi-permanent et soin des ongles.',                                                                                      2000,  20, 'nude',         false, 2),
  ('reparation',     'Réparation d''un ongle',          'reparation-ongle',      'Un ongle cassé, fendu ou décollé, réparé à l''identique.',                                                                           1000,  15, 'chrome',       false, 1)
) as s(cat, name, slug, description, price, duration, finish, popular, position)
join public.categories c on c.slug = s.cat;

-- Options ------------------------------------------------------------------
insert into public.service_options (service_id, name, price_cents, duration_minutes, position)
select sv.id, o.name, o.price, o.duration, o.position
from (values
  ('pose-gel-chablon',     'French ou baby boomer',        1500, 15, 1),
  ('pose-gel-chablon',     'Effet chrome ou miroir',       1000, 10, 2),
  ('pose-gel-chablon',     'Nail art sur 2 ongles',        1000, 15, 3),
  ('pose-gel-chablon',     'Dépose d''une pose existante', 1500, 20, 4),
  ('pose-capsules-gel',    'French ou baby boomer',        1500, 15, 1),
  ('pose-capsules-gel',    'Effet chrome ou miroir',       1000, 10, 2),
  ('pose-capsules-gel',    'Dépose d''une pose existante', 1500, 20, 3),
  ('gainage-gel',          'French ou baby boomer',        1500, 15, 1),
  ('gainage-gel',          'Nail art sur 2 ongles',        1000, 15, 2),
  ('remplissage-gel',      'French ou baby boomer',        1500, 15, 1),
  ('remplissage-gel',      'Effet chrome ou miroir',       1000, 10, 2),
  ('remplissage-gel',      'Nail art sur 2 ongles',        1000, 15, 3),
  ('remplissage-gel',      'Nail art sur 10 ongles',       3000, 40, 4),
  ('semi-permanent-mains', 'French',                       1000, 15, 1),
  ('semi-permanent-mains', 'Dépose semi-permanent',        1000, 15, 2),
  ('semi-permanent-pieds', 'Dépose semi-permanent',        1000, 15, 1)
) as o(service, name, price, duration, position)
join public.services sv on sv.slug = o.service;

-- Horaires : mardi → vendredi 9h–12h30 / 13h30–18h30, samedi 9h–15h ------
insert into public.working_hours (weekday, start_time, end_time) values
  (2, '09:00', '12:30'), (2, '13:30', '18:30'),
  (3, '09:00', '12:30'), (3, '13:30', '18:30'),
  (4, '09:00', '12:30'), (4, '13:30', '20:00'),
  (5, '09:00', '12:30'), (5, '13:30', '18:30'),
  (6, '09:00', '15:00');

-- FAQ ----------------------------------------------------------------------
insert into public.faqs (question, answer, position) values
  ('Combien de temps tient une pose en gel ?', 'Trois à quatre semaines selon la pousse de vos ongles. Au-delà, un remplissage permet de garder une pose solide et équilibrée.', 1),
  ('Quelle différence entre gel et semi-permanent ?', 'Le semi-permanent est une couleur appliquée sur l''ongle naturel, sans le rallonger ; il tient deux à trois semaines. Le gel renforce ou rallonge l''ongle et permet de travailler la forme.', 2),
  ('Je porte déjà une pose faite ailleurs, que choisir ?', 'Ajoutez l''option « dépose d''une pose existante » à votre prestation. Je ne fais pas de remplissage sur une pose réalisée par une autre prothésiste.', 3),
  ('Puis-je venir avec une photo d''inspiration ?', 'Oui, et c''est même conseillé. Indiquez-le dans les précisions de réservation, ou envoyez-la sur Instagram avant le rendez-vous.', 4),
  ('Comment annuler ou déplacer mon rendez-vous ?', 'Utilisez le lien « gérer mon rendez-vous » présent dans l''e-mail de confirmation. L''annulation est gratuite jusqu''à 48 heures avant.', 5),
  ('Comment se passe le paiement ?', 'Le solde se règle sur place. Selon la période, un acompte peut être demandé en ligne pour confirmer la réservation ; il est déduit du prix total.', 6),
  ('Le matériel est-il stérilisé ?', 'Oui. Les outils métalliques sont désinfectés puis stérilisés entre chaque cliente, et les limes sont à usage unique.', 7);

-- Avis : exemples INACTIFS à remplacer par de vrais avis clientes ---------
insert into public.testimonials (author, text, rating, service, position, active) values
  ('Exemple — Prénom N.', 'Remplacez ce texte par un véritable avis (Instagram, Google…), puis activez-le dans l''espace admin.', 5, 'Pose gel sur chablon', 1, false);

-- Galerie : emplacements à remplacer par vos photos ------------------------
insert into public.gallery_items (finish, caption, position) values
  ('cerise',       'Amande rouge laque',       1),
  ('baby-boomer',  'Baby boomer laiteux',      2),
  ('chrome',       'Chrome perle',             3),
  ('marbre',       'Marbre blanc',             4),
  ('french',       'French fine',              5),
  ('oeil-de-chat', 'Œil-de-chat bordeaux',     6),
  ('paillettes',   'Paillettes champagne',     7),
  ('noir',         'Noir brillant',            8);
