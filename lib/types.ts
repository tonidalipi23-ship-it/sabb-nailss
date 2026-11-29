export type Settings = {
  id: number
  brand_name: string
  brand_tagline: string
  owner_name: string
  email: string | null
  phone: string | null
  instagram_handle: string | null
  address: string | null
  city: string | null
  maps_url: string | null
  payment_methods: string | null
  demo_notice: boolean
  timezone: string
  currency: string
  locale: string
  slot_interval_minutes: number
  buffer_minutes: number
  min_notice_hours: number
  max_advance_days: number
  auto_confirm: boolean
  cancellation_deadline_hours: number
  cancellation_policy: string | null
  late_policy: string | null
  booking_terms: string | null
  deposit_enabled: boolean
  deposit_type: 'percent' | 'fixed'
  deposit_value: number
  deposit_refundable: boolean
  notify_admin_email: string | null
  reminders_enabled: boolean
  reminder_hours_before: number
  hero_title: string | null
  hero_subtitle: string | null
  hero_images: string[]
  about_title: string | null
  about_text: string | null
  about_image_url: string | null
  seo_description: string | null
}

export type Category = {
  id: string
  name: string
  slug: string
  description: string | null
  position: number
  active: boolean
}

export type ServiceOption = {
  id: string
  service_id: string
  name: string
  price_cents: number
  duration_minutes: number
  position: number
  active: boolean
}

export type Service = {
  id: string
  category_id: string | null
  name: string
  slug: string
  description: string | null
  price_cents: number
  duration_minutes: number
  image_url: string | null
  finish: string
  popular: boolean
  active: boolean
  position: number
  service_options?: ServiceOption[]
}

export type WorkingHours = { id: string; weekday: number; start_time: string; end_time: string }

export type TimeOff = {
  id: string
  starts_at: string
  ends_at: string
  kind: 'vacation' | 'closure' | 'block'
  reason: string | null
}

export type Client = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  notes: string | null
  created_at: string
}

export type AppointmentStatus =
  | 'awaiting_payment'
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'no_show'
  | 'expired'

export type Appointment = {
  id: string
  client_id: string
  service_id: string | null
  service_name: string
  options: { id: string; name: string; price_cents: number; duration_minutes: number }[]
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  source: 'online' | 'admin'
  client_notes: string | null
  admin_notes: string | null
  price_cents: number
  discount_cents: number
  total_cents: number
  promo_code: string | null
  deposit_cents: number
  deposit_status: 'none' | 'pending' | 'paid' | 'refunded'
  stripe_session_id: string | null
  stripe_payment_intent: string | null
  payment_url: string | null
  hold_expires_at: string | null
  manage_token: string
  reminder_sent_at: string | null
  cancelled_at: string | null
  cancelled_by: 'client' | 'admin' | null
  cancel_reason: string | null
  created_at: string
  clients?: Client
}

export type PromoCode = {
  id: string
  code: string
  description: string | null
  discount_type: 'percent' | 'fixed'
  discount_value: number
  min_amount_cents: number
  max_uses: number | null
  used_count: number
  starts_at: string | null
  ends_at: string | null
  active: boolean
}

export type GalleryItem = {
  id: string
  image_url: string | null
  finish: string
  caption: string | null
  featured: boolean
  position: number
}

export type Testimonial = {
  id: string
  author: string
  text: string
  rating: number
  service: string | null
  position: number
  active: boolean
}

export type Faq = { id: string; question: string; answer: string; position: number; active: boolean }

export type ContactMessage = {
  id: string
  name: string
  email: string
  phone: string | null
  message: string
  read: boolean
  created_at: string
}

export type Quote = {
  service_name: string
  options: Appointment['options']
  duration_minutes: number
  price_cents: number
  discount_cents: number
  total_cents: number
  deposit_cents: number
  promo_code: string | null
  promo_error: string | null
}
