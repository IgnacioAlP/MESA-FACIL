"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/service-worker.js").catch((error: unknown) => {
        console.error("No se pudo registrar el service worker.", error);
      });
    }
  }, []);
  return null;
}
