"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Utensils } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";

const DEMO_TENANT_SLUG = "mesa-facil";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch(`/api/auth/session?tenant=${encodeURIComponent(DEMO_TENANT_SLUG)}`, { cache: "no-store" })
      .then((response) => response.json())
      .then((session) => {
        if (active && session.authenticated) {
          router.replace(session.role === "KITCHEN" || session.role === "WAITER"
            ? `/${DEMO_TENANT_SLUG}/cocina`
            : `/${DEMO_TENANT_SLUG}/admin`);
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [router]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantSlug: DEMO_TENANT_SLUG, email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo iniciar sesión.");
      router.replace(`/${DEMO_TENANT_SLUG}/admin`);
      router.refresh();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "No se pudo iniciar sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="mb-5 flex size-11 items-center justify-center rounded-xl bg-ink text-white"><Utensils size={20} /></div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-olive">Mesa Fácil by Bravium</p>
        <h1 className="mt-2 text-2xl font-semibold">Iniciar sesión</h1>
        <p className="mt-2 text-sm text-ink/55">Accede al panel de administración del restaurante.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label htmlFor="email" className="mb-2 block text-sm font-medium">Correo</label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
          <div><label htmlFor="password" className="mb-2 block text-sm font-medium">Contraseña</label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</Button>
        </form>
      </Card>
    </main>
  );
}
