self.addEventListener("push", (event) => {
  const payload = event.data
    ? event.data.json()
    : { title: "Notificação do ÍGAS", url: "/agendamentos" };
  const pendingCount = Number.isInteger(payload.pendingCount)
    ? payload.pendingCount
    : undefined;

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title || "Notificação do ÍGAS", {
        body: payload.body || "Há uma atualização nos agendamentos.",
        icon: "/igas-pwa-512.png",
        image: "/igas-pwa-512.png",
        badge: "/push-badge.png",
        tag: payload.entryId ? `pending-booking-${payload.entryId}` : undefined,
        renotify: Boolean(payload.entryId),
        data: { url: payload.url || "/agendamentos" },
      }),
      pendingCount === undefined
        ? Promise.resolve()
        : self.navigator.setAppBadge?.(pendingCount) || Promise.resolve(),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(
    event.notification.data?.url || "/agendamentos",
    self.location.origin,
  );
  if (target.origin !== self.location.origin) {
    target.href = new URL("/agendamentos", self.location.origin).href;
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(self.location.origin) && "focus" in client) {
            return client.navigate(target.href).then((navigatedClient) =>
              navigatedClient?.focus(),
            );
          }
        }
        return self.clients.openWindow(target.href);
      },
    ),
  );
});
