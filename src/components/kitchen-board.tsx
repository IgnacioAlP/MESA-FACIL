"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Check, ChefHat, CircleCheck, Clock3, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card } from "@/components/ui";
import { money } from "@/lib/utils";

type Order = {
  id: string;
  customerName: string | null;
  status: "PENDING" | "PREPARING" | "READY";
  createdAt: string;
  table: { number: number };
  items: { id: string; quantity: number; notes: string | null; menuItem: { name: string } }[];
};
type BillItem = { id: string; name: string; quantity: number; unitPrice: number; notes: string | null };
type BillOrder = { id: string; customerName: string | null; status: string; createdAt: string; total: number; items: BillItem[] };
type TableBill = { orderCount: number; total: number; orders: BillOrder[] };
type Alert = {
  id: string;
  type: "CALL_WAITER" | "REQUEST_BILL";
  createdAt: string;
  table: { number: number };
  bill?: TableBill;
};

function playChime() {
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return;
  const context = new AudioContextConstructor();
  const now = context.currentTime;
  [660, 880].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.0001, now + index * 0.13);
    gain.gain.exponentialRampToValueAtTime(0.18, now + index * 0.13 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.13 + 0.35);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now + index * 0.13);
    oscillator.stop(now + index * 0.13 + 0.36);
  });
  window.setTimeout(() => void context.close(), 900);
}

function elapsedMinutes(createdAt: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
}

function timeLabel(createdAt: string) {
  return new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit" }).format(new Date(createdAt));
}

