"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Download, Plus, Printer, QrCode, Users, Utensils, X } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui";
import { money } from "@/lib/utils";

type Table = { id: string; number: number; label: string; active: boolean };
type Item = { id: string; categoryId: string; name: string; description: string | null; price: string; imageUrl: string | null; available: boolean };
type Category = { id: string; name: string; sortOrder: number; items: Item[] };
type TenantUser = { id: string; email: string; role: "ADMIN" | "MANAGER" | "KITCHEN" | "WAITER"; active: boolean; createdAt: string };

async function readJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
  return data;
}

export function AdminPanel({ tenantSlug, role }: { tenantSlug: string; role: string }) {
  const [tables, setTables] = useState<Table[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tableNumber, setTableNumber] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemDescription, setItemDescription] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemCategory, setItemCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [userEmail, setUserEmail] = useState("");
  const [userPassword, setUserPassword] = useState("");
  const [userRole, setUserRole] = useState<TenantUser["role"]>("WAITER");

  const refresh = useCallback(async () => {
    const [tableResponse, menuResponse] = await Promise.all([
      fetch(`/api/tables?tenant=${encodeURIComponent(tenantSlug)}`, { cache: "no-store" }),
      fetch(`/api/menu?tenant=${encodeURIComponent(tenantSlug)}`, { cache: "no-store" }),
    ]);
    const [nextTables, nextCategories] = await Promise.all([readJson(tableResponse), readJson(menuResponse)]) as [Table[], Category[]];
    setTables(nextTables);
    setCategories(nextCategories);
    if (!itemCategory && nextCategories[0]) setItemCategory(nextCategories[0].id);
  }, [itemCategory, tenantSlug]);

  useEffect(() => {
    refresh().catch((error: unknown) => toast.error(error instanceof Error ? error.message : "No se pudo cargar administración."));
  }, [refresh]);

  useEffect(() => {
    if (role !== "ADMIN") return;
    fetch(`/api/users?tenant=${encodeURIComponent(tenantSlug)}`, { cache: "no-store" })
      .then(readJson)
      .then((loadedUsers: TenantUser[]) => setUsers(loadedUsers))
      .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "No se pudieron cargar los usuarios."));
  }, [role, tenantSlug]);

  async function addUser(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`/api/users?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: userEmail, password: userPassword, role: userRole }),
      });
      const user = await readJson(response) as TenantUser;
      setUsers((current) => [...current, user]);
      setUserEmail("");
      setUserPassword("");
      setUserRole("WAITER");
      toast.success("Usuario creado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear el usuario.");
    } finally {
      setBusy(false);
    }
  }

  async function updateUser(user: TenantUser, patch: Partial<Pick<TenantUser, "role" | "active">>) {
    try {
      const response = await fetch(`/api/users/${user.id}?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const updated = await readJson(response) as TenantUser;
      setUsers((current) => current.map((currentUser) => currentUser.id === updated.id ? updated : currentUser));
      toast.success("Usuario actualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar el usuario.");
    }
  }

  async function createTable(number: number, label?: string) {
    const response = await fetch(`/api/tables?tenant=${encodeURIComponent(tenantSlug)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number, label }),
    });
    await readJson(response);
  }

  async function addOneTable(event: FormEvent) {
    event.preventDefault();
    const number = Number(tableNumber);
    if (!Number.isInteger(number) || number < 1) {
      toast.error("Ingresa un número de mesa válido.");
      return;
    }
    setBusy(true);
    try {
      await createTable(number);
      setTableNumber("");
      await refresh();
      toast.success(`Mesa ${number} creada`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear la mesa.");
    } finally {
      setBusy(false);
    }
  }

  async function createTwentyTables() {
    const existing = new Set(tables.map((table) => table.number));
    const missing = Array.from({ length: 20 }, (_, index) => index + 1).filter((number) => !existing.has(number));
    if (!missing.length) {
      toast.info("Las mesas 1 a 20 ya existen.");
      return;
    }
    setBusy(true);
    try {
      for (const number of missing) await createTable(number);
      await refresh();
      toast.success(`${missing.length} mesas creadas`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudieron crear las mesas.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`/api/menu/categories?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: categoryName, sortOrder: categories.length + 1 }),
      });
      await readJson(response);
      setCategoryName("");
      await refresh();
      toast.success("Categoría creada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo crear la categoría.");
    } finally {
      setBusy(false);
    }
  }

  async function addItem(event: FormEvent) {
    event.preventDefault();
    if (!itemCategory) {
      toast.error("Crea una categoría antes de agregar platos.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/menu/items?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: itemName,
          description: itemDescription || undefined,
          price: Number(itemPrice),
          categoryId: itemCategory,
        }),
      });
      await readJson(response);
      setItemName("");
      setItemDescription("");
      setItemPrice("");
      await refresh();
      toast.success("Plato agregado al menú");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo agregar el plato.");
    } finally {
      setBusy(false);
    }
  }

  async function updateItem(item: Item, patch: { price?: number; available?: boolean }) {
    try {
      const response = await fetch(`/api/menu/items/${item.id}?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await readJson(response);
      await refresh();
      toast.success("Menú actualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo actualizar el plato.");
    }
  }

  async function disableItem(item: Item) {
    if (!window.confirm(`¿Quitar "${item.name}" de las opciones disponibles?`)) return;
    try {
      await readJson(await fetch(`/api/menu/items/${item.id}?tenant=${encodeURIComponent(tenantSlug)}`, { method: "DELETE" }));
      await refresh();
      toast.success("Plato desactivado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo desactivar.");
    }
  }

  return (
    <main className="min-h-screen">
      <header className="no-print border-b border-black/5 bg-white px-4 py-4">
        <div className="mx-auto flex max-w-6xl items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-ink text-white"><Utensils size={18} /></div><div><h1 className="font-bold">Mesa Fácil by Bravium</h1><p className="text-xs text-ink/55">Administración</p></div><Badge className="ml-auto">Panel del restaurante</Badge></div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="no-print mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[.16em] text-olive">Operación diaria</p><h2 className="mt-1 text-3xl font-semibold">Mesas y menú</h2></div><Button variant="outline" onClick={() => window.print()}><Printer size={17} />Imprimir tarjetas QR</Button></div>

        <section className="no-print mb-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-xl font-semibold">Mesas y códigos QR</h3><p className="mt-1 text-sm text-ink/55">Cada código abre directamente el menú de su mesa.</p></div><Button variant="outline" disabled={busy} onClick={createTwentyTables}><Plus size={16} />Crear mesas 1–20</Button></div>
          <form onSubmit={addOneTable} className="mb-5 flex max-w-sm gap-2"><Input type="number" min="1" required placeholder="Número de mesa" value={tableNumber} onChange={(event) => setTableNumber(event.target.value)} /><Button type="submit" disabled={busy}><Plus size={16} />Crear</Button></form>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tables.map((table) => <Card key={table.id} className="p-4">
              <div className="flex items-center justify-between"><div><p className="font-semibold">{table.label}</p><p className="text-xs text-ink/50">Código de acceso al menú</p></div><QrCode size={18} className="text-olive" /></div>
              <div className="my-4 flex justify-center rounded-xl bg-white p-3"><img src={`/api/qr/${table.number}?tenant=${encodeURIComponent(tenantSlug)}`} alt={`Código QR de la ${table.label}`} width={150} height={150} /></div>
              <a href={`/api/qr/${table.number}?tenant=${encodeURIComponent(tenantSlug)}`} download={`mesa-facil-${table.number}.png`} className="flex min-h-10 items-center justify-center gap-2 rounded-xl border border-black/15 bg-white text-sm font-semibold hover:bg-black/5"><Download size={15} />Descargar PNG</a>
            </Card>)}
            {!tables.length && <p className="col-span-full rounded-2xl border border-dashed border-black/15 p-8 text-center text-sm text-ink/55">Todavía no hay mesas. Crea una o genera las mesas del 1 al 20.</p>}
          </div>
        </section>

        <section className="no-print grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <h3 className="text-xl font-semibold">Agregar al menú</h3>
            <Card className="mt-4 p-5">
              <h4 className="font-semibold">Nueva categoría</h4>
              <form onSubmit={addCategory} className="mt-3 flex gap-2"><Input required maxLength={80} placeholder="Ej. Especiales" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /><Button type="submit" size="icon" aria-label="Agregar categoría" disabled={busy}><Plus size={18} /></Button></form>
              <div className="my-5 border-t border-black/10" />
              <h4 className="font-semibold">Nuevo plato o bebida</h4>
              <form onSubmit={addItem} className="mt-3 space-y-3">
                <Input required maxLength={120} placeholder="Nombre del plato" value={itemName} onChange={(event) => setItemName(event.target.value)} />
                <Textarea maxLength={1000} rows={2} placeholder="Descripción opcional" value={itemDescription} onChange={(event) => setItemDescription(event.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input required type="number" min="0" step="0.01" placeholder="Precio" value={itemPrice} onChange={(event) => setItemPrice(event.target.value)} />
                  <select className="min-h-11 rounded-xl border border-black/15 bg-white px-3 text-sm" required value={itemCategory} onChange={(event) => setItemCategory(event.target.value)}><option value="" disabled>Elegir categoría</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select>
                </div>
                <Button type="submit" disabled={busy} className="w-full"><Plus size={16} />Agregar plato</Button>
              </form>
            </Card>
          </div>

          <div>
            <div className="flex items-end justify-between"><div><h3 className="text-xl font-semibold">Disponibilidad del menú</h3><p className="mt-1 text-sm text-ink/55">Ajusta el precio, pausa o retira un producto.</p></div><Badge>{categories.reduce((total, category) => total + category.items.filter((item) => item.available).length, 0)} disponibles</Badge></div>
            <div className="mt-4 space-y-5">
              {categories.map((category) => <div key={category.id}><h4 className="mb-2 text-sm font-bold uppercase tracking-wider text-olive">{category.name}</h4>
                <div className="space-y-2">
                  {category.items.map((item) => <MenuItemRow key={item.id} item={item} onSave={(price) => updateItem(item, { price })} onToggle={() => updateItem(item, { available: !item.available })} onDelete={() => void disableItem(item)} />)}
                  {!category.items.length && <p className="text-sm text-ink/40">Sin productos todavía.</p>}
                </div>
              </div>)}
              {!categories.length && <Card className="p-5 text-sm text-ink/55">Crea una categoría para comenzar.</Card>}
            </div>
          </div>
        </section>

        {role === "ADMIN" && (
          <section className="no-print mt-10">
            <div className="mb-4 flex items-center gap-2"><Users size={20} className="text-olive" /><div><h3 className="text-xl font-semibold">Usuarios del restaurante</h3><p className="text-sm text-ink/55">Asigna permisos de administración, cocina o mozo.</p></div></div>
            <Card className="p-5">
              <form onSubmit={addUser} className="grid gap-3 sm:grid-cols-[1fr_1fr_160px_auto]">
                <Input type="email" required maxLength={254} placeholder="Correo" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} />
                <Input type="password" required minLength={8} maxLength={200} placeholder="Contraseña temporal" value={userPassword} onChange={(event) => setUserPassword(event.target.value)} />
                <select className="min-h-11 rounded-xl border border-black/15 bg-white px-3 text-sm" value={userRole} onChange={(event) => setUserRole(event.target.value as TenantUser["role"])}>
                  <option value="ADMIN">Administrador</option><option value="MANAGER">Encargado</option><option value="KITCHEN">Cocina</option><option value="WAITER">Mozo</option>
                </select>
                <Button type="submit" disabled={busy}><Plus size={16} />Crear</Button>
              </form>
              <div className="mt-5 space-y-2">
                {users.map((user) => (
                  <div key={user.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-black/10 p-3">
                    <div className="min-w-52 flex-1"><p className="font-semibold">{user.email}</p><p className="text-xs text-ink/50">{user.active ? "Cuenta activa" : "Cuenta desactivada"}</p></div>
                    <select aria-label={`Rol de ${user.email}`} className="min-h-10 rounded-xl border border-black/15 bg-white px-3 text-sm" value={user.role} onChange={(event) => void updateUser(user, { role: event.target.value as TenantUser["role"] })}>
                      <option value="ADMIN">Administrador</option><option value="MANAGER">Encargado</option><option value="KITCHEN">Cocina</option><option value="WAITER">Mozo</option>
                    </select>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={user.active} onChange={(event) => void updateUser(user, { active: event.target.checked })} className="size-4 accent-olive" />Activo</label>
                  </div>
                ))}
                {!users.length && <p className="text-sm text-ink/50">No hay usuarios registrados.</p>}
              </div>
            </Card>
          </section>
        )}

        <section className="qr-print-grid hidden print:grid">
          {tables.map((table) => <article key={table.id} className="qr-print-card flex flex-col items-center justify-center border border-black p-5 text-center">
            <p className="text-xl font-bold">Mesa Fácil by Bravium</p><p className="mt-1 text-lg">{table.label}</p>
            <img className="mt-3" src={`/api/qr/${table.number}?tenant=${encodeURIComponent(tenantSlug)}`} alt={`QR ${table.label}`} width={210} height={210} />
            <p className="mt-2 text-sm">Escanea para ver el menú y pedir</p>
          </article>)}
        </section>
      </div>
    </main>
  );
}

function MenuItemRow({ item, onSave, onToggle, onDelete }: { item: Item; onSave: (price: number) => void; onToggle: () => void; onDelete: () => void }) {
  const [price, setPrice] = useState(String(Number(item.price)));
  useEffect(() => setPrice(String(Number(item.price))), [item.price]);
  return (
    <Card className="flex flex-wrap items-center gap-3 p-3">
      <div className="min-w-[140px] flex-1"><p className={`font-semibold ${item.available ? "" : "text-ink/40 line-through"}`}>{item.name}</p>{item.description && <p className="mt-0.5 line-clamp-1 text-xs text-ink/50">{item.description}</p>}</div>
      <Input aria-label={`Precio de ${item.name}`} type="number" min="0" step="0.01" className="w-28" value={price} onChange={(event) => setPrice(event.target.value)} />
      <Button size="sm" variant="outline" onClick={() => onSave(Number(price))}>Guardar</Button>
      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium"><input type="checkbox" checked={item.available} onChange={onToggle} className="size-4 accent-olive" />Disponible</label>
      <Button size="icon" variant="ghost" aria-label={`Desactivar ${item.name}`} onClick={onDelete}><X size={16} /></Button>
    </Card>
  );
}
