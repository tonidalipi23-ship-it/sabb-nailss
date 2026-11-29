import 'server-only'

export const serverEnv = {
  serviceRoleKey: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  resendKey: process.env.RESEND_API_KEY ?? '',
  emailFrom: process.env.EMAIL_FROM ?? '',
  stripeSecret: process.env.STRIPE_SECRET_KEY ?? '',
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
}

export const isStripeConfigured = Boolean(serverEnv.stripeSecret)
export const isEmailConfigured = Boolean(serverEnv.resendKey && serverEnv.emailFrom)