export function KitchenBoard({ tenantSlug, role }: { tenantSlug: string; role: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [now, setNow] = useState(Date.now());
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const previousIds = useRef<Set<string> | null>(null);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const [ordersResponse, alertsResponse] = await Promise.all([
        fetch(`/api/orders?tenant=${encodeURIComponent(tenantSlug)}`, { cache: "no-store" }),
        fetch(`/api/alerts?tenant=${encodeURIComponent(tenantSlug)}`, { cache: "no-store" }),
      ]);
      if (!ordersResponse.ok || !alertsResponse.ok) throw new Error("No se pudieron actualizar las comandas.");
      const [nextOrders, nextAlerts] = await Promise.all([ordersResponse.json(), alertsResponse.json()]) as [Order[], Alert[]];
      const ids = new Set([...nextOrders.map((order) => `order:${order.id}`), ...nextAlerts.map((alert) => `alert:${alert.id}`)]);
      if (previousIds.current && [...ids].some((id) => !previousIds.current!.has(id)) && soundEnabled) playChime();
      previousIds.current = ids;
      setOrders(nextOrders);
      setAlerts(nextAlerts);
      setLoading(false);
    } catch (error) {
      if (loading) toast.error(error instanceof Error ? error.message : "Error de conexión con cocina.");
    } finally {
      busy.current = false;
    }
  }, [loading, soundEnabled, tenantSlug]);

  useEffect(() => {
    void refresh();
    const poll = window.setInterval(() => void refresh(), 3000);
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => { window.clearInterval(poll); window.clearInterval(clock); };
  }, [refresh]);

  async function changeOrderStatus(order: Order, status: "PREPARING" | "READY" | "DELIVERED") {
    try {
      const response = await fetch(`/api/orders/${order.id}/status?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo actualizar la comanda.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al actualizar.");
    }
  }

  async function resolveAlert(alert: Alert) {
    try {
      const response = await fetch(`/api/alerts/${alert.id}/resolve?tenant=${encodeURIComponent(tenantSlug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo cerrar la alerta.");
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al cerrar la alerta.");
    }
  }

  const columns = [
    { status: "PENDING", title: "Nuevos", hint: "Por empezar", tone: "text-blue-200" },
    { status: "PREPARING", title: "En preparación", hint: "En marcha", tone: "text-amber-200" },
    { status: "READY", title: "Listos", hint: "Para entregar", tone: "text-emerald-200" },
  ] as const;

  return (
    <main className="min-h-screen bg-[#1d211e] text-white">
      <header className="border-b border-white/10 bg-[#242925] px-4 py-4">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-[#d6dfc3] text-[#263021]"><ChefHat /></div><div><h1 className="text-xl font-bold">Mesa Fácil · Cocina</h1><p className="text-xs text-white/50">by Bravium · Comandas y servicio en tiempo real</p></div></div>
          <div className="flex items-center gap-3"><span className="hidden text-xs text-white/45 sm:block">Actualiza cada 3 segundos</span><Button variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10" onClick={() => setSoundEnabled((enabled) => !enabled)}>{soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}{soundEnabled ? "Sonido activo" : "Activar sonido"}</Button></div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-4 py-6">
        <section>
          <div className="mb-4 flex items-center gap-2"><Bell className="text-amber-300" size={19} /><h2 className="font-bold uppercase tracking-wider">Atención de mesas</h2><Badge className="bg-white/10 text-white">{alerts.length}</Badge></div>
          {alerts.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {alerts.map((alert) => <Card key={alert.id} className={`border-0 p-4 text-ink ${alert.type === "REQUEST_BILL" ? "bg-[#f4d0bd]" : "bg-[#f1dfa0]"}`}>
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black/10"><Bell size={18} /></div>
                <div className="min-w-0 flex-1"><p className="font-bold">Mesa {alert.table.number}</p><p className="text-sm">{alert.type === "CALL_WAITER" ? "Llamó al mozo" : "Solicitó la cuenta"}</p><p className="mt-1 text-xs opacity-60">{timeLabel(alert.createdAt)}</p></div>
                <Button size="sm" variant="outline" className="border-black/15 bg-white/60" onClick={() => void resolveAlert(alert)}><Check size={15} />Atendido</Button>
              </div>
              {alert.type === "REQUEST_BILL" && alert.bill && (
                <div className="mt-4 border-t border-black/10 pt-3">
                  <div className="mb-2 flex items-end justify-between gap-3">
                    <div><p className="text-xs font-bold uppercase tracking-wider opacity-60">Total a cancelar</p><p className="text-2xl font-black">{money(alert.bill.total)}</p></div>
                    <Badge className="bg-white/60 text-ink">{alert.bill.orderCount} pedido{alert.bill.orderCount === 1 ? "" : "s"}</Badge>
                  </div>
                  <div className="space-y-2">
                    {alert.bill.orders.map((order) => (
                      <div key={order.id} className="rounded-xl bg-white/55 p-2.5">
                        <p className="mb-1 text-xs font-semibold opacity-60">Pedido {order.id.slice(0, 8).toUpperCase()} · {money(order.total)}</p>
                        {order.items.map((item) => (
                          <div key={item.id} className="flex justify-between gap-2 text-sm">
                            <span><strong>{item.quantity}×</strong> {item.name}</span>
                            <span className="font-semibold">{money(item.unitPrice * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>)}
          </div> : <p className="rounded-xl border border-dashed border-white/15 px-4 py-5 text-sm text-white/45">No hay solicitudes pendientes.</p>}
        </section>

        <section className="mt-9">
          <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2"><UtensilsIcon /><h2 className="font-bold uppercase tracking-wider">Comandas</h2></div><p className="text-sm text-white/45">{orders.length} activas</p></div>
          <div className="grid gap-4 lg:grid-cols-3">
            {columns.map((column) => {
              const sectionOrders = orders.filter((order) => order.status === column.status);
              return <section key={column.status} className="min-h-72 rounded-2xl bg-[#252a26] p-3">
                <div className="mb-3 flex items-center justify-between border-b border-white/10 px-2 pb-3"><div><h3 className={`font-semibold ${column.tone}`}>{column.title}</h3><p className="text-xs text-white/40">{column.hint}</p></div><span className="rounded-full bg-white/10 px-2.5 py-1 text-xs">{sectionOrders.length}</span></div>
                <div className="space-y-3">
                  {sectionOrders.map((order) => {
                    const minutes = elapsedMinutes(order.createdAt, now);
                    return <Card key={order.id} className="border-white/5 bg-[#f7f5ef] p-4 text-ink">
                      <div className="flex items-start justify-between gap-2">
                        <div><p className="text-xs font-bold uppercase tracking-wider text-ink/45">Mesa</p><p className="text-3xl font-black leading-none">{order.table.number}</p>{order.customerName && <p className="mt-1 text-xs text-ink/55">{order.customerName}</p>}</div>
                        <Badge tone={minutes >= 10 ? "red" : minutes >= 6 ? "amber" : "green"}><Clock3 size={13} className="mr-1" />{minutes} min</Badge>
                      </div>
                      <p className="mt-3 text-xs text-ink/45">Ingresó {timeLabel(order.createdAt)}</p>
                      <div className="my-3 border-t border-black/10 pt-3">
                        {order.items.map((item) => <div key={item.id} className="mb-3 last:mb-0"><p className="font-semibold"><span className="mr-2 inline-flex size-6 items-center justify-center rounded-md bg-black/5 text-sm">{item.quantity}</span>{item.menuItem.name}</p>{item.notes && <p className="ml-8 mt-1 rounded-lg bg-[#f4dba4] px-2.5 py-1.5 text-sm font-semibold">Nota: {item.notes}</p>}</div>)}
                      </div>
                      {role !== "WAITER" && order.status === "PENDING" && <Button className="w-full" onClick={() => void changeOrderStatus(order, "PREPARING")}>Empezar<ChevronRightIcon /></Button>}
                      {role !== "WAITER" && order.status === "PREPARING" && <Button className="w-full bg-emerald-700 hover:bg-emerald-800" onClick={() => void changeOrderStatus(order, "READY")}><CircleCheck size={17} />Marcar como listo</Button>}
                      {role !== "WAITER" && order.status === "READY" && <Button className="w-full bg-emerald-700 hover:bg-emerald-800" onClick={() => void changeOrderStatus(order, "DELIVERED")}><Check size={17} />Entregado</Button>}
                    </Card>;
                  })}
                  {!sectionOrders.length && <p className="py-12 text-center text-sm text-white/30">{loading ? "Cargando…" : "Sin comandas"}</p>}
                </div>
              </section>;
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

function UtensilsIcon() {
  return <span className="text-[#d6dfc3]"><ChefHat size={19} /></span>;
}

function ChevronRightIcon() {
  return <span aria-hidden="true">→</span>;
}
