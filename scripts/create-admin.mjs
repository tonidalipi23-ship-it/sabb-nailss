// Crée (ou promeut) le compte administrateur.
// Usage : npm run create-admin -- vous@exemple.ch "MotDePasseSolide"
import { createClient } from '@supabase/supabase-js'

const [email, password] = process.argv.slice(2)
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY

if (!email || !password) {
  console.error('Usage : npm run create-admin -- vous@exemple.ch "MotDePasseSolide"')
  process.exit(1)
}
if (!url || !key) {
  console.error('Renseignez NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local')
  process.exit(1)
}
if (password.length < 10) {
  console.error('Choisissez un mot de passe d’au moins 10 caractères.')
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false } })

let userId
const { data: created, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true })
if (error) {
  // Le compte existe peut-être déjà : on le retrouve et on met à jour le mot de passe.
  const { data: list } = await sb.auth.admin.listUsers({ perPage: 1000 })
  const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())
  if (!existing) {
    console.error('Création impossible :', error.message)
    process.exit(1)
  }
  await sb.auth.admin.updateUserById(existing.id, { password })
  userId = existing.id
} else {
  userId = created.user.id
}

const { error: adminError } = await sb.from('admins').upsert({ user_id: userId })
if (adminError) {
  console.error('Compte créé mais droits admin non attribués :', adminError.message)
  process.exit(1)
}
console.log(`✓ ${email} peut maintenant se connecter sur /admin`)
