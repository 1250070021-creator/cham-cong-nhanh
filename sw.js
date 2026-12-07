// =========================================
// CHẤM CÔNG NHANH
// DESIGN BY THĂNG QUANG
// VERSION 2.4
// =========================================

const CACHE_NAME = "cham-cong-nhanh-v2.4";

const FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];

const ICONS = [
    "./icons/chamcong.png",
    "./icons/chamcong2.png"
];

self.addEventListener("install", event => {

    event.waitUntil(

        (async () => {

            const cache = await caches.open(CACHE_NAME);

            await cache.addAll(FILES);

            await Promise.allSettled(
                ICONS.map(file => cache.add(file))
            );

            await self.skipWaiting();

        })()

    );

});

self.addEventListener("activate", event => {

    event.waitUntil(

        (async () => {

            const keys = await caches.keys();

            await Promise.all(

                keys.filter(key =>

                    (
                        key.startsWith("pink-salary-") ||
                        key.startsWith("so-luong-") ||
                        key.startsWith("cham-cong-nhanh-")
                    ) && key !== CACHE_NAME

                ).map(key => caches.delete(key))

            );

            await self.clients.claim();

        })()

    );

});

self.addEventListener("fetch", event => {

    const request = event.request;

    if (
        request.method !== "GET" ||
        new URL(request.url).origin !== self.location.origin ||
        !request.url.startsWith(self.registration.scope)
    ) {
        return;
    }

    event.respondWith(

        (async () => {

            const cache = await caches.open(CACHE_NAME);

            try {

                const response = await fetch(request);

                if (response.ok) {

                    await cache.put(
                        request,
                        response.clone()
                    ).catch(() => {});

                }

                return response;

            } catch (error) {

                const cached = await cache.match(request);

                if (cached) {
                    return cached;
                }

                if (request.mode === "navigate") {

                    const page = await cache.match("./index.html");

                    if (page) {
                        return page;
                    }

                }

                return Response.error();

            }

        })()

    );

});