import { adminSettings, requireAdmin } from '@/lib/admin'
import { isEmailConfigured, isStripeConfigured } from '@/lib/server-env'
import Link from 'next/link'
import { ChartColumn, ChevronRight, Image as ImageIcon, Sparkles, Users } from 'lucide-react'
import { Collapsible, PageHeader } from '@/components/admin/layout-bits'
import { LogoutButton } from '@/components/admin/logout-button'
import { Field, Toggle, inputCls } from '@/components/admin/ui'
import { DepositFields, PasswordForm, SettingsForm } from '@/components/admin/simple-forms'
import { PushSetup } from '@/components/admin/push-setup'

export default async function SettingsPage() {
  const { supabase, user } = await requireAdmin()
  const s = await adminSettings(supabase)
  return (
    <>
      <PageHeader title="Réglages" />
      <div className="space-y-6">
        <PushSetup />

        <nav className="overflow-hidden rounded-2xl border border-nude/80 bg-perle" aria-label="Mon site">
          {[
            { href: '/admin/prestations', label: 'Mes tarifs et prestations', icon: Sparkles },
            { href: '/admin/contenus', label: 'Photos et textes du site', icon: ImageIcon },
            { href: '/admin/clientes', label: 'Mes clientes', icon: Users },
            { href: '/admin/statistiques', label: 'Statistiques', icon: ChartColumn },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 border-b border-nude px-4 py-4 last:border-b-0 hover:bg-voile">
              <Icon className="size-5 text-laque" />
              <span className="flex-1 font-semibold">{label}</span>
              <ChevronRight className="size-4 text-brume" />
            </Link>
          ))}
        </nav>
        <Collapsible title="Infos du site" description="Nom, Instagram, paiement, bandeau de démonstration.">
          <SettingsForm section="identite">
            <Field label="Nom de la marque">
              <input name="brand_name" defaultValue={s.brand_name} required className={inputCls} />
            </Field>
            <Field label="Activité (sous le nom)">
              <input name="brand_tagline" defaultValue={s.brand_tagline} className={inputCls} />
            </Field>
            <Field label="Votre prénom">
              <input name="owner_name" defaultValue={s.owner_name} className={inputCls} />
            </Field>
            <Field label="Compte Instagram" hint="Sans le @">
              <input name="instagram_handle" defaultValue={s.instagram_handle ?? ''} className={inputCls} />
            </Field>
            <Field label="E-mail de contact">
              <input name="email" type="email" defaultValue={s.email ?? ''} className={inputCls} />
            </Field>
            <Field label="Téléphone">
              <input name="phone" type="tel" defaultValue={s.phone ?? ''} className={inputCls} />
            </Field>
            <Field label="Adresse complète">
              <input name="address" defaultValue={s.address ?? ''} className={inputCls} />
            </Field>
            <Field label="Ville">
              <input name="city" defaultValue={s.city ?? ''} className={inputCls} />
            </Field>
            <Field label="Lien Google Maps" hint="Facultatif">
              <input name="maps_url" type="url" defaultValue={s.maps_url ?? ''} className={inputCls} />
            </Field>
            <Field label="Moyens de paiement sur place">
              <input name="payment_methods" defaultValue={s.payment_methods ?? ''} className={inputCls} />
            </Field>
            <Field label="Devise" hint="CHF, EUR…">
              <input name="currency" defaultValue={s.currency} maxLength={3} className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle
                name="demo_notice"
                defaultChecked={s.demo_notice}
                label="Afficher le bandeau « Site de démonstration »"
                hint="À laisser activé tant que le site n’est pas utilisé pour une vraie activité."
              />
            </div>
            <Field label="Fuseau horaire">
              <select name="timezone" defaultValue={s.timezone} className={inputCls}>
                {['Europe/Zurich', 'Europe/Paris', 'Europe/Brussels', 'Europe/Luxembourg', 'America/Montreal', 'Africa/Casablanca'].map((tz) => (
                  <option key={tz}>{tz}</option>
                ))}
              </select>
            </Field>
          </SettingsForm>
        </Collapsible>

        <Collapsible title="Règles de réservation" description="Validation, annulation, retard, conditions.">
          <SettingsForm section="politique">
            <div className="sm:col-span-2">
              <Toggle
                name="manual_validation"
                defaultChecked={!s.auto_confirm}
                label="Valider moi-même chaque réservation"
                hint="Désactivé : la réservation est confirmée instantanément. Activé : le créneau est bloqué et vous acceptez ou refusez."
              />
            </div>
            <Field label="Annulation en ligne possible jusqu’à (heures avant)">
              <input name="cancellation_deadline_hours" type="number" min={0} max={336} defaultValue={s.cancellation_deadline_hours} className={inputCls} />
            </Field>
            <span />
            <Field label="Politique d’annulation" className="sm:col-span-2">
              <textarea name="cancellation_policy" defaultValue={s.cancellation_policy ?? ''} rows={4} className={inputCls} />
            </Field>
            <Field label="Règles en cas de retard" className="sm:col-span-2">
              <textarea name="late_policy" defaultValue={s.late_policy ?? ''} rows={3} className={inputCls} />
            </Field>
            <Field label="Conditions avant la venue" hint="Repris dans l’e-mail de rappel." className="sm:col-span-2">
              <textarea name="booking_terms" defaultValue={s.booking_terms ?? ''} rows={3} className={inputCls} />
            </Field>
          </SettingsForm>
        </Collapsible>

        <Collapsible title="Acompte en ligne" description={isStripeConfigured ? 'Stripe est connecté.' : 'Non utilisé.'}>
          <SettingsForm section="acompte">
            <DepositFields s={s} stripeReady={isStripeConfigured} />
          </SettingsForm>
        </Collapsible>

        <Collapsible title="E-mails" description={isEmailConfigured ? 'Envoyés via Resend.' : 'Non utilisés : les alertes arrivent en notification.'}>
          <SettingsForm section="notifications">
            <Field label="Recevoir aussi les alertes par e-mail sur" hint={`Vide = ${s.email ?? 'e-mail de contact'}`}>
              <input name="notify_admin_email" type="email" defaultValue={s.notify_admin_email ?? ''} className={inputCls} />
            </Field>
            <Field label="Rappel envoyé jusqu’à (heures avant)" hint="Le rappel part chaque jour vers 17 h pour les rendez-vous dans ce délai.">
              <input name="reminder_hours_before" type="number" min={1} max={168} defaultValue={s.reminder_hours_before} className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <Toggle name="reminders_enabled" defaultChecked={s.reminders_enabled} label="Envoyer un rappel automatique aux clientes" />
            </div>
          </SettingsForm>
        </Collapsible>

        <div id="mot-de-passe" className="scroll-mt-24">
          <Collapsible title="Mot de passe" description={`Compte : ${user.email}`}>
            <PasswordForm />
          </Collapsible>
        </div>
        <LogoutButton />
      </div>
    </>
  )
}
