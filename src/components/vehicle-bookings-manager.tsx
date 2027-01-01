import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CarFront, CheckCircle2, Clock3, LoaderCircle, MessageCircle, Phone, RefreshCw, Send, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fetchRentalRequests, updateRentalRequest, type RentalRequest } from "@/lib/rentals";

type Filter = "all" | "pending" | "approved" | "declined" | "completed";

function dateTime(value: string) {
  if (!value) return "—";
  const parsed = new Date(value.replace(" ", "T"));
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function vehicleName(request: RentalRequest) {
  return request.vehicle
    ? [request.vehicle.brand, request.vehicle.model, request.vehicle.variant].filter(Boolean).join(" ")
    : `Vehicle #${request.vehicle_id}`;
}

export function VehicleBookingsManager({ email, identityToken, onRequestUpdated, onRequestsLoaded }: { email: string; identityToken?: string; onRequestUpdated?: (request: RentalRequest) => void; onRequestsLoaded?: (requests: RentalRequest[]) => void }) {
  const [items, setItems] = useState<RentalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState(0);
  const [comments, setComments] = useState<Record<number, string>>({});
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const identity = { email, identityToken };

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await fetchRentalRequests({ data: identity });
      const rows = result.items ?? [];
      setItems(rows);
      onRequestsLoaded?.(rows);
      setComments(Object.fromEntries(rows.map((item) => [item.id, item.owner_comment ?? ""])));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load vehicle booking requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [email, identityToken]);

  async function update(item: RentalRequest, patch: { status?: RentalRequest["status"]; ownerComment?: string }) {
    setBusyId(item.id);
    try {
      const updated = await updateRentalRequest({ data: { ...identity, requestId: item.id, ...patch } });
      setItems((current) => current.map((row) => row.id === item.id ? updated : row));
      setComments((current) => ({ ...current, [item.id]: updated.owner_comment ?? "" }));
      onRequestUpdated?.(updated);
      toast.success(patch.ownerComment !== undefined ? "Message sent to the customer." : patch.status === "approved" ? "Vehicle request approved." : patch.status === "declined" ? "Vehicle request declined." : "Vehicle request updated.");
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not update this vehicle request.");
    } finally {
      setBusyId(0);
    }
  }

  const counts = useMemo(() => ({
    all: items.length,
    pending: items.filter((item) => item.status === "pending").length,
    approved: items.filter((item) => item.status === "approved").length,
    declined: items.filter((item) => item.status === "declined").length,
    completed: items.filter((item) => item.status === "completed").length,
  }), [items]);
  const visible = items.filter((item) => filter === "all" || item.status === filter);

  return (
    <section className="mt-5 rounded-3xl bg-card p-4 ring-1 ring-border/70 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><CarFront className="size-6"/></div>
          <div><h2 className="font-display text-2xl font-semibold">Vehicle Bookings</h2><p className="text-sm text-muted-foreground">Rental requests and customer enquiries for your vehicles.</p></div>
        </div>
        <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => void load()}><RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`}/>Refresh</Button>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {([
          ["all", "All requests"],
          ["pending", "New"],
          ["approved", "Approved"],
          ["declined", "Declined"],
          ["completed", "Completed"],
        ] as const).map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className={`rounded-xl border px-3 py-3 text-left transition ${filter === value ? "border-primary bg-primary/10 ring-1 ring-primary/20" : "border-border/70 bg-background hover:bg-muted"}`}>
            <span className="block text-xs text-muted-foreground">{label}</span>
            <span className="mt-1 block text-2xl font-bold tabular-nums">{counts[value]}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-xs leading-5 text-muted-foreground">
        These are customer rental enquiries. Approving a request does not yet create a confirmed booking, reserve the vehicle or collect payment.
      </div>
      {loading ? (
        <div className="mt-5 space-y-3">{[0,1,2].map((n) => <div key={n} className="xp-skeleton h-36 rounded-2xl"/>)}</div>
      ) : error ? (
        <div className="mt-5 rounded-xl border border-destructive/30 p-4 text-sm text-destructive"><p>{error}</p><Button className="mt-3" size="sm" variant="outline" onClick={() => void load()}>Retry</Button></div>
      ) : visible.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border p-8 text-center">
          <CarFront className="mx-auto size-9 text-muted-foreground"/>
          <h3 className="mt-3 font-semibold">No vehicle booking requests {filter === "pending" ? "waiting for your response" : "yet"}</h3>
          <p className="mt-1 text-sm text-muted-foreground">New rental enquiries submitted by customers will appear here.</p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {visible.map((item) => {
            const name = vehicleName(item);
            const phone = item.customer_phone.replace(/[^0-9+]/g, "");
            const digits = item.customer_phone.replace(/\D/g, "");
            const whatsapp = digits.length === 10 ? "91" + digits : digits;
            const message = encodeURIComponent(`Hello ${item.customer_name}, regarding your Xplore Pondy vehicle request ${item.request_code} for ${name}.`);
            const busy = busyId === item.id;
            return (
              <article key={item.id} className="rounded-2xl border border-border/70 bg-background p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">{item.request_code}</span>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${item.status === "pending" ? "bg-amber-500/10 text-amber-600" : item.status === "approved" ? "bg-emerald-500/10 text-emerald-600" : item.status === "declined" ? "bg-rose-500/10 text-rose-600" : "bg-muted text-muted-foreground"}`}>{item.status}</span>
                    </div>
                    <h3 className="mt-2 text-base font-semibold">{name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Received {dateTime(item.created_at)}</p>
                  </div>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setExpandedId((current) => current === item.id ? null : item.id)}>{expandedId === item.id ? "Hide details" : "View details"}</Button>
                </div>
                <div className="mt-3 grid gap-2 rounded-xl bg-muted/35 p-3 text-sm sm:grid-cols-2">
                  <div className="flex items-center gap-2"><UserRound className="size-4 text-muted-foreground"/><strong>{item.customer_name}</strong></div>
                  <div className="flex items-center gap-2"><Phone className="size-4 text-muted-foreground"/><a className="text-primary hover:underline" href={`tel:${phone}`}>{item.customer_phone}</a></div>
                  <div className="flex items-center gap-2"><CalendarDays className="size-4 text-muted-foreground"/><span>Pickup: {dateTime(item.pickup_datetime)}</span></div>
                  <div className="flex items-center gap-2"><Clock3 className="size-4 text-muted-foreground"/><span>Return: {dateTime(item.return_datetime)}</span></div>
                </div>
                {expandedId === item.id && <div className="mt-3 space-y-3 rounded-xl border border-border/70 p-3">
                  <p className="text-sm"><span className="text-muted-foreground">Email:</span> <a className="text-primary hover:underline" href={`mailto:${item.customer_email}`}>{item.customer_email}</a></p>
                  <div><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer message</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{item.customer_message || "No additional message."}</p></div>
                  <label className="block text-sm font-medium">Message to customer
                    <textarea value={comments[item.id] ?? ""} onChange={(event) => setComments((current) => ({ ...current, [item.id]: event.target.value }))} maxLength={4000} rows={3} placeholder="Write a response or update for the customer…" className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"/>
                  </label>
                  <div className="flex justify-end"><Button type="button" size="sm" variant="outline" disabled={busy || (comments[item.id] ?? "") === (item.owner_comment ?? "")} onClick={() => void update(item, { ownerComment: comments[item.id] ?? "" })}><Send className="mr-2 size-4"/>Send message</Button></div>
                </div>}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                  <Button asChild size="sm" variant="outline"><a href={`tel:${phone}`}><Phone className="mr-1.5 size-4"/>Call</a></Button>
                  <Button asChild size="sm" variant="outline" disabled={!whatsapp}><a href={`https://wa.me/${whatsapp}?text=${message}`} target="_blank" rel="noreferrer"><MessageCircle className="mr-1.5 size-4"/>Chat</a></Button>
                  {item.status === "pending" && <><Button type="button" size="sm" disabled={busy} onClick={() => void update(item, { status: "approved" })}>{busy ? <LoaderCircle className="mr-1.5 size-4 animate-spin"/> : <CheckCircle2 className="mr-1.5 size-4"/>}Approve</Button><Button type="button" size="sm" variant="outline" className="text-destructive" disabled={busy} onClick={() => void update(item, { status: "declined" })}>Decline</Button></>}
                  {item.status === "approved" && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void update(item, { status: "completed" })}>Mark completed</Button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
