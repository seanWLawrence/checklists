"use client";

import { useEffect } from "react";

const SERVICE_WORKER_CACHE_NAMES = new Set([
  "next-static-assets",
  "static-assets",
  "public-api-docs",
]);

export const ServiceWorkerDevReset = () => {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      return;
    }

    void (async () => {
      if (!("serviceWorker" in navigator)) {
        return;
      }

      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map((registration) => registration.unregister()),
      );

      let deletedCacheCount = 0;

      if ("caches" in window) {
        const cacheKeys = await caches.keys();
        const cachesToDelete = cacheKeys.filter(
          (key) =>
            key.includes("serwist") ||
            key.includes("precache") ||
            SERVICE_WORKER_CACHE_NAMES.has(key),
        );

        const deletionResults = await Promise.all(
          cachesToDelete.map((key) => caches.delete(key)),
        );
        deletedCacheCount = deletionResults.filter(Boolean).length;
      }

      // A page that was already controlled by a service worker remains controlled
      // until its next navigation. Reload once so Fast Refresh starts unproxied.
      if (registrations.length > 0 || deletedCacheCount > 0) {
        window.location.reload();
      }
    })();
  }, []);

  return null;
};
