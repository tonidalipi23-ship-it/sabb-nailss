// Service worker de l'espace admin : affiche les notifications de réservation
// et ouvre le bon rendez-vous quand on touche la notification.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }
  // Sur iPhone, chaque message reçu doit afficher une notification, sinon l'abonnement est coupé.
  event.waitUntil(
    self.registration.showNotification(data.title || 'sabb_nailss', {
      body: data.body || '',
      icon: '/admin-icon-192.png',
      badge: '/admin-badge-96.png',
      tag: data.tag,
      data: { url: data.url || '/admin' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL((event.notification.data && event.notification.data.url) || '/admin', self.location.origin).href
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin + '/admin')) {
          await client.focus()
          if ('navigate' in client) await client.navigate(target)
          return
        }
      }
      await self.clients.openWindow(target)
    })(),
  )
})
