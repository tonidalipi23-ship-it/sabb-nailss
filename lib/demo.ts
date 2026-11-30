// Données d'exemple utilisées uniquement quand Supabase n'est pas encore configuré
// (aperçu local). En production, tout vient de la base et de l'espace admin.
import type { Category, Faq, GalleryItem, Service, Settings, Testimonial, WorkingHours } from './types'

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  brand_name: 'Sabb_nailss',
  brand_tagline: 'Prothésiste ongulaire',
  owner_name: 'Sabrina',
  email: null,
  phone: null,
  instagram_handle: 'sabb_nailss',
  address: null,
  city: null,
  maps_url: null,
  payment_methods: 'Paiement en espèces uniquement. Twint : +5.-',
  demo_notice: true,
  timezone: 'Europe/Zurich',
  currency: 'CHF',
  locale: 'fr-CH',
  slot_interval_minutes: 30,
  buffer_minutes: 0,
  min_notice_hours: 2,
  max_advance_days: 60,
  auto_confirm: true,
  cancellation_deadline_hours: 24,
  cancellation_policy: "Merci d'annuler au minimum 24 heures à l'avance.",
  late_policy: '10 minutes de retard = rendez-vous annulé.',
  booking_terms:
    "Ajoutez votre inspiration (3 photos max) au plus tard la veille du rendez-vous.\nPas de remplissage d'une autre prothésiste : ongles d'ailleurs = dépose + pose complète.\n3 ongles cassés = prix d'une pose complète. 5 ongles cassés ou plus = dépose + pose complète.",
  deposit_enabled: false,
  deposit_type: 'percent',
  deposit_value: 30,
  deposit_refundable: true,
  notify_admin_email: null,
  reminders_enabled: true,
  reminder_hours_before: 30,
  hero_title: 'L’élégance, du bout des doigts.',
  hero_subtitle: 'Poses gel, remplissages et nail art sur mesure. Sur rendez-vous, réservation en ligne en une minute.',
  hero_images: ['/realisations/04-stiletto-french-perles-or.jpg', '/realisations/01-amande-leopard-fleur-or.jpg'],
  about_title: null,
  about_text: null,
  about_image_url: null,
  seo_description: 'Sabb_nailss, prothésiste ongulaire : réservez en ligne votre pose complète, remplissage, gainage ou dépose.',
}

const cat = (i: number, name: string, slug: string, description: string): Category => ({
  id: `demo-cat-${i}`,
  name,
  slug,
  description,
  position: i,
  active: true,
})

export const DEMO_CATEGORIES: Category[] = [
  cat(1, 'Poses complètes', 'poses', ''),
  cat(2, 'Remplissage', 'remplissage', ''),
  cat(3, 'Gainage et dépose', 'gainage-depose', ''),
]

let optionSeq = 0
const opt = (serviceId: string, name: string, price: number, duration: number) => ({
  id: `demo-opt-${++optionSeq}`,
  service_id: serviceId,
  name,
  price_cents: price,
  duration_minutes: duration,
  position: optionSeq,
  active: true,
})

const svc = (
  i: number,
  catIndex: number,
  name: string,
  slug: string,
  description: string,
  price: number,
  duration: number,
  finish: string,
  popular: boolean,
  options: [string, number, number][] = [],
): Service => {
  const id = `demo-svc-${i}`
  return {
    id,
    category_id: `demo-cat-${catIndex}`,
    name,
    slug,
    description,
    price_cents: price,
    duration_minutes: duration,
    image_url: null,
    finish,
    popular,
    active: true,
    position: i,
    service_options: options.map(([n, p, d]) => opt(id, n, p, d)),
  }
}

const ART: [string, number, number] = ['Nail art', 500, 15]
const AUTRE: [string, number, number] = ["Dépose d'une autre prothésiste", 2000, 30]
const CASSES: [string, number, number] = ['Plus de 2 ongles cassés', 500, 15]
const R = '/realisations/'
const withImage = (s: Service, image: string | null): Service => ({ ...s, image_url: image })

export const DEMO_SERVICES: Service[] = [
  withImage(svc(1, 1, 'Pose complète XS-S-M', 'pose-xs-s-m', '', 3000, 120, 'french', true, [ART, AUTRE]), `${R}11-carre-french-blanc.jpg`),
  withImage(svc(2, 1, 'Pose complète L-XL', 'pose-l-xl', '', 3500, 135, 'french', true, [ART, AUTRE]), `${R}01-amande-leopard-fleur-or.jpg`),
  withImage(svc(3, 1, 'Pose complète XXL', 'pose-xxl', '', 4000, 150, 'french', true, [ART, AUTRE]), `${R}04-stiletto-french-perles-or.jpg`),
  withImage(svc(4, 2, 'Remplissage XS-S-M', 'remplissage-xs-s-m', 'Uniquement sur une pose Sabb_nailss.', 2500, 90, 'nude', false, [ART, CASSES]), `${R}07-carre-french-brun-blanc-or.jpg`),
  withImage(svc(5, 2, 'Remplissage L-XL', 'remplissage-l-xl', 'Uniquement sur une pose Sabb_nailss.', 3000, 105, 'nude', false, [ART, CASSES]), `${R}09-amande-french-rouge-fleur.jpg`),
  withImage(svc(6, 2, 'Remplissage XXL', 'remplissage-xxl', 'Uniquement sur une pose Sabb_nailss.', 3500, 120, 'nude', false, [ART, CASSES]), `${R}06-stiletto-french-leopard.jpg`),
  withImage(svc(7, 3, 'Gainage sur ongles naturels', 'gainage', '', 2500, 75, 'baby-boomer', false, [ART]), `${R}08-amande-babyboomer-anneaux-or.jpg`),
  svc(8, 3, 'Dépose', 'depose', "Retrait d'une pose Sabb_nailss.", 1500, 30, 'nude', false),
  svc(9, 3, "Dépose d'une autre prothésiste", 'depose-autre', "Retrait d'une pose faite ailleurs.", 2000, 45, 'nude', false),
]

