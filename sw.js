// Показывает напоминания, даже когда приложение закрыто.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data.json()
  } catch {
    // без текста покажем общее напоминание
  }
  const { title, body, tag } = payload.data ?? {}
  event.waitUntil(
    self.registration.showNotification(title || 'Атомные привычки', {
      body: body || 'Загляните отметить привычки на сегодня.',
      icon: 'icon-192.png',
      badge: 'badge-96.png',
      tag: tag || 'reminder',
      lang: 'ru',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.registration.scope))
      return open ? open.focus() : self.clients.openWindow(self.registration.scope)
    }),
  )
})
