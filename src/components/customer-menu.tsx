"use client";

import { useMemo, useState } from "react";
import { Bell, Check, ChevronRight, Minus, Plus, ShoppingBag, Utensils, X } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/ui";
import { money } from "@/lib/utils";

type MenuItem = { id: string; name: string; description: string | null; price: number; imageUrl: string | null };
type Category = { id: string; name: string; items: MenuItem[] };
type CartLine = MenuItem & { quantity: number; notes: string };

export function CustomerMenu({ tenantSlug, tableNumber, categories }: { tenantSlug: string; tableNumber: number; categories: Category[] }) {
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id ?? "");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const total = useMemo(() => cart.reduce((sum, line) => sum + line.price * line.quantity, 0), [cart]);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);

  function openItem(item: MenuItem) {
    setEditing(item);
    setQuantity(1);
    setNotes("");
  }

  function addToCart() {
    if (!editing) return;
    setCart((current) => [...current, { ...editing, quantity, notes: notes.trim() }]);
    setEditing(null);
    toast.success(`${editing.name} agregado`);
  }

  function updateLine(index: number, delta: number) {
    setCart((current) => current.flatMap((line, lineIndex) => {
      if (lineIndex !== index) return [line];
      const next = line.quantity + delta;
      return next > 0 ? [{ ...line, quantity: next }] : [];
    }));
  }

  async function submitOrder() {
    setSending(true);
    try {
      const response = await fetch(`/api/orders?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber,
          customerName: customerName.trim() || undefined,
          items: cart.map(({ id, quantity: qty, notes: lineNotes }) => ({
            menuItemId: id,
            quantity: qty,
            notes: lineNotes || undefined,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo enviar el pedido.");
      setConfirmation(data.id.slice(0, 8).toUpperCase());
      setCart([]);
      setCartOpen(false);
      toast.success("Pedido enviado a cocina");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al enviar el pedido.");
    } finally {
      setSending(false);
    }
  }

  async function createAlert(type: "CALL_WAITER" | "REQUEST_BILL") {
    try {
      const response = await fetch(`/api/alerts?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableNumber, type }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo enviar la solicitud.");
      toast.success(type === "CALL_WAITER" ? "Ya avisamos al equipo. Enseguida te ayudan." : "Solicitamos la cuenta. ¡Gracias!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo enviar la solicitud.");
    }
  }

  return (
    <main className="min-h-screen pb-32">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-cream/95 px-4 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-ink text-white"><Utensils size={19} /></div>
            <div><p className="font-bold">Mesa Fácil by Bravium</p><p className="text-xs text-ink/55">Cocina de temporada</p></div>
          </div>
          <Badge tone="green">Mesa {tableNumber}</Badge>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-4 pt-8">
        <p className="text-sm font-bold uppercase tracking-[.17em] text-olive">Bienvenido a Mesa Fácil</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">¿Qué se te antoja?</h1>
        <p className="mt-2 text-sm text-ink/60">Elige tus favoritos y los preparamos enseguida.</p>
        {confirmation && (
          <Card className="mt-6 flex items-start gap-3 border-emerald-200 bg-emerald-50 p-4">
            <Check className="mt-0.5 text-emerald-700" size={20} />
            <div><p className="font-semibold">¡Tu pedido ya está en cocina!</p><p className="mt-1 text-sm text-ink/60">Referencia #{confirmation}</p></div>
            <button onClick={() => setConfirmation(null)} className="ml-auto p-1"><X size={17} /></button>
          </Card>
        )}
      </section>

      <Tabs value={activeCategory} onValueChange={setActiveCategory}>
        <nav className="sticky top-[73px] z-10 mt-7 overflow-x-auto border-y border-black/5 bg-cream px-4 py-3">
          <TabsList className="mx-auto w-max max-w-3xl gap-2">
            {categories.map((category) => <TabsTrigger key={category.id} value={category.id}>{category.name}</TabsTrigger>)}
          </TabsList>
        </nav>

        <section className="mx-auto max-w-3xl px-4 py-6">
          {categories.map((category) => (
            <TabsContent key={category.id} value={category.id}>
              <h2 className="mb-4 text-xl font-semibold">{category.name}</h2>
              <div className="space-y-3">
                {category.items.map((item) => (
                  <Card key={item.id} className="flex gap-4 p-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{item.name}</h3>
                      {item.description && <p className="mt-1 text-sm leading-5 text-ink/60">{item.description}</p>}
                      <p className="mt-3 font-semibold">{money(item.price)}</p>
                    </div>
                    <button onClick={() => openItem(item)} aria-label={`Agregar ${item.name}`}
                      className="my-auto flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e9ede0] text-olive hover:bg-olive hover:text-white">
                      <Plus size={19} />
                    </button>
                  </Card>
                ))}
                {category.items.length === 0 && <p className="rounded-2xl border border-dashed border-black/15 p-6 text-center text-sm text-ink/55">Pronto agregaremos opciones aquí.</p>}
              </div>
            </TabsContent>
          ))}
        </section>
      </Tabs>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-cream/95 p-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-3xl gap-2">
          <Button variant="outline" aria-label="Llamar al mozo" className="flex-1 bg-white px-2 sm:px-4" onClick={() => createAlert("CALL_WAITER")}><Bell size={17} /><span className="hidden sm:inline">Llamar al mozo</span><span className="sm:hidden">Mozo</span></Button>
          <Button variant="outline" aria-label="Pedir la cuenta" className="flex-1 bg-white px-2 sm:px-4" onClick={() => createAlert("REQUEST_BILL")}><ChevronRight size={17} /><span className="hidden sm:inline">Pedir la cuenta</span><span className="sm:hidden">Cuenta</span></Button>
          <Button aria-label={`Abrir carrito${count ? `, ${count} artículos` : ""}`} className="relative flex-1 px-2 sm:px-4" onClick={() => setCartOpen(true)}><ShoppingBag size={17} />Carrito{count > 0 && <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs">{count}</span>}</Button>
        </div>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="bottom-0 top-auto w-full max-w-md translate-y-0 rounded-b-none p-0 sm:bottom-auto sm:top-1/2 sm:w-[calc(100%-2rem)] sm:-translate-y-1/2">
          {editing && <Card className="rounded-b-none p-5 sm:rounded-2xl">
            <div className="flex items-start justify-between"><div><DialogTitle className="text-xl font-semibold">{editing.name}</DialogTitle><DialogDescription className="mt-1 text-sm text-ink/55">{money(editing.price)} por unidad</DialogDescription></div><DialogClose asChild><button aria-label="Cerrar detalles"><X size={20} /></button></DialogClose></div>
            <label className="mt-5 block text-sm font-semibold">Cantidad</label>
            <div className="mt-2 flex items-center gap-4">
              <Button variant="outline" size="icon" aria-label="Reducir cantidad" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={16} /></Button>
              <span className="w-6 text-center font-semibold">{quantity}</span>
              <Button variant="outline" size="icon" aria-label="Aumentar cantidad" onClick={() => setQuantity((value) => Math.min(50, value + 1))}><Plus size={16} /></Button>
            </div>
            <label htmlFor="item-notes" className="mb-2 mt-5 block text-sm font-semibold">Observaciones</label>
            <Textarea id="item-notes" rows={3} maxLength={500} placeholder="Ej. Sin cebolla, bien cocido…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button className="mt-5 w-full" onClick={addToCart}>Agregar · {money(editing.price * quantity)}</Button>
          </Card>}
        </DialogContent>
      </Dialog>

      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="flex max-w-md flex-col bg-cream p-5 shadow-2xl">
            <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-widest text-olive">Tu selección</p><SheetTitle className="mt-1 text-2xl font-semibold">Pedido</SheetTitle></div><SheetClose asChild><Button variant="ghost" size="icon" aria-label="Cerrar carrito"><X /></Button></SheetClose></div>
            <div className="mt-5 flex-1 space-y-3 overflow-y-auto">
              {cart.length === 0 && <p className="rounded-xl bg-white p-5 text-center text-sm text-ink/55">Tu carrito está vacío. Agrega algo rico del menú.</p>}
              {cart.map((line, index) => (
                <Card key={`${line.id}-${index}`} className="p-4">
                  <div className="flex justify-between gap-3"><div><p className="font-semibold">{line.name}</p>{line.notes && <p className="mt-1 text-xs text-ink/55">{line.notes}</p>}<p className="mt-2 text-sm">{money(line.price * line.quantity)}</p></div>
                    <div className="flex items-center gap-2"><button onClick={() => updateLine(index, -1)} className="rounded-full bg-black/5 p-2"><Minus size={14} /></button><span className="text-sm font-semibold">{line.quantity}</span><button onClick={() => updateLine(index, 1)} className="rounded-full bg-black/5 p-2"><Plus size={14} /></button></div></div>
                </Card>
              ))}
            </div>
            <div className="border-t border-black/10 pt-4">
              <label htmlFor="customer-name" className="mb-2 block text-sm font-medium">Tu nombre <span className="font-normal text-ink/45">(opcional)</span></label>
              <Input id="customer-name" maxLength={100} placeholder="¿Cómo te llamamos?" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              <div className="my-4 flex justify-between text-lg font-semibold"><span>Total</span><span>{money(total)}</span></div>
              <Button className="w-full" disabled={!cart.length || sending} onClick={submitOrder}>{sending ? "Enviando…" : "Enviar pedido a cocina"}<ChevronRight size={18} /></Button>
            </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
