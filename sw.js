// =========================================
// CHẤM CÔNG NHANH
// DESIGN BY THĂNG QUANG
// VERSION 2.2
// =========================================

const CACHE_NAME = "cham-cong-nhanh-v2.2";

const FILES = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./icons/chamcong.png",
    "./icons/chamcong2.png"
];

// Cài đặt bộ nhớ ngoại tuyến

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(CACHE_NAME)

            .then(cache => {

                return cache.addAll(FILES);

            })

            .then(() => self.skipWaiting())

    );

});

// Xóa cache của phiên bản cũ

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(keys => {

                return Promise.all(

                    keys.filter(key =>

                        (
                            key.startsWith("pink-salary-") ||
                            key.startsWith("so-luong-") ||
                            key.startsWith("cham-cong-nhanh-")
                        ) &&

                        key !== CACHE_NAME

                    ).map(key => caches.delete(key))

                );

            })

            .then(() => self.clients.claim())

    );

});

// Xử lý mạng và chế độ offline

self.addEventListener("fetch", event => {

    const request = event.request;

    if (
        request.method !== "GET" ||

        new URL(request.url).origin !==
            self.location.origin ||

        !request.url.startsWith(
            self.registration.scope
        )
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

                    const page = await cache.match(
                        "./index.html"
                    );

                    if (page) {

                        return page;

                    }

                }

                return Response.error();

            }

        })()

    );

});