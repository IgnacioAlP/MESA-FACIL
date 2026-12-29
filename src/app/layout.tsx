import type { Metadata } from "next";
import { Toaster } from "sonner";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mesa Fácil by Bravium",
  description: "Pedidos de mesa y gestión de cocina para Mesa Fácil by Bravium.",
  applicationName: "Mesa Fácil by Bravium",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Mesa Fácil" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        {children}
        <Toaster position="top-center" richColors />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
