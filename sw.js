// =========================================
// CHẤM CÔNG NHANH
// DESIGN BY THĂNG QUANG
// SERVICE WORKER
// =========================================

const CACHE_NAME = "cham-cong-nhanh-v2.1";

const FILES = [

    "./",

    "./index.html",

    "./style.css",

    "./app.js",

    "./manifest.json"

];

const OPTIONAL_FILES = [

    "./icons/icon-192.png",

    "./icons/icon-512.png"

];

// Cài đặt ứng dụng

self.addEventListener("install", event => {

    event.waitUntil(

        (async () => {

            const cache = await caches.open(

                CACHE_NAME

            );

            await cache.addAll(FILES);

            // Thiếu icon vẫn cho phép chạy thử app

            await Promise.allSettled(

                OPTIONAL_FILES.map(

                    file => cache.add(file)

                )

            );

            await self.skipWaiting();

        })()

    );

});

// Xóa cache phiên bản cũ

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys()

            .then(keys => Promise.all(

                keys.filter(key =>

                    (

                        key.startsWith("pink-salary-") ||

                        key.startsWith("so-luong-") ||

                        key.startsWith("cham-cong-nhanh-")

                    ) &&

                    key !== CACHE_NAME

                ).map(key => caches.delete(key))

            ))

            .then(() => self.clients.claim())

    );

});

// Xử lý yêu cầu mạng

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

            const cache =

                await caches.open(CACHE_NAME);

            try {

                // Ưu tiên lấy phiên bản mới trên mạng

                const response = await fetch(request);

                if (response.ok) {

                    await cache.put(

                        request,

                        response.clone()

                    ).catch(() => {});

                }

                return response;

            } catch (error) {

                // Khi mất mạng sẽ dùng bản đã lưu

                const cached =

                    await cache.match(request);

                if (cached) {

                    return cached;

                }

                if (request.mode === "navigate") {

                    const page =

                        await cache.match("./index.html");

                    if (page) {

                        return page;

                    }

                }

                return Response.error();

            }

        })()

    );

});