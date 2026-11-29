// Données d'exemple utilisées uniquement quand Supabase n'est pas encore configuré
// (aperçu local). En production, tout vient de la base et de l'espace admin.
import type { Category, Faq, GalleryItem, Service, Settings, Testimonial, WorkingHours } from './types'

export const DEFAULT_SETTINGS: Settings = {
  id: 1,
  brand_name: 'sabb_nailss',
  brand_tagline: "Atelier d'ongles",
  owner_name: 'Léa',
  email: 'contact@sabb-nailss.ch',
  phone: '+41 79 000 00 00',
  instagram_handle: 'sabb_nailss',
  address: "Rue de l'Atelier 12, 1201 Genève",
  city: 'Genève',
  maps_url: null,
  payment_methods: 'TWINT, carte ou espèces, sur place',
  demo_notice: true,
  timezone: 'Europe/Zurich',
  currency: 'CHF',
  locale: 'fr-CH',
  slot_interval_minutes: 30,
  buffer_minutes: 15,
  min_notice_hours: 12,
  max_advance_days: 60,
  auto_confirm: true,
  cancellation_deadline_hours: 48,
  cancellation_policy:
    "Vous pouvez annuler ou déplacer votre rendez-vous gratuitement jusqu'à 48 heures avant, depuis le lien reçu par e-mail. Passé ce délai, l'acompte éventuel est conservé. Une absence sans prévenir entraîne le refus des prochaines réservations en ligne.",
  late_policy:
    'Au-delà de 15 minutes de retard, la prestation peut être raccourcie pour ne pas décaler les clientes suivantes, ou reportée si le temps restant ne suffit pas. Le tarif complet reste dû.',
  booking_terms:
    "Merci d'arriver avec des ongles propres et sans vernis classique. Signalez toute allergie ou ongle abîmé dans les précisions de réservation. Les poses réalisées ailleurs sont déposées avant toute nouvelle pose (option « dépose »).",
  deposit_enabled: false,
  deposit_type: 'percent',
  deposit_value: 30,
  deposit_refundable: true,
  notify_admin_email: null,
  reminders_enabled: true,
  reminder_hours_before: 30,
  hero_title: 'Des ongles qui se remarquent de loin et se regardent de près.',
  hero_subtitle:
    'Gel, semi-permanent et nail art sur mesure dans un atelier privé à Genève. Choisissez votre prestation et votre créneau : la confirmation arrive aussitôt par e-mail.',
  hero_images: [],
  about_title: 'Un atelier, une seule cliente à la fois',
  about_text:
    "Je reçois une seule personne à la fois, sans file d'attente ni téléphone qui sonne. Chaque pose commence par un vrai diagnostic de vos ongles naturels : forme, longueur, résistance. Puis on choisit ensemble la teinte et la finition, et je prends le temps qu'il faut pour un résultat qui tient trois à quatre semaines.\n\nLe matériel est désinfecté et stérilisé entre chaque cliente, les limes sont à usage unique.",
  about_image_url: null,
  seo_description:
    'Prothésiste ongulaire à Genève : pose gel, semi-permanent, remplissage et nail art. Réservation en ligne, confirmation immédiate.',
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
  cat(1, 'Pose complète', 'pose-complete', 'Extensions en gel sur chablon ou capsules, forme et longueur au choix.'),
  cat(2, 'Gel', 'gel', 'Gainage sur ongles naturels pour les renforcer sans les rallonger.'),
  cat(3, 'Remplissage', 'remplissage', 'Entretien de votre pose, idéalement toutes les 3 à 4 semaines.'),
  cat(4, 'Semi-permanent', 'semi-permanent', 'Couleur brillante qui tient deux à trois semaines, sans extension.'),
  cat(5, 'Nail art', 'nail-art', 'Décors dessinés à la main, chrome, french, baby boomer.'),
  cat(6, 'Dépose', 'depose', "Retrait en douceur, sans abîmer l'ongle naturel."),
  cat(7, 'Réparation', 'reparation', 'Un ongle cassé ou décollé entre deux rendez-vous.'),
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

const FRENCH: [string, number, number] = ['French ou baby boomer', 1500, 15]
const CHROME: [string, number, number] = ['Effet chrome ou miroir', 1000, 10]
const ART2: [string, number, number] = ['Nail art sur 2 ongles', 1000, 15]
const DEPOSE: [string, number, number] = ["Dépose d'une pose existante", 1500, 20]

export const DEMO_SERVICES: Service[] = [
  svc(1, 1, 'Pose gel sur chablon', 'pose-gel-chablon', 'Extension sur mesure modelée en gel, pour une forme parfaitement fine : amande, ballerine, carrée ou stiletto. Couleur unie incluse.', 12000, 150, 'cerise', true, [FRENCH, CHROME, ART2, DEPOSE]),
  svc(2, 1, 'Pose capsules et gel', 'pose-capsules-gel', 'Capsules adaptées à votre ongle puis recouvertes de gel. Plus rapide que le chablon, tout aussi solide.', 10500, 120, 'lait', false, [FRENCH, CHROME, DEPOSE]),
  svc(3, 2, 'Gainage gel', 'gainage-gel', 'Une fine couche de gel sur vos ongles naturels pour les protéger et les laisser pousser. Couleur unie incluse.', 8500, 90, 'nude', true, [FRENCH, ART2]),
  svc(4, 3, 'Remplissage gel', 'remplissage-gel', "Comblement de la repousse, reprise de la forme et nouvelle couleur unie. Jusqu'à 4 semaines après la pose.", 8000, 90, 'french', true, [FRENCH, CHROME, ART2, ['Nail art sur 10 ongles', 3000, 40]]),
  svc(5, 4, 'Semi-permanent mains', 'semi-permanent-mains', 'Préparation des cuticules, mise en forme et couleur semi-permanente au choix parmi le nuancier.', 5500, 60, 'cerise', true, [['French', 1000, 15], ['Dépose semi-permanent', 1000, 15]]),
  svc(6, 4, 'Semi-permanent pieds', 'semi-permanent-pieds', 'Mise en forme, soin des cuticules et couleur semi-permanente pour les pieds.', 6000, 60, 'noir', false, [['Dépose semi-permanent', 1000, 15]]),
  svc(7, 5, 'Pose gel et nail art signature', 'pose-nail-art', "Pose complète en gel avec un décor dessiné à la main sur l'ensemble des ongles. Apportez vos inspirations.", 14500, 180, 'marbre', true),
  svc(8, 5, 'Baby boomer', 'baby-boomer', 'Dégradé blanc laiteux vers rose naturel, la finition la plus demandée pour un rendu élégant au quotidien.', 9500, 105, 'baby-boomer', false),
  svc(9, 6, 'Dépose gel ou capsules', 'depose-gel', 'Retrait complet en douceur, limage et soin nourrissant des ongles naturels.', 3000, 30, 'lait', false),
  svc(10, 6, 'Dépose semi-permanent', 'depose-semi-permanent', 'Retrait du semi-permanent et soin des ongles.', 2000, 20, 'nude', false),
  svc(11, 7, "Réparation d'un ongle", 'reparation-ongle', "Un ongle cassé, fendu ou décollé, réparé à l'identique.", 1000, 15, 'chrome', false),
]

export const DEMO_GALLERY: GalleryItem[] = [
  ['cerise', 'Amande rouge laque'],
  ['baby-boomer', 'Baby boomer laiteux'],
  ['chrome', 'Chrome perle'],
  ['marbre', 'Marbre blanc'],
  ['french', 'French fine'],
  ['oeil-de-chat', 'Œil-de-chat bordeaux'],
  ['paillettes', 'Paillettes champagne'],
  ['noir', 'Noir brillant'],
].map(([finish, caption], i) => ({ id: `demo-g-${i}`, image_url: null, finish, caption, featured: true, position: i }))

// Exemples d'affichage uniquement (mode démo) : à remplacer par de vrais avis.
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
