self.addEventListener("push", (event) => {
  let payload = {
    title: "Nuovo commento sul blog",
    body: "Qualcuno ha lasciato un nuovo commento.",
    url: "/scrivi/statistiche",
  };
  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/img/p3.jpg",
      badge: "/img/p3.jpg",
      data: { url: payload.url || "/scrivi/statistiche" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = event.notification.data?.url || "/scrivi/statistiche";
  const targetUrl = new URL(rawUrl, self.location.origin).toString();

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("navigate" in client && "focus" in client) {
          return client.navigate(targetUrl).then(() => client.focus());
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
