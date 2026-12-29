import Link from "next/link";
import { ArrowUpRight, ChefHat, QrCode, Utensils } from "lucide-react";
import { Card } from "@/components/ui";

const destinations = [
  { href: "/mesa-facil/mesa/1", title: "Experiencia de mesa", description: "Prueba el menú y flujo de pedido como cliente.", icon: Utensils, tone: "bg-[#e9ede0]" },
  { href: "/mesa-facil/cocina", title: "Cocina en vivo", description: "Pedidos activos, estados y llamadas de atención.", icon: ChefHat, tone: "bg-[#f6e5d9]" },
  { href: "/mesa-facil/admin", title: "Administración", description: "Mesas, códigos QR y disponibilidad del menú.", icon: QrCode, tone: "bg-[#e8e7f2]" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-5 py-16">
      <div className="mb-12 max-w-xl">
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-ink text-white"><Utensils size={23} /></div>
        <p className="text-sm font-bold uppercase tracking-[.2em] text-olive">Mesa Fácil by Bravium</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">Una mesa lista para pedir.</h1>
        <p className="mt-5 text-lg leading-7 text-ink/65">Pedidos sin espera, atención más rápida y cocina siempre al tanto.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {destinations.map(({ href, title, description, icon: Icon, tone }) => (
          <Link href={href} key={href} className="group">
            <Card className="h-full p-6 transition hover:-translate-y-1 hover:shadow-md">
              <div className={`mb-7 flex size-12 items-center justify-center rounded-2xl ${tone}`}><Icon size={22} /></div>
              <h2 className="flex items-center justify-between text-xl font-semibold">{title}<ArrowUpRight size={19} className="transition group-hover:translate-x-1 group-hover:-translate-y-1" /></h2>
              <p className="mt-2 text-sm leading-6 text-ink/60">{description}</p>
            </Card>
          </Link>
        ))}
      </div>
      <p className="mt-12 text-xs text-ink/40">Prototipo MVP · Escanea un QR o abre una vista para comenzar.</p>
    </main>
  );
}
