"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, Input } from "@/components/ui";

type Tenant = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  createdAt: string;
  _count: { users: number; tables: number };
};

async function readJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
  return data;
}

export function PlatformPanel() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/platform/tenants", { cache: "no-store" });
    setTenants(await readJson(response));
  }, []);

  useEffect(() => {
    void refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "No se pudieron cargar los tenants."));
  }, [refresh]);

  async function createTenant(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch("/api/platform/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slug, adminEmail, adminPassword }),
      });
      await readJson(response);
      setName("");
      setSlug("");
      setAdminEmail("");
      setAdminPassword("");
      await refresh();
      toast.success("Tenant y administrador creados");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear el tenant.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/platform/auth/logout", { method: "POST" });
    router.replace("/platform/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-cream">
      <header className="border-b border-black/10 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-ink text-white"><Building2 size={19} /></div><div><h1 className="font-bold">Mesa Fácil by Bravium</h1><p className="text-xs text-ink/55">Superadministración</p></div><Button variant="outline" className="ml-auto" onClick={logout}>Cerrar sesión</Button></div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
          <Card className="p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-olive">Nuevo restaurante</p>
            <h2 className="mt-1 text-2xl font-semibold">Crear tenant</h2>
            <form onSubmit={createTenant} className="mt-5 space-y-3">
              <div><label htmlFor="tenant-name" className="mb-2 block text-sm font-medium">Nombre</label><Input id="tenant-name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></div>
              <div><label htmlFor="tenant-slug" className="mb-2 block text-sm font-medium">Slug</label><Input id="tenant-slug" required minLength={3} maxLength={80} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="ej. los-andes" value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase())} /></div>
              <div><label htmlFor="admin-email" className="mb-2 block text-sm font-medium">Correo del administrador</label><Input id="admin-email" type="email" required maxLength={254} value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} /></div>
              <div><label htmlFor="admin-password" className="mb-2 block text-sm font-medium">Contraseña inicial</label><Input id="admin-password" type="password" required minLength={8} maxLength={200} value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} /></div>
              <Button type="submit" className="w-full" disabled={busy}><Plus size={16} />Crear tenant y administrador</Button>
            </form>
          </Card>
          <section>
            <div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-olive">Clientes</p><h2 className="mt-1 text-2xl font-semibold">Tenants registrados</h2></div><Badge>{tenants.length}</Badge></div>
            <div className="space-y-3">
              {tenants.map((tenant) => (
                <Card key={tenant.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-3"><div className="min-w-48 flex-1"><p className="font-semibold">{tenant.name}</p><p className="text-sm text-ink/55">/{tenant.slug}</p></div><Badge tone={tenant.active ? "green" : "red"}>{tenant.active ? "Activo" : "Inactivo"}</Badge><span className="text-sm text-ink/55">{tenant._count.users} usuarios · {tenant._count.tables} mesas</span></div>
                </Card>
              ))}
              {!tenants.length && <Card className="p-5 text-sm text-ink/55">Todavía no hay tenants registrados.</Card>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
