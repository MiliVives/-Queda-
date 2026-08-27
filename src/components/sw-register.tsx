"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    // Solo en producción: en dev, el SW cachea /_next/static y sirve chunks viejos
    // aunque el código haya cambiado, dando falsos resultados al probar la app.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