export const DEMO_GALLERY: GalleryItem[] = [
  ['01-amande-leopard-fleur-or.jpg', 'Amande, french léopard, fleur 3D et perles dorées'],
  ['02-carre-rose-leopard-fleur.jpg', 'Carré rose, french léopard et fleur 3D'],
  ['03-carre-french-tartan.jpg', 'Carré, french blanche et motif tartan'],
  ['04-stiletto-french-perles-or.jpg', 'Stiletto, french blanche, perles et anneaux dorés'],
  ['05-amande-french-chocolat-pois.jpg', 'Amande, french chocolat à pois et fleur'],
  ['06-stiletto-french-leopard.jpg', 'Stiletto, french blanche et léopard'],
  ['07-carre-french-brun-blanc-or.jpg', 'Carré, french brune et blanche, détails dorés'],
  ['08-amande-babyboomer-anneaux-or.jpg', 'Amande baby boomer et anneaux dorés'],
  ['09-amande-french-rouge-fleur.jpg', 'Amande, french rouge, liseré doré et fleur'],
  ['10-carre-long-rayures-rose-noir.jpg', 'Carré long, rayures rose et noir'],
  ['11-carre-french-blanc.jpg', 'Carré, french blanche'],
].map(([file, caption], i) => ({
  id: `demo-photo-${i + 1}`,
  image_url: `/realisations/${file}`,
  finish: 'nude',
  caption,
  featured: true,
  position: i + 1,
  created_at: '2026-11-29T00:00:00Z',
}))

export const DEMO_TESTIMONIALS: Testimonial[] = [
  ['Exemple d’avis', 'Ici s’affichera un avis cliente. Ajoutez vos vrais avis dans l’espace admin, rubrique Contenus.', 'Pose gel sur chablon'],
  ['Exemple d’avis', 'Copiez un commentaire reçu sur Instagram ou Google, indiquez le prénom et la prestation, puis activez-le.', 'Remplissage gel'],
  ['Exemple d’avis', 'Les avis inactifs restent invisibles sur le site tant que vous ne les publiez pas.', 'Semi-permanent mains'],
].map(([author, text, service], i) => ({ id: `demo-t-${i}`, author, text, service, rating: 5, position: i, active: true }))

export const DEMO_FAQS: Faq[] = [
  ['Combien de temps tient une pose en gel ?', 'Trois à quatre semaines selon la pousse de vos ongles. Au-delà, un remplissage permet de garder une pose solide et équilibrée.'],
  ['Quelle différence entre gel et semi-permanent ?', "Le semi-permanent est une couleur appliquée sur l'ongle naturel, sans le rallonger ; il tient deux à trois semaines. Le gel renforce ou rallonge l'ongle et permet de travailler la forme."],
  ['Je porte déjà une pose faite ailleurs, que choisir ?', "Ajoutez l'option « dépose d'une pose existante » à votre prestation. Je ne fais pas de remplissage sur une pose réalisée par une autre prothésiste."],
  ["Puis-je venir avec une photo d'inspiration ?", "Oui, et c'est même conseillé. Indiquez-le dans les précisions de réservation, ou envoyez-la sur Instagram avant le rendez-vous."],
  ['Comment annuler ou déplacer mon rendez-vous ?', "Utilisez le lien « gérer mon rendez-vous » présent dans l'e-mail de confirmation. L'annulation est gratuite jusqu'à 48 heures avant."],
  ['Comment se passe le paiement ?', 'Le solde se règle sur place. Selon la période, un acompte peut être demandé en ligne pour confirmer la réservation ; il est déduit du prix total.'],
  ['Le matériel est-il stérilisé ?', 'Oui. Les outils métalliques sont désinfectés puis stérilisés entre chaque cliente, et les limes sont à usage unique.'],
].map(([question, answer], i) => ({ id: `demo-f-${i}`, question, answer, position: i, active: true }))

export const DEMO_HOURS: WorkingHours[] = [
  [2, '09:00', '12:30'], [2, '13:30', '18:30'],
  [3, '09:00', '12:30'], [3, '13:30', '18:30'],
  [4, '09:00', '12:30'], [4, '13:30', '20:00'],
  [5, '09:00', '12:30'], [5, '13:30', '18:30'],
  [6, '09:00', '15:00'],
].map(([weekday, start_time, end_time], i) => ({
  id: `demo-h-${i}`,
  weekday: weekday as number,
  start_time: `${start_time}:00`,
  end_time: `${end_time}:00`,
}))
