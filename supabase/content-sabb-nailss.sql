-- =====================================================================
--  Contenu réel de Sabb_nailss (tarifs, règles, réalisations).
--  À exécuter après seed.sql. Tout reste modifiable depuis l'espace admin.
--  Les durées sont une première estimation, à ajuster dans Prestations.
-- =====================================================================

update public.settings set
  brand_name          = 'Sabb_nailss',
  brand_tagline       = 'Prothésiste ongulaire',
  email               = null,
  phone               = null,
  address             = null,
  city                = null,
  maps_url            = null,
  instagram_handle    = 'sabb_nailss',
  payment_methods     = 'Paiement en espèces uniquement. Twint : +5.-',
  cancellation_deadline_hours = 24,
  booking_terms       = 'Ajoutez votre inspiration (3 photos max) au plus tard la veille du rendez-vous.' || E'\n' ||
                        'Pas de remplissage d''une autre prothésiste : ongles d''ailleurs = dépose + pose complète.' || E'\n' ||
                        '3 ongles cassés = prix d''une pose complète. 5 ongles cassés ou plus = dépose + pose complète.',
  late_policy         = '10 minutes de retard = rendez-vous annulé.',
  cancellation_policy = 'Merci d''annuler au minimum 24 heures à l''avance.',
  hero_title          = 'Des ongles qui vous ressemblent.',
  hero_subtitle       = 'Poses gel, remplissages et nail art. Réservez en ligne en une minute.',
  hero_images         = array['/realisations/04-stiletto-french-perles-or.jpg', '/realisations/01-amande-leopard-fleur-or.jpg'],
  about_title         = null,
  about_text          = null,
  about_image_url     = null,
  seo_description     = 'Sabb_nailss, prothésiste ongulaire : réservez en ligne votre pose complète, remplissage, gainage ou dépose.'
where id = 1;

-- Prestations ---------------------------------------------------------------
delete from public.services;
delete from public.categories;

insert into public.categories (name, slug, position) values
  ('Poses complètes',   'poses',          1),
  ('Remplissage',       'remplissage',    2),
  ('Gainage et dépose', 'gainage-depose', 3);

insert into public.services (category_id, name, slug, description, price_cents, duration_minutes, image_url, finish, popular, position)
select c.id, s.name, s.slug, s.description, s.price, s.duration, s.image, s.finish, s.popular, s.position
from (values
  ('poses',          'Pose complète XS-S-M',       'pose-xs-s-m',        null,                                      3000, 120, '/realisations/11-carre-french-blanc.jpg',          'french', true,  1),
  ('poses',          'Pose complète L-XL',           'pose-l-xl',          null,                                      3500, 135, '/realisations/01-amande-leopard-fleur-or.jpg',     'french', true,  2),
  ('poses',          'Pose complète XXL',              'pose-xxl',           null,                                      4000, 150, '/realisations/04-stiletto-french-perles-or.jpg',   'french', true,  3),
  ('remplissage',    'Remplissage XS-S-M',         'remplissage-xs-s-m', 'Uniquement sur une pose Sabb_nailss.',    2500,  90, '/realisations/07-carre-french-brun-blanc-or.jpg',  'nude',   false, 4),
  ('remplissage',    'Remplissage L-XL',             'remplissage-l-xl',   'Uniquement sur une pose Sabb_nailss.',    3000, 105, '/realisations/09-amande-french-rouge-fleur.jpg',   'nude',   false, 5),
  ('remplissage',    'Remplissage XXL',                'remplissage-xxl',    'Uniquement sur une pose Sabb_nailss.',    3500, 120, '/realisations/06-stiletto-french-leopard.jpg',     'nude',   false, 6),
  ('gainage-depose', 'Gainage sur ongles naturels',    'gainage',            null,                                      2500,  75, '/realisations/08-amande-babyboomer-anneaux-or.jpg','baby-boomer', false, 7),
  ('gainage-depose', 'Dépose',                         'depose',             'Retrait d''une pose Sabb_nailss.',        1500,  30, null,                                               'nude',   false, 8),
  ('gainage-depose', 'Dépose d''une autre prothésiste','depose-autre',       'Retrait d''une pose faite ailleurs.',     2000,  45, null,                                               'nude',   false, 9)
) as s(cat, name, slug, description, price, duration, image, finish, popular, position)
join public.categories c on c.slug = s.cat;

insert into public.service_options (service_id, name, price_cents, duration_minutes, position)
select sv.id, o.name, o.price, o.duration, o.position
from public.services sv
join (values
  ('pose-xs-s-m',        'Nail art',                        500, 15, 1),
  ('pose-xs-s-m',        'Dépose d''une autre prothésiste', 2000, 30, 2),
  ('pose-l-xl',          'Nail art',                        500, 15, 1),
  ('pose-l-xl',          'Dépose d''une autre prothésiste', 2000, 30, 2),
  ('pose-xxl',           'Nail art',                        500, 15, 1),
  ('pose-xxl',           'Dépose d''une autre prothésiste', 2000, 30, 2),
  ('remplissage-xs-s-m', 'Nail art',                        500, 15, 1),
  ('remplissage-xs-s-m', 'Plus de 2 ongles cassés',         500, 15, 2),
  ('remplissage-l-xl',   'Nail art',                        500, 15, 1),
  ('remplissage-l-xl',   'Plus de 2 ongles cassés',         500, 15, 2),
  ('remplissage-xxl',    'Nail art',                        500, 15, 1),
  ('remplissage-xxl',    'Plus de 2 ongles cassés',         500, 15, 2),
  ('gainage',            'Nail art',                        500, 15, 1)
) as o(slug, name, price, duration, position) on o.slug = sv.slug;

-- Réalisations --------------------------------------------------------------
delete from public.gallery_items;
insert into public.gallery_items (image_url, caption, featured, position) values
  ('/realisations/01-amande-leopard-fleur-or.jpg',      'Amande, french léopard, fleur 3D et perles dorées', true,  1),
  ('/realisations/02-carre-rose-leopard-fleur.jpg',     'Carré rose, french léopard et fleur 3D',            true,  2),
  ('/realisations/03-carre-french-tartan.jpg',          'Carré, french blanche et motif tartan',             true,  3),
  ('/realisations/04-stiletto-french-perles-or.jpg',    'Stiletto, french blanche, perles et anneaux dorés', true,  4),
  ('/realisations/05-amande-french-chocolat-pois.jpg',  'Amande, french chocolat à pois et fleur',           true,  5),
  ('/realisations/06-stiletto-french-leopard.jpg',      'Stiletto, french blanche et léopard',               true,  6),
  ('/realisations/07-carre-french-brun-blanc-or.jpg',   'Carré, french brune et blanche, détails dorés',     true,  7),
  ('/realisations/08-amande-babyboomer-anneaux-or.jpg', 'Amande baby boomer et anneaux dorés',               true,  8),
  ('/realisations/09-amande-french-rouge-fleur.jpg',    'Amande, french rouge, liseré doré et fleur',        true,  9),
  ('/realisations/10-carre-long-rayures-rose-noir.jpg', 'Carré long, rayures rose et noir',                  true, 10),
  ('/realisations/11-carre-french-blanc.jpg',           'Carré, french blanche',                             true, 11);
