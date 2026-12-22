import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ExternalLink, LoaderCircle, MapPin, PlusCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { adminAssignEventAccess } from "@/lib/events-api";
import { useAppLoggedIn } from "@/lib/app-session";
import { useSession } from "@/store/session";
import { fetchMyEvents, type EventAccountItem } from "@/lib/events-api";

export const Route = createFileRoute("/my-events/")({ component: MyEventsPage });

function MyEventsPage() {
  const { loggedIn, wpUser, grokUser } = useAppLoggedIn();
  const identityToken = useSession((state) => state.wpIdentityToken);
  const sessionUser = useSession((state) => state.user);
  const sessionEmail = useSession((state) => state.user?.email ?? "");
  const isAdministrator = sessionUser?.roles?.includes("administrator") === true || sessionEmail.trim().toLowerCase() === "paranjothi2004@gmail.com";
  const email = (grokUser?.primaryEmail || wpUser?.email || sessionEmail).trim().toLowerCase();
  const [items, setItems] = useState<EventAccountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [assignmentEmails, setAssignmentEmails] = useState<Record<number, string>>({});
  const [assignmentAccess, setAssignmentAccess] = useState<Record<number, "owner" | "moderator">>({});
  const [assigningId, setAssigningId] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    if (!loggedIn || !email) { setLoading(false); return; }
    fetchMyEvents({ data: { email, identityToken: identityToken ?? undefined } })
      .then((result) => { if (active) setItems(result.items ?? []); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Could not load your events."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loggedIn, email, identityToken]);
  async function assignAccess(eventId: number) {
    const userEmail = (assignmentEmails[eventId] ?? "").trim().toLowerCase();
    const access = assignmentAccess[eventId] ?? "owner";
    if (!userEmail) { setError("Enter the organiser's WordPress account email."); return; }
    setAssigningId(eventId); setError("");
    try {
      await adminAssignEventAccess({ data: { id: eventId, email, identityToken: identityToken ?? undefined, userEmail, access } });
      const result = await fetchMyEvents({ data: { email, identityToken: identityToken ?? undefined } });
      setItems(result.items ?? []);
      setAssignmentEmails((current) => ({ ...current, [eventId]: "" }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not assign event access.");
    } finally { setAssigningId(null); }
  }
  const statusLabel = (status?: string, reviewStatus?: string) => reviewStatus === "pending_update" && status === "publish" ? "Published · update pending approval" : ({ publish: "Published", pending: "Pending review", draft: "Draft", future: "Scheduled", private: "Private" } as Record<string, string>)[status ?? ""] ?? status ?? "Unknown";
  return <div className="mx-auto max-w-4xl py-5 sm:py-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Event dashboard</p><h1 className="mt-1 font-display text-3xl font-semibold">My Events</h1><p className="mt-2 text-sm text-muted-foreground">Manage events you have submitted and keep track of registrations.</p></div>
      <Button asChild variant="outline"><Link to="/submit-event"><PlusCircle className="mr-2 size-4"/>Submit an event</Link></Button>
    </div>
    {!loggedIn ? <div className="mt-6 rounded-2xl border p-8 text-center"><CalendarDays className="mx-auto size-8 text-primary"/><h2 className="mt-3 font-semibold">Sign in to view your events</h2><Button className="mt-4" asChild><Link to="/login">Sign in</Link></Button></div>
    : loading ? <div className="mt-8 flex justify-center p-8 text-muted-foreground"><LoaderCircle className="mr-2 size-5 animate-spin"/>Loading your events…</div>
    : error ? <div className="mt-6 rounded-xl border border-destructive/40 p-5 text-sm">{error}</div>
    : items.length === 0 ? <div className="mt-6 rounded-2xl border border-dashed p-8 text-center"><CalendarDays className="mx-auto size-8 text-muted-foreground"/><h2 className="mt-3 font-semibold">No events yet</h2><p className="mt-1 text-sm text-muted-foreground">Events you submit will appear here with their review status.</p><Button className="mt-4" asChild><Link to="/submit-event">Submit your first event</Link></Button></div>
    : <div className="mt-6 space-y-3">{items.map((item) => <article key={item.id} className="rounded-2xl border border-border bg-card p-4 transition hover:border-primary/40 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="font-semibold">{item.title}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarDays className="size-4"/>{item.start_datetime || "Date to be announced"}</p>{item.venue_name && <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="size-4"/>{item.venue_name}</p>}</div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{statusLabel(item.status, item.review_status)}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><span className="text-sm text-muted-foreground">{item.booking_count ?? 0} registered attendee(s)</span><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" asChild><Link to="/my-events/$eventId/edit" params={{eventId:String(item.id)}}>Edit event</Link></Button>{item.slug && <Button variant="outline" size="sm" asChild><a href={item.url || `https://xplorepondy.com`} target="_blank" rel="noreferrer">View event <ExternalLink className="ml-2 size-3.5"/></a></Button>}</div></div>
      {isAdministrator && <div className="mt-4 rounded-xl border border-border/70 bg-muted/20 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Administrator · Event access</span><span className="text-xs text-muted-foreground">Current owner: {item.owner_email || "Not available"}</span></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input type="email" value={assignmentEmails[item.id] ?? item.organizer_email ?? ""} onChange={(event) => setAssignmentEmails((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Organiser WordPress email" className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
          <select value={assignmentAccess[item.id] ?? "owner"} onChange={(event) => setAssignmentAccess((current) => ({ ...current, [item.id]: event.target.value as "owner" | "moderator" }))} className="h-9 rounded-lg border border-border bg-background px-3 text-sm"><option value="owner">Full owner access</option><option value="moderator">Moderator access</option></select>
          <Button size="sm" type="button" disabled={assigningId === item.id} onClick={() => void assignAccess(item.id)}>{assigningId === item.id ? "Assigning…" : "Assign access"}</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Full owner access transfers the event to that WordPress account. Moderator access allows event-detail edits submitted for approval.</p>
      </div>}
    </article>)}</div>}
  </div>;
}
