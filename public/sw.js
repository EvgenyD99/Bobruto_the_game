const cacheName = "bobruto-0.1.0";
self.oninstall = (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const html = await fetch("./", { cache: "reload" });
      const js = (await html.clone().text()).match(
        /src="(\.\/assets\/[^"]+\.js)"/,
      )[1];
      const css = (await html.clone().text()).match(
        /href="(\.\/assets\/[^"]+\.css)"/,
      )[1];
      await cache.addAll([
        css,
        js,
        "./face.svg",
        "./arena.png",
        "./polygon.webp",
        "./prologue-1.webp", "./prologue-2.webp", "./prologue-3.webp",
        "./actors.png",
        "./combat.png",
        "./town.webp",
        "./forest/bridge.webp", "./forest/falls.webp", "./forest/cedar.webp", "./forest/atlas.webp",
        ...Array.from({ length: 12 }, (_, i) => "./streets/" + i + ".webp"),
        "./home.webp",
        "./shop.webp",
        "./hall.webp",
        "./forge.webp",
        "./sluice.webp",
        "./barsunuki.webp",
        "./people.webp",
        "./genin-192.png",
        "./genin-512.png",
        "./app.webmanifest",
      ]);
      await cache.put("./", html);
      await self.skipWaiting();
    })(),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("bobruto-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
self.onfetch = (e) => {
  if (e.request.url.startsWith(self.registration.scope))
    e.respondWith(
      (async () => {
        const cache = await caches.open(cacheName);
        return (
          (await cache.match(
            e.request.mode === "navigate" ? "./" : e.request,
          )) || fetch(e.request)
        );
      })(),
    );
};
