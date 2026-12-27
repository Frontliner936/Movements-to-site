// Monetag has been removed. This replaces its service worker and unregisters it.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const subscription = await self.registration.pushManager?.getSubscription();
    if (subscription) await subscription.unsubscribe();
    await self.registration.unregister();
  })());
});
