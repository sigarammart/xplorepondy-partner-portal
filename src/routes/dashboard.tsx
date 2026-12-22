import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, CalendarDays, Camera, ChartNoAxesCombined, Megaphone, ShieldCheck, CarFront, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ClipboardList, ExternalLink, FilePlus2, LoaderCircle, LogOut, Menu, QrCode, Settings2, Store, Ticket, X, XCircle, Armchair, CalendarCheck, Home, MapPin, PanelsTopLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { checkInOwnerTableReservationTicket, fetchTableReservationOwnerDashboard, fetchWpOwnerExperienceBookingRequests, updateWpOwnerExperienceBookingRequestStatus, updateTableReservationOwnerStatus, type ExperienceBookingRequest, type TableReservationOwnerDashboard } from "@/lib/wp-api";
import { assignAdminListing, fetchAdminListings, fetchAdminStatisticsListings, fetchOwnerListings } from "@/lib/owner-listings";
import { useAppLoggedIn } from "@/lib/app-session";
import { checkInOwnerEventTicket, fetchMyEvents, fetchMyOwnedEventBookings, updateMyOwnedEventBookingStatus, fetchAdminEventBookings, fetchAdminEventSubmissions, fetchEventTypes, moderateEventSubmission, updateAdminEventBooking, updateAdminEventTypes, adminAssignEventAccess, type AdminEventBookingItem, type AdminEventSubmission, type EventAccountItem, type EventOwnerBookingItem, type EventTypeOption } from "@/lib/events-api";
import { checkInOwnerExperienceTicket, fetchMyExperiences, type ExperienceAccountItem } from "@/lib/experiences-account-api";
import { useSession } from "@/store/session";
import { formatDisplayDate, formatDisplayTime, formatDisplayDateTime } from "@/lib/date-time-format";
import { fetchListingClaimNotifications, fetchOwnerListingClaimNotifications, markListingClaimNotificationRead, markOwnerListingClaimNotificationRead, markTableReservationNotificationsRead, fetchTableReservationNotifications, fetchWpDailyListingViewStats, type DailyListingViewStats, type ListingClaimNotification, type ListingClaimOwnerNotification, type TableReservationNotification } from "@/lib/wp-api";
import { fetchEventInbox, markEventInboxRead, type EventInboxItem } from "@/lib/events-api";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeaderAuth } from "@/components/header-auth";
import { OwnerListingsManager } from "@/components/owner-listings-manager";
import { PartnerAdsManager } from "@/components/partner-ads-manager";
import { OwnerStatusManager } from "@/components/owner-status-manager";
import { ListingModeratorsManager } from "@/components/listing-moderators-manager";
import { ListingClaimsManager } from "@/components/listing-claims-manager";
import { RentalVehiclesManager } from "@/components/rental-vehicles-manager";
import { VehicleBookingsManager } from "@/components/vehicle-bookings-manager";
import { fetchRentalRequests, type RentalRequest } from "@/lib/rentals";
import { authEnabled, signOut } from "@/lib/auth/client";

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>): { view?: "bookings" | "listings" | "events" | "experiences" | "notifications" | "admin-listings" | "admin-claims" | "admin-events" | "statistics" | "status" | "ads" | "moderators" | "rentals"; bookingType?: "table" | "events" | "experiences" | "vehicles"; bookingId?: number; listingId?: number } => ({
    view: ["bookings", "listings", "events", "experiences", "notifications", "admin-listings", "admin-claims", "admin-events", "statistics", "status", "ads", "moderators", "rentals"].includes(String(search.view))
      ? search.view as "bookings" | "listings" | "events" | "experiences" | "notifications" | "admin-listings" | "admin-claims" | "admin-events" | "statistics" | "status" | "ads" | "moderators" | "rentals"
      : undefined,
    bookingType: ["table", "events", "experiences", "vehicles"].includes(String(search.bookingType))
      ? search.bookingType as "table" | "events" | "experiences" | "vehicles"
      : undefined,
    bookingId: Number.isInteger(Number(search.bookingId)) && Number(search.bookingId) > 0 ? Number(search.bookingId) : undefined,
    listingId: Number.isInteger(Number(search.listingId)) && Number(search.listingId) > 0 ? Number(search.listingId) : undefined,
  }),
  component: ListingOwnerDashboardPage,
});

function StatisticsSkeleton() {
  return (
    <div className="mt-5 space-y-5" role="status" aria-live="polite" aria-label="Loading statistics">
      <span className="sr-only">Loading content statistics…</span>
      <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 space-y-3">
            <div className="xp-skeleton h-3 w-36 rounded" />
            <div className="xp-skeleton h-6 w-52 max-w-full rounded" />
            <div className="xp-skeleton h-4 w-80 max-w-full rounded" />
          </div>
          <div className="xp-skeleton h-6 w-28 rounded-full" />
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-4 rounded-xl bg-muted/40 p-3">
          <div className="space-y-2"><div className="xp-skeleton h-3 w-20 rounded" /><div className="xp-skeleton h-10 w-40 max-w-full rounded-xl" /></div>
          <div className="space-y-2"><div className="xp-skeleton h-3 w-28 rounded" /><div className="xp-skeleton h-10 w-64 max-w-full rounded-xl" /></div>
          <div className="xp-skeleton h-3 w-72 max-w-full rounded" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <article key={index} className="rounded-xl border border-border/70 bg-background p-4">
              <div className="flex items-center gap-2"><div className="xp-skeleton size-8 shrink-0 rounded-lg" /><div className="xp-skeleton h-4 w-32 max-w-full rounded" /></div>
              <div className="xp-skeleton mt-4 h-8 w-16 rounded" />
              <div className="xp-skeleton mt-2 h-3 w-28 rounded" />
            </article>
          ))}
        </div>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
          <div className="xp-skeleton h-5 w-48 rounded" /><div className="xp-skeleton mt-2 h-3 w-64 max-w-full rounded" />
          <div className="mt-5 space-y-5">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="space-y-2"><div className="flex justify-between gap-3"><div className="xp-skeleton h-4 w-40 max-w-[70%] rounded" /><div className="xp-skeleton h-4 w-12 rounded" /></div><div className="xp-skeleton h-2 w-full rounded-full" /><div className="xp-skeleton h-3 w-52 max-w-full rounded" /></div>)}
          </div>
        </section>
        <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
          <div className="xp-skeleton h-5 w-52 rounded" /><div className="xp-skeleton mt-2 h-3 w-64 max-w-full rounded" />
          <div className="mt-5 space-y-4">{Array.from({ length: 3 }, (_, index) => <div key={index} className="rounded-xl border border-border/70 bg-background p-3"><div className="xp-skeleton h-4 w-40 rounded" /><div className="mt-4 grid grid-cols-2 gap-3"><div><div className="xp-skeleton h-3 w-28 rounded" /><div className="xp-skeleton mt-2 h-6 w-14 rounded" /></div><div><div className="xp-skeleton h-3 w-28 rounded" /><div className="xp-skeleton mt-2 h-6 w-14 rounded" /></div></div></div>)}</div>
        </section>
      </div>
      <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex flex-wrap justify-between gap-3"><div className="space-y-2"><div className="xp-skeleton h-5 w-52 rounded" /><div className="xp-skeleton h-3 w-44 rounded" /></div><div className="xp-skeleton h-9 w-44 rounded-lg" /></div>
        <div className="mt-5 space-y-3">{Array.from({ length: 5 }, (_, index) => <div key={index} className="grid grid-cols-4 gap-3 border-t border-border/70 py-3"><div className="xp-skeleton h-4 w-full rounded" /><div className="xp-skeleton h-4 w-16 rounded" /><div className="xp-skeleton h-4 w-16 rounded" /><div className="xp-skeleton h-4 w-16 rounded" /></div>)}</div>
      </section>
    </div>
  );
}

export function OwnerTicketScanner({ email, identityToken, cameraRequest = false, onCameraRequestHandled, onTableCheckedIn, onCheckedIn }: { email: string; identityToken?: string; cameraRequest?: boolean; onCameraRequestHandled?: () => void; onTableCheckedIn?: (id: number, checkedAt: string) => void; onCheckedIn?: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [token, setToken] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ type?: string; booking_id?: number; title: string; attendee: string; reference: string; quantity: number; checked_in_at: string } | null>(null);
  useEffect(() => {
    if (!cameraRequest) return;
    setError("");
    setCameraOn(true);
    onCameraRequestHandled?.();
  }, [cameraRequest, onCameraRequestHandled]);
  useEffect(() => {
    if (!cameraOn) return;
    let stopped = false; let frame = 0;
    const stop = () => { stopped = true; if (frame) cancelAnimationFrame(frame); streamRef.current?.getTracks().forEach((track) => track.stop()); streamRef.current = null; };
    const start = async () => {
      try {
        const Detector = (window as Window & { BarcodeDetector?: new (options?: { formats?: string[] }) => { detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } }).BarcodeDetector;
        if (!Detector) throw new Error("Camera QR scanning is not supported in this browser. Paste the ticket QR text below instead.");
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access requires HTTPS and browser permission.");
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (stopped) { stream.getTracks().forEach((track) => track.stop()); return; }
        streamRef.current = stream; const video = videoRef.current; if (!video) return;
        video.srcObject = stream; await video.play(); const detector = new Detector({ formats: ["qr_code"] });
        const scan = async () => {
          if (stopped || !videoRef.current) return;
          try { const codes = await detector.detect(videoRef.current); if (codes[0]?.rawValue) { setToken(codes[0].rawValue); setCameraOn(false); setError(""); stop(); return; } } catch { /* Try the next frame. */ }
          frame = requestAnimationFrame(() => { void scan(); });
        };
        void scan();
      } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not start the camera scanner."); setCameraOn(false); }
    };
    void start(); return stop;
  }, [cameraOn]);
  async function verifyTicket() {
    const clean = token.trim();
    if (!clean) { setError("Scan a QR code or paste the ticket code first."); return; }
    setChecking(true); setError(""); setResult(null);
    try {
      const response = clean.startsWith("XPEV|")
        ? await checkInOwnerEventTicket({ data: { email, identityToken, token: clean } })
        : clean.startsWith("XPE|")
          ? await checkInOwnerExperienceTicket({ data: { email, identityToken, token: clean } })
          : clean.startsWith("XPT|")
            ? await checkInOwnerTableReservationTicket({ data: { email, identityToken, token: clean } })
            : (() => { throw new Error("Unrecognized ticket format. Use an Xplore Pondy event, experience, or table reservation QR ticket."); })();
      setResult(response);
      if (response.type === "table" && response.booking_id) onTableCheckedIn?.(response.booking_id, response.checked_in_at);
      onCheckedIn?.();
      toast.success("Booking checked in successfully");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Ticket could not be verified."); }
    finally { setChecking(false); }
  }
  return <section className="mt-3 rounded-2xl border border-border/70 bg-background p-2 sm:mt-4 sm:p-4">
    <div className="flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-2 text-primary"><QrCode className="size-5"/></div><div className="min-w-0 flex-1"><h3 className="font-semibold">Scan booking tickets</h3><p className="mt-1 text-sm text-muted-foreground">Scan a confirmed table reservation, event, or experience booking. One successful scan checks in the entire booking.</p></div></div>
    {cameraOn && <div className="mt-3 overflow-hidden rounded-xl bg-black"><video ref={videoRef} className="max-h-72 w-full object-contain" muted playsInline/><p className="p-2 text-center text-xs text-white">Hold the QR code steady inside the camera view.</p></div>}
    <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => { setError(""); setCameraOn((on) => !on); }}>{cameraOn ? <XCircle className="mr-2 size-4"/> : <Camera className="mr-2 size-4"/>}{cameraOn ? "Stop camera" : "Open camera"}</Button></div>
    <label className="mt-3 block text-sm font-medium">Ticket QR text / code<input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Scan a QR or paste XPT|… / XPEV|… / XPE|…" className="mt-1.5 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm"/></label>
    <Button className="mt-3" disabled={checking || !token.trim()} onClick={() => void verifyTicket()}>{checking ? <LoaderCircle className="mr-2 size-4 animate-spin"/> : <CheckCircle2 className="mr-2 size-4"/>}Verify & check in</Button>
    {error && <p role="alert" className="mt-3 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">{error}</p>}
    {result && <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3"><div className="flex items-center gap-2 font-semibold text-emerald-600"><CheckCircle2 className="size-5"/>Check-in successful</div><p className="mt-2 font-medium">{result.title}</p><p className="text-sm">{result.attendee} · {result.quantity} participant(s)</p><p className="mt-1 text-xs text-muted-foreground">Booking ID: <span className="font-mono">#{result.type === "table" ? formatReservationId(result.booking_id ?? 0) : result.booking_id ?? "—"}</span> · {result.checked_in_at}</p></div>}
  </section>;
}

function isPendingAdminEventReview(event: AdminEventSubmission): boolean {
  if (event.status === "pending") return true;
  if (event.review_status === "revision_missing" || event.revision_available === false) return false;
  return event.review_status === "pending_update" ||
    (event.revision_type === "update" && event.published_status === "publish");
}

function getAdminEventApprovalCount(events: AdminEventSubmission[]): number {
  return events.filter((event) => isPendingAdminEventReview(event) || event.review_status === "revision_missing").length;
}

function formatReservationId(id: number) {
  return String(999 + id).padStart(4, "0");
}

function formatReservationTime(time: string) {
  const [hourText, minuteText] = time.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return time;
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

function OwnerBookings({
  dashboard,
  listings,
  email,
  selectedListing,
  targetReservationId,
  onUpdated,
}: {
  dashboard: TableReservationOwnerDashboard;
  listings: Array<{ id: number; title: string }>;
  email: string;
  selectedListing: number;
  targetReservationId?: number;
  onUpdated: (id: number, status: string) => void;
}) {
  const [listingFilter, setListingFilter] = useState(selectedListing);
  const [listingSearch, setListingSearch] = useState("");
  const [listingDropdownOpen, setListingDropdownOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [updatingId, setUpdatingId] = useState(0);
  const listingMap = new Map([...dashboard.listings, ...listings].map((listing) => [listing.id, listing]));
  const rows = dashboard.reservations.filter((r) =>
    (!targetReservationId || r.id === targetReservationId) &&
    (!listingFilter || r.listingId === listingFilter) &&
    (!statusFilter || (statusFilter === "checked-in" ? Boolean(r.checkedIn) : r.status === statusFilter))
  );
  const statuses = ["pending", "confirmed", "cancelled", "completed", "no-show", "checked-in"];

  return (
    <div className="mt-4">
      <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6" aria-label="Filter reservations by status">
        {[
          { label: "Owner Pending", status: "pending", tone: "text-amber-500", active: "border-amber-500 bg-amber-500/15 ring-1 ring-amber-500/30" },
          { label: "Confirmed", status: "confirmed", tone: "text-sky-500", active: "border-sky-500 bg-sky-500/15 ring-1 ring-sky-500/30" },
          { label: "Cancelled", status: "cancelled", tone: "text-rose-500", active: "border-rose-500 bg-rose-500/15 ring-1 ring-rose-500/30" },
          { label: "Completed", status: "completed", tone: "text-emerald-500", active: "border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30" },
          { label: "No Show", status: "no-show", tone: "text-muted-foreground", active: "border-slate-500 bg-slate-500/15 ring-1 ring-slate-500/30" },
          { label: "Checked in", status: "checked-in", tone: "text-emerald-500", active: "border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/30" },
        ].map((item) => {
          const count = dashboard.reservations.filter((reservation) => item.status === "checked-in" ? Boolean(reservation.checkedIn) : reservation.status === item.status).length;
          const active = statusFilter === item.status;
          return (
            <button
              key={item.status}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter((current) => current === item.status ? "" : item.status)}
              className={"rounded-xl border px-3 py-3 text-left transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4 " + (active ? item.active : "border-border/70 bg-card hover:border-border")}
            >
              <span className="block text-xs font-medium text-muted-foreground sm:text-sm">{item.label}</span>
              <span className={"mt-1 block text-2xl font-bold tabular-nums " + item.tone}>{count}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-full sm:w-[min(100%,28rem)]">
          <button type="button" aria-haspopup="listbox" aria-expanded={listingDropdownOpen} onClick={() => { setListingDropdownOpen((open) => !open); setListingSearch(""); }} className="flex h-10 w-full items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 text-left text-sm">
            <span className="truncate">{listingFilter === 0 ? "All my listings" : listings.find((listing) => listing.id === listingFilter)?.title ?? dashboard.listings.find((listing) => listing.id === listingFilter)?.title ?? "Select listing"}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
          {listingDropdownOpen && <div className="absolute left-0 top-full z-30 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            <div className="border-b border-border p-2">
              <input autoFocus type="search" value={listingSearch} onChange={(event) => setListingSearch(event.target.value)} placeholder="Search listings..." aria-label="Search listings" className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
            </div>
            <div role="listbox" aria-label="Filter reservations by listing" className="max-h-64 overflow-y-auto p-1">
              <button type="button" role="option" aria-selected={listingFilter === 0} onClick={() => { setListingFilter(0); setListingDropdownOpen(false); setListingSearch(""); }} className={`w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted ${listingFilter === 0 ? "bg-primary/10 text-primary" : ""}`}>All my listings</button>
              {listings.filter((listing) => listing.title.toLowerCase().includes(listingSearch.trim().toLowerCase()) || String(listing.id).includes(listingSearch.trim())).map((listing) => <button key={listing.id} type="button" role="option" aria-selected={listingFilter === listing.id} onClick={() => { setListingFilter(listing.id); setListingDropdownOpen(false); setListingSearch(""); }} className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted ${listingFilter === listing.id ? "bg-primary/10 text-primary" : ""}`}>{listing.title}</button>)}
              {listings.filter((listing) => listing.title.toLowerCase().includes(listingSearch.trim().toLowerCase()) || String(listing.id).includes(listingSearch.trim())).length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No listings found.</p>}
            </div>
          </div>}
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-lg border border-border bg-card px-3 text-sm">
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status === "checked-in" ? "Checked in" : status.replace("-", " ")}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <div className="mt-3 rounded-xl bg-card p-4 text-center ring-1 ring-border/70">
          <Store className="mx-auto size-7 text-primary" />
          <p className="mt-3 text-sm text-muted-foreground">No reservations found.</p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {rows.map((reservation) => {
            const listing = listingMap.get(reservation.listingId);
            return (
              <div key={reservation.id} id={`booking-table-${reservation.id}`} className={`scroll-mt-24 rounded-xl border p-3 transition-colors ${
                reservation.checkedIn
                  ? "border-emerald-500/35 bg-emerald-500/[0.07]"
                  : reservation.status === "cancelled"
                    ? "border-rose-500/35 bg-rose-500/[0.07]"
                    : reservation.status === "pending"
                      ? "border-amber-500/35 bg-amber-500/[0.07]"
                      : reservation.status === "no-show"
                        ? "border-slate-500/35 bg-slate-500/[0.07]"
                        : reservation.status === "confirmed"
                          ? "border-sky-500/25 bg-sky-500/[0.04]"
                          : reservation.status === "completed"
                            ? "border-violet-500/30 bg-violet-500/[0.06]"
                            : "border-border/70 bg-background"
              } ${targetReservationId === reservation.id ? "ring-2 ring-primary" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{listing?.title ?? `Listing #${reservation.listingId}`}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Booking ID: <span className="font-mono">#{formatReservationId(reservation.id)}</span>{reservation.createdAt ? ` · Booked on ${formatDisplayDateTime(reservation.createdAt)}` : ""}</p>
                    <p className="mt-2 text-sm text-foreground">Reservation Date: {formatDisplayDate(reservation.reservationDate)}</p>
                    <p className="text-sm text-foreground">Time: {formatDisplayTime(reservation.startTime)}–{formatDisplayTime(reservation.endTime)}</p>
                    <p className="text-sm text-foreground">No. of Guests: {reservation.guests}</p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
                    reservation.checkedIn
                      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-500"
                      : reservation.status === "cancelled"
                        ? "border-rose-500/30 bg-rose-500/15 text-rose-500"
                        : reservation.status === "pending"
                          ? "border-amber-500/30 bg-amber-500/15 text-amber-500"
                          : reservation.status === "no-show"
                            ? "border-slate-500/30 bg-slate-500/15 text-slate-400"
                            : reservation.status === "confirmed"
                              ? "border-sky-500/30 bg-sky-500/15 text-sky-500"
                              : reservation.status === "completed"
                                ? "border-violet-500/30 bg-violet-500/15 text-violet-500"
                                : "border-border bg-muted text-foreground"
                  }`}>
                    {reservation.checkedIn ? "Checked in" : reservation.status.replace("-", " ")}
                  </span>
                </div>
                <div className="mt-2 grid gap-1.5 text-sm sm:grid-cols-3">
                  <span><strong>{reservation.guestName}</strong> · {reservation.guests} {reservation.guests === 1 ? "guest" : "guests"}</span>
                  <span>{reservation.guestPhone || "No phone"}</span>
                  <span className="truncate">{reservation.guestEmail}</span>
                </div>
                {reservation.checkedIn && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600">
                  <span className="font-semibold">Checked in</span>
                  {reservation.checkedInAt ? <span>{formatDisplayDateTime(reservation.checkedInAt)}</span> : <span>Check-in recorded</span>}
                </div>}
                {reservation.notes?.trim() && <div className="mt-3 p-3 text-sm"><p className="mb-1 text-xs font-semibold text-muted-foreground">Customer notes</p><p className="whitespace-pre-wrap break-words">{reservation.notes}</p></div>}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                  <span className="text-sm font-semibold text-foreground">Booking ID: <span className="font-mono text-base font-bold tracking-wide">#{formatReservationId(reservation.id)}</span>{reservation.checkedIn && <span className="ml-2 font-medium text-emerald-600">Checked in {reservation.checkedInAt || ""}</span>}</span>
                  <select
                    value={reservation.status}
                    disabled={updatingId === reservation.id}
                    onChange={(e) => {
                      const status = e.target.value as "pending" | "confirmed" | "cancelled" | "completed" | "no-show";
                      setUpdatingId(reservation.id);
                      void updateTableReservationOwnerStatus({ data: { email, reservationId: reservation.id, status } })
                        .then(() => {
                          onUpdated(reservation.id, status);
                          toast.success("Reservation status updated");
                        })
                        .catch((reason) => toast.error(reason instanceof Error ? reason.message : "Could not update reservation."))
                        .finally(() => setUpdatingId(0));
                    }}
                    className="h-9 rounded-lg border border-border bg-background px-2 text-sm"
                  >
                    {statuses.map((status) => <option key={status} value={status}>{status.replace("-", " ")}</option>)}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function EventOwnerBookingCard({
  booking,
  email,
  identityToken,
  targetBookingId,
  onUpdated,
  administratorView = false,
}: {
  booking: EventOwnerBookingItem | AdminEventBookingItem;
  email: string;
  identityToken?: string;
  targetBookingId?: number;
  onUpdated: (id: number, status: NonNullable<EventOwnerBookingItem["status"]>) => void;
  administratorView?: boolean;
}) {
  const [updating, setUpdating] = useState(false);
  const statuses = [
    { value: "pending_payment", label: "Pending payment" },
    { value: "confirmed", label: "Confirmed" },
    { value: "cancelled", label: "Cancelled" },
  ] as const;
  const eventSlug = booking.event_slug || booking.event_url?.split("?")[0].split("/").filter(Boolean).pop() || "";
  const paymentStatus = booking.payment_status_label || (booking.payment_status || "Unknown").replace(/[_-]+/g, " ");
  const registrationStatus = (booking.status || "unknown").replace(/[_-]+/g, " ");

  return (
    <article id={`booking-events-${booking.id}`} className={`scroll-mt-24 rounded-xl border border-border/70 bg-background p-3 sm:p-4 ${targetBookingId === booking.id ? "ring-2 ring-primary" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">{booking.event_title || "Event"}</h3>
          <p className="text-sm text-muted-foreground">Booking ID: <span className="font-mono font-medium">#{booking.id}</span>{booking.created_at ? ` · Booked on ${formatDisplayDateTime(booking.created_at)}` : ""}</p>
          {booking.start_datetime && <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground"><CalendarDays className="size-3.5 shrink-0"/>Event date: {formatDisplayDateTime(booking.start_datetime)}{booking.venue_name ? ` · ${booking.venue_name}` : ""}</p>}
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${booking.checked_in ? "bg-emerald-500/10 text-emerald-600" : booking.status === "confirmed" ? "bg-sky-500/10 text-sky-600" : "bg-muted text-muted-foreground"}`}>{booking.checked_in ? "Checked in" : registrationStatus}</span>
      </div>
      <div className="mt-3 grid gap-3 rounded-lg border border-border/60 bg-muted/25 p-3 text-sm sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Booking details</p>
          <p><span className="text-muted-foreground">Confirmation reference:</span> <strong className="break-all font-mono">{booking.reference || `#${booking.id}`}</strong></p>
          <p><span className="text-muted-foreground">Ticket:</span> <strong>{booking.ticket_type || "General"} · {booking.quantity ?? 1} {(booking.quantity ?? 1) === 1 ? "ticket" : "tickets"}</strong></p>
          <p><span className="text-muted-foreground">Attendee:</span> <strong>{booking.customer_name || "Customer"}</strong></p>
          <p className="break-all"><span className="text-muted-foreground">Email:</span> {booking.customer_email || "—"}</p>
          {booking.customer_phone && <p><span className="text-muted-foreground">Phone:</span> {booking.customer_phone}</p>}
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Order details</p>
          <p><span className="text-muted-foreground">Order total:</span> <strong>{("order_total" in booking && booking.order_total) || "—"}</strong></p>
          <p><span className="text-muted-foreground">Payment method:</span> {("payment_method" in booking && booking.payment_method) || "—"}</p>
          <p><span className="text-muted-foreground">Payment status:</span> <strong>{paymentStatus}</strong></p>
          {"order_id" in booking && booking.order_id ? <p><span className="text-muted-foreground">WooCommerce order:</span> <strong className="font-mono">#{booking.order_id}</strong></p> : null}
          {booking.checked_in && <p className="font-medium text-emerald-600">Checked in: {booking.checked_in_at || "Yes"}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        {eventSlug && booking.event_url ? <a href={booking.event_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">View event <ExternalLink className="size-3.5"/></a> : <span className="text-xs text-muted-foreground">Event page unavailable</span>}
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Update status
          <select value={statuses.some((item) => item.value === booking.status) ? booking.status : "pending_payment"} disabled={updating} onChange={(event) => {
            const status = event.target.value as typeof statuses[number]["value"];
            setUpdating(true);
            void updateMyOwnedEventBookingStatus({ data: { email, identityToken, bookingId: booking.id, status } })
              .then(() => { onUpdated(booking.id, status); toast.success("Event booking status updated"); })
              .catch((reason) => toast.error(reason instanceof Error ? reason.message : "Could not update event booking status."))
              .finally(() => setUpdating(false));
          }} className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground">
            {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
        </label>
      </div>
      {administratorView && <p className="mt-2 text-[11px] text-muted-foreground">Administrator reconciliation view · all events</p>}
    </article>
  );
}

function ExperienceOwnerBookingCard({
  booking,
  email,
  identityToken,
  targetBookingId,
  onUpdated,
}: {
  booking: ExperienceBookingRequest;
  email: string;
  identityToken?: string;
  targetBookingId?: number;
  onUpdated: (id: number, status: ExperienceBookingRequest["status"]) => void;
}) {
  const [updating, setUpdating] = useState(false);
  const statuses = [
    { value: "pending_review", label: "Pending review" },
    { value: "accepted", label: "Accepted for follow-up" },
    { value: "confirmed", label: "Confirmed" },
    { value: "rejected", label: "Rejected" },
    { value: "completed", label: "Completed" },
  ] as const;

  const experienceSlug = booking.experience_slug || booking.experience_url?.split("?")[0].split("/").filter(Boolean).pop() || "";

  return (
    <article id={`booking-experiences-${booking.id}`} className={`scroll-mt-24 rounded-xl border border-border/70 bg-background p-3 ${targetBookingId === booking.id ? "ring-2 ring-primary" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold">{booking.experience_title}</h3>
          <p className="text-xs text-muted-foreground">Booking ID: <span className="font-mono">#{booking.id}</span>{booking.submitted_at ? ` · Submitted ${formatDisplayDateTime(booking.submitted_at)}` : ""}</p>
          <p className="mt-2 text-sm font-medium text-foreground">Tour Date: {formatDisplayDate(booking.date)} · {formatDisplayTime(booking.time)} · {booking.participants} participant(s)</p>
        </div>
        <span className={`rounded-full px-2 py-1 text-xs capitalize ${booking.checked_in ? "bg-emerald-500/10 text-emerald-600" : "bg-muted"}`}>{booking.checked_in ? "Checked in" : booking.status.replace(/_/g, " ")}</span>
      </div>
      <div className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
        <span><strong>{booking.name || "Customer"}</strong></span>
        <span>{booking.email || "No email"}{booking.phone ? ` · ${booking.phone}` : ""}</span>
        <span>Submitted {booking.submitted_at ? formatDisplayDate(booking.submitted_at) : "date unavailable"}</span>{booking.checked_in && <span className="font-medium text-emerald-600">Checked in {booking.checked_in_at ? `${formatDisplayDateTime(booking.checked_in_at)}` : ""}</span>}
      </div>
      {booking.notes?.trim() && <div className="mt-3 rounded-lg bg-muted/60 p-3 text-sm"><p className="mb-1 text-xs font-semibold text-muted-foreground">Notes from customer</p><p className="whitespace-pre-wrap break-words">{booking.notes}</p></div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
        {experienceSlug && booking.experience_url ? (
          <a href={booking.experience_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            View experience <ExternalLink className="size-3.5" />
          </a>
        ) : <span className="text-xs text-muted-foreground">Experience page unavailable</span>}
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Update status
          <select
            value={booking.status}
            disabled={updating}
            onChange={(event) => {
              const status = event.target.value as ExperienceBookingRequest["status"];
              setUpdating(true);
              void updateWpOwnerExperienceBookingRequestStatus({ data: { email, identityToken, bookingId: booking.id, status: status as "pending_review" | "accepted" | "confirmed" | "rejected" | "completed" } })
                .then((result) => {
                  // The WordPress status endpoint only resolves successfully after it
                  // confirms the requested value. Do not compare it with the owner-list
                  // endpoint here: that list can lag behind the authoritative write.
                  onUpdated(booking.id, result.status);
                  toast.success("Experience request status saved");
                })
                .catch((reason) => toast.error(reason instanceof Error ? reason.message : "Could not update experience request status."))
                .finally(() => setUpdating(false));
            }}
            className="h-9 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
          >
            {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
          </select>
        </label>
      </div>
    </article>
  );
}


function ListingClaimRequired({ loading, onRefresh }: { loading: boolean; onRefresh: () => void }) {
  return (
    <section className="mt-5 flex min-h-[320px] items-center justify-center rounded-3xl border border-border/70 bg-card p-6 text-center sm:p-10">
      <div className="mx-auto flex max-w-xl flex-col items-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Store className="size-8" /></span>
        <h2 className="mt-5 font-display text-2xl font-semibold">Your account cannot manage rental vehicles.</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Please claim an existing business or place on Xplore Pondy to use this feature. Search for your business in My Listings, submit a claim and wait for the Xplore Pondy team to approve it. An approved listing claim also unlocks XP Ads, Listing Moderators and Statistics in your Partner Workspace.</p>
        {loading ? (
          <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Checking your listing access…</p>
        ) : (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild><Link to="/dashboard" search={{ view: "listings" }}><Store className="mr-2 size-4" />Claim a listing</Link></Button>
            <Button type="button" variant="outline" onClick={onRefresh}>Refresh access</Button>
          </div>
        )}
      </div>
    </section>
  );
}

function ListingOwnerDashboardPage() {
  const { loggedIn, wpUser, grokUser } = useAppLoggedIn();
  const sessionUser = useSession((s) => s.user);
  const sessionListings = useSession((s) => s.myListings);
  const email = (grokUser?.primaryEmail || wpUser?.email || sessionUser?.email || "").trim().toLowerCase();
  const userId = sessionUser?.id;
  const isAdministrator = sessionUser?.roles?.includes("administrator") === true || email === "paranjothi2004@gmail.com";
  const { view: searchView, bookingType: searchBookingType, bookingId: searchBookingId, listingId: searchListingId } = Route.useSearch();
  const [dashboard, setDashboard] = useState<TableReservationOwnerDashboard | null>(null);
  const [selectedListing, setSelectedListing] = useState(searchListingId ?? 0);
  const [dashboardListingSearch, setDashboardListingSearch] = useState("");
  const [dashboardListingDropdownOpen, setDashboardListingDropdownOpen] = useState(false);
  const [listingManagementDropdownOpen, setListingManagementDropdownOpen] = useState(false);
  const [listingManagementSearch, setListingManagementSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<"menu" | "bookings" | "listings" | "events" | "experiences" | "notifications" | "admin-listings" | "admin-claims" | "admin-events" | "statistics" | "status" | "ads" | "moderators" | "rentals">(searchView ?? "menu");
  const [statisticsListingFilter, setStatisticsListingFilter] = useState("all");
  const [statisticsEventFilter, setStatisticsEventFilter] = useState("all");
  const [statisticsTab, setStatisticsTab] = useState<"listings" | "events">("listings");
  const [statisticsEventTimeRange, setStatisticsEventTimeRange] = useState("all");
  const [statisticsListingSearch, setStatisticsListingSearch] = useState("");
  const [statisticsListingDropdownOpen, setStatisticsListingDropdownOpen] = useState(false);
  const [statisticsTimeRange, setStatisticsTimeRange] = useState("all");
  const [dailyListingStats, setDailyListingStats] = useState<Record<number, DailyListingViewStats>>({});
  const [dailyListingStatsLoading, setDailyListingStatsLoading] = useState(false);
  const [dailyListingStatsError, setDailyListingStatsError] = useState("");
  const [cameraRequest, setCameraRequest] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const identityToken = useSession((s) => s.wpIdentityToken);
  const [ownerListings, setOwnerListings] = useState<Array<{ id?: number; wpId?: number; slug: string; title: string; url?: string; siteViewCount?: number; appViewCount?: number }>>([]);
  const [ownedListings, setOwnedListings] = useState<Array<{ id?: number; wpId?: number; slug: string; title: string; url?: string; siteViewCount?: number; appViewCount?: number }>>([]);
  const [ownerViewsSort, setOwnerViewsSort] = useState<"total-desc" | "site-desc" | "app-desc" | "name-asc">("total-desc");
  const [ownerViewsPage, setOwnerViewsPage] = useState(1);
  const OWNER_VIEWS_PAGE_SIZE = 10;
  const [statisticsReady, setStatisticsReady] = useState(false);
  const [ownerContentLoading, setOwnerContentLoading] = useState(false);
  const [ownerContentError, setOwnerContentError] = useState("");
  const [adminListings, setAdminListings] = useState<Array<{ id: number; title: string; slug: string; url: string; status: string; owner_email: string; owner_name: string; site_view_count: number; app_view_count: number; claim_status: string; package_status: string; table_reservation_enabled?: boolean; reservation_enabled?: boolean; booking_enabled?: boolean; has_table_reservations?: boolean }>>([]);
  const [adminAllListings, setAdminAllListings] = useState<Array<{ id: number; title: string; slug: string; url: string; status: string; owner_email: string; owner_name: string; site_view_count: number; app_view_count: number; claim_status: string; package_status: string; table_reservation_enabled?: boolean; reservation_enabled?: boolean; booking_enabled?: boolean; has_table_reservations?: boolean }>>([]);
  const [adminAllListingsLoaded, setAdminAllListingsLoaded] = useState(false);
  const [adminAllListingsLoading, setAdminAllListingsLoading] = useState(false);
  const [adminAllListingsError, setAdminAllListingsError] = useState("");
  const [adminListingsPage, setAdminListingsPage] = useState(1);
  const [adminListingsTotalPages, setAdminListingsTotalPages] = useState(1);
  const [adminListingsTotalCount, setAdminListingsTotalCount] = useState(0);
  const ADMIN_LISTINGS_PAGE_SIZE = 10;
  const [adminListingSearch, setAdminListingSearch] = useState("");
  const [adminReservationEnabledOnly, setAdminReservationEnabledOnly] = useState(false);
  const [adminAssignmentEmails, setAdminAssignmentEmails] = useState<Record<number, string>>({});
  const [adminListingsLoading, setAdminListingsLoading] = useState(false);
  const [adminListingsError, setAdminListingsError] = useState("");
  const [adminReservationSettingsError, setAdminReservationSettingsError] = useState("");
  const [adminAssigningId, setAdminAssigningId] = useState<number | null>(null);
  const [adminEventSubmissions, setAdminEventSubmissions] = useState<AdminEventSubmission[]>([]);
  const [adminEventTypeOptions, setAdminEventTypeOptions] = useState<EventTypeOption[]>([]);
  const [updatingAdminEventTypesId, setUpdatingAdminEventTypesId] = useState<number | null>(null);
  const [adminEventSubmissionsLoading, setAdminEventSubmissionsLoading] = useState(false);
  const [adminEventSubmissionsError, setAdminEventSubmissionsError] = useState("");
  const [moderatingEventId, setModeratingEventId] = useState<number | null>(null);
  const [updatingEventBookingId, setUpdatingEventBookingId] = useState<number | null>(null);
  const [eventAssignmentEmails, setEventAssignmentEmails] = useState<Record<number, string>>({});
  const [eventAssignmentAccess, setEventAssignmentAccess] = useState<Record<number, "owner" | "moderator">>({});
  const [assigningEventAccessId, setAssigningEventAccessId] = useState<number | null>(null);
  const [expandedAdminEventId, setExpandedAdminEventId] = useState<number | null>(null);
  const [previewAdminEventId, setPreviewAdminEventId] = useState<number | null>(null);

  const [events, setEvents] = useState<EventAccountItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceAccountItem[]>([]);
  const [eventBookings, setEventBookings] = useState<EventOwnerBookingItem[]>([]);
  const [experienceBookings, setExperienceBookings] = useState<ExperienceBookingRequest[]>([]);
  const [vehicleBookingRequests, setVehicleBookingRequests] = useState<RentalRequest[]>([]);
  const [bookingType, setBookingType] = useState<"table" | "events" | "experiences" | "vehicles">(searchBookingType ?? "table");
  const [eventBookingError, setEventBookingError] = useState("");
  const [experienceBookingError, setExperienceBookingError] = useState("");
  const [eventsLoading, setEventsLoading] = useState(false);
  const [experiencesLoading, setExperiencesLoading] = useState(false);
  const [eventBookingsLoading, setEventBookingsLoading] = useState(false);
  const [experienceBookingsLoading, setExperienceBookingsLoading] = useState(false);
  const [ownerNotifications, setOwnerNotifications] = useState<TableReservationNotification[]>([]);
  const [ownerEventNotifications, setOwnerEventNotifications] = useState<EventInboxItem[]>([]);
  const [ownerClaimNotifications, setOwnerClaimNotifications] = useState<ListingClaimOwnerNotification[]>([]);
  const [adminClaimNotifications, setAdminClaimNotifications] = useState<ListingClaimNotification[]>([]);
  const [ownerNotificationsLoading, setOwnerNotificationsLoading] = useState(false);
  const [ownerNotificationsError, setOwnerNotificationsError] = useState("");

  useEffect(() => {
    setStatisticsReady(false);
    setView(searchView ?? "menu");
    setBookingType(searchBookingType ?? "table");
    if (searchListingId) setSelectedListing(searchListingId);
  }, [searchView, searchBookingType, searchListingId]);

  useEffect(() => {
    if (searchView !== "bookings" || !searchBookingId || !searchBookingType) return;
    const ready = searchBookingType === "table" ? !loading
      : searchBookingType === "events" ? !eventBookingsLoading
      : !experienceBookingsLoading;
    if (!ready) return;

    // The dashboard may already be mounted when an owner clicks a notification.
    // Wait for the selected booking tab and its card to render before scrolling.
    let attempts = 0;
    let timer = 0;
    let cancelled = false;
    const targetId = `booking-${searchBookingType}-${searchBookingId}`;
    const scrollToTarget = () => {
      if (cancelled) return;
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      attempts += 1;
      if (attempts < 20) timer = window.setTimeout(scrollToTarget, 100);
    };
    timer = window.setTimeout(scrollToTarget, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchView, searchBookingType, searchBookingId, view, loading, eventBookingsLoading, experienceBookingsLoading, dashboard, eventBookings, experienceBookings]);

  useEffect(() => {
    if (!loggedIn || !email) return;
    let cancelled = false;
    setEventsLoading(true);
    void fetchMyEvents({ data: { email, identityToken: identityToken ?? undefined } })
      .then((result) => { if (!cancelled) setEvents(result.items ?? []); })
      .catch(() => { if (!cancelled) setEvents([]); })
      .finally(() => { if (!cancelled) setEventsLoading(false); });
    setExperiencesLoading(true);
    void fetchMyExperiences({ data: { email, identityToken: identityToken ?? undefined } })
      .then((result) => { if (!cancelled) setExperiences(result); })
      .catch(() => { if (!cancelled) setExperiences([]); })
      .finally(() => { if (!cancelled) setExperiencesLoading(false); });
    setEventBookingsLoading(true);
    setEventBookingError("");
    const eventBookingsRequest = isAdministrator
      ? fetchAdminEventBookings({ data: { email, identityToken: identityToken ?? undefined } })
      : fetchMyOwnedEventBookings({ data: { email, identityToken: identityToken ?? undefined } });
    void eventBookingsRequest
      .then((result) => { if (!cancelled) setEventBookings(result.items ?? []); })
      .catch((reason) => { if (!cancelled) { setEventBookings([]); setEventBookingError(reason instanceof Error ? reason.message : "Could not load event bookings."); } })
      .finally(() => { if (!cancelled) setEventBookingsLoading(false); });
    setExperienceBookingsLoading(true);
    setExperienceBookingError("");
    void fetchWpOwnerExperienceBookingRequests({ data: { email, identityToken: identityToken ?? undefined } })
      .then((result) => { if (!cancelled) setExperienceBookings(result); })
      .catch((reason) => { if (!cancelled) { setExperienceBookings([]); setExperienceBookingError(reason instanceof Error ? reason.message : "Could not load experience bookings."); } })
      .finally(() => { if (!cancelled) setExperienceBookingsLoading(false); });
    void fetchRentalRequests({ data: { email, identityToken: identityToken ?? undefined } })
      .then((result) => { if (!cancelled) setVehicleBookingRequests(result.items ?? []); })
      .catch(() => { if (!cancelled) setVehicleBookingRequests([]); });
    return () => { cancelled = true; };
  }, [loggedIn, email, identityToken, refreshKey, isAdministrator]);

  useEffect(() => {
    if (!loggedIn || !email) {
      setOwnerNotifications([]);
      setOwnerEventNotifications([]);
      setOwnerClaimNotifications([]);
      setAdminClaimNotifications([]);
      return;
    }
    let cancelled = false;
    setOwnerNotificationsLoading(true);
    setOwnerNotificationsError("");
    void Promise.all([
      fetchTableReservationNotifications({ data: { email, identityToken: identityToken ?? undefined } }),
      fetchEventInbox({ data: { email, identityToken: identityToken ?? undefined } }).catch(() => ({ items: [], unread: 0 })),
      fetchOwnerListingClaimNotifications({ data: { email, identityToken: identityToken ?? undefined } }).catch(() => ({ items: [], unread: 0 })),
      isAdministrator
        ? fetchListingClaimNotifications({ data: { email, identityToken: identityToken ?? undefined } }).catch(() => ({ items: [], unread: 0 }))
        : Promise.resolve({ items: [], unread: 0 }),
    ]).then(([reservationResult, eventResult, ownerClaimResult, claimResult]) => {
      if (cancelled) return;
      // The inbox endpoints are identity-scoped, not necessarily owner-scoped:
      // a user may also have notifications for experiences/events they booked.
      // Only show items tied to content this account actually owns.
      const normalize = (value: unknown) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const ownedListingNames = [
        ...(dashboard?.listings ?? []).map((item) => item.title),
        ...ownerListings.map((item) => item.title),
        ...sessionListings.map((item) => item.name),
      ].map(normalize).filter(Boolean);
      const ownedExperienceNames = experiences.map((item) => item.title).map(normalize).filter(Boolean);
      const ownedEventIds = new Set(events.map((item) => Number(item.id ?? item.event_id)).filter((id) => Number.isFinite(id) && id > 0));
      const ownedEventNames = events.map((item) => item.title ?? item.event_title ?? "").map(normalize).filter(Boolean);
      const ownerTable = (reservationResult.items ?? []).filter((item) => {
        const text = normalize(`${item.title ?? ""} ${item.body ?? ""}`);
        const type = String(item.notification_type ?? "").toLowerCase().replace(/_/g, "-");
        const isExperience = type.includes("experience") || /new request received|experience booking/.test(text);
        if (isExperience) return ownedExperienceNames.some((name) => name && text.includes(name));
        // Table reservation alerts must mention a listing this account owns.
        return ownedListingNames.some((name) => name && text.includes(name)) &&
          (type.includes("reservation") || /table reservation|reservation/.test(text));
      });
      const ownerEvents = (eventResult.items ?? []).filter((item) => {
        if (isAdministrator && item.notification_type === "new_event_submission") return true;
        const text = normalize(`${item.title ?? ""} ${item.body ?? ""}`);
        const eventId = Number(item.event_id);
        const belongsToOwnedEvent = (Number.isFinite(eventId) && ownedEventIds.has(eventId)) ||
          ownedEventNames.some((name) => name && text.includes(name));
        return belongsToOwnedEvent;
      });
      setOwnerNotifications(ownerTable);
      setOwnerEventNotifications(ownerEvents);
      setOwnerClaimNotifications(ownerClaimResult.items ?? []);
      setAdminClaimNotifications((claimResult.items ?? []).filter((item) => item.status === "pending"));
    }).catch((reason) => {
      if (!cancelled) setOwnerNotificationsError(reason instanceof Error ? reason.message : "Could not load owner notifications.");
    }).finally(() => { if (!cancelled) setOwnerNotificationsLoading(false); });
    return () => { cancelled = true; };
  }, [loggedIn, email, identityToken, dashboard, ownerListings, sessionListings, experiences, events, isAdministrator, refreshKey]);

  useEffect(() => {
    if (!loggedIn || !isAdministrator || !email) {
      setAdminEventSubmissions([]);
      setAdminEventSubmissionsLoading(false);
      return;
    }
    let cancelled = false;
    setAdminEventSubmissionsLoading(true);
    setAdminEventSubmissionsError("");
    void Promise.all([
      fetchAdminEventSubmissions({ data: { email, identityToken: identityToken ?? undefined } }),
      fetchEventTypes({ data: { email, identityToken: identityToken ?? undefined } }),
    ])
      .then(([result, typeResult]) => {
        if (!cancelled) {
          setAdminEventSubmissions(result.items ?? []);
          setAdminEventTypeOptions(typeResult.items ?? []);
        }
      })
      .catch((reason) => {
        if (!cancelled) {
          setAdminEventSubmissions([]);
          setAdminEventSubmissionsError(reason instanceof Error ? reason.message : "Could not load event submissions for review.");
        }
      })
      .finally(() => { if (!cancelled) setAdminEventSubmissionsLoading(false); });
    return () => { cancelled = true; };
  }, [loggedIn, isAdministrator, email, identityToken, refreshKey]);

  useEffect(() => {
    if (!loggedIn || !isAdministrator || !email) {
      setAdminListings([]);
      setAdminListingsTotalPages(1);
      setAdminListingsTotalCount(0);
      return;
    }

    let cancelled = false;
    const query = adminListingSearch.trim();
    const timer = window.setTimeout(() => {
      setAdminListingsLoading(true);
      setAdminListingsError("");
      void (async () => {
        setAdminReservationSettingsError("");
        const response = await fetchAdminListings({
          data: {
            email,
            ...(identityToken ? { identityToken } : {}),
            page: adminListingsPage,
            perPage: ADMIN_LISTINGS_PAGE_SIZE,
            ...(query ? { search: query } : {}),
          },
        }) as { items?: typeof adminListings; total_pages?: number; total?: number; table_reservation_error?: string };
        if (cancelled) return;
        setAdminListings(response.items ?? []);
        setAdminListingsTotalPages(Math.max(1, Number(response.total_pages) || 1));
        setAdminListingsTotalCount(Number(response.total) || (response.items ?? []).length);
        if (response.table_reservation_error) setAdminReservationSettingsError(response.table_reservation_error);
      })().catch((reason) => {
        if (!cancelled) setAdminListingsError(reason instanceof Error ? reason.message : "Could not load administrator listings.");
      }).finally(() => { if (!cancelled) setAdminListingsLoading(false); });
    }, query ? 300 : 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loggedIn, isAdministrator, email, identityToken, adminListingsPage, adminListingSearch, refreshKey]);

  useEffect(() => {
    // Do not hydrate the entire administrator directory when the dashboard
    // mounts. Rentals, Listings, Status and Listing Moderators can work from
    // their own paginated/owner data. The full directory is only required by
    // Statistics, so load it when that view is actually opened.
    if (!loggedIn || !isAdministrator || !email || view !== "statistics") return;
    if (adminAllListingsLoaded) return;

    let cancelled = false;
    setAdminAllListingsLoading(true);
    setAdminAllListingsError("");
    void (async () => {
      // Statistics uses a dedicated lightweight endpoint. It returns the
      // counters needed by analytics without the reservation-settings and
      // canonical-counter enrichment performed by the admin management loader.
      const pageSize = 100;
      const fetchPage = async (page: number) => {
        let lastError: unknown;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            return await fetchAdminStatisticsListings({
              data: { email, ...(identityToken ? { identityToken } : {}), page, perPage: pageSize },
            }) as { items?: typeof adminAllListings; total_pages?: number; total?: number };
          } catch (error) {
            lastError = error;
            if (attempt < 1) await new Promise((resolve) => setTimeout(resolve, 900));
          }
        }
        throw new Error(`Could not load statistics listing page ${page}: ${lastError instanceof Error ? lastError.message : String(lastError)}`);
      };

      const first = await fetchPage(1);
      const totalCount = Number(first.total) || (first.items ?? []).length;
      const totalPages = Math.max(1, Number(first.total_pages) || Math.ceil(totalCount / pageSize));
      const allItems = [...(first.items ?? [])];

      // Keep request pressure low: statistics is a background analytics view,
      // not a latency-sensitive workflow. Two concurrent pages are sufficient.
      const pageConcurrency = 2;
      for (let pageStart = 2; pageStart <= totalPages; pageStart += pageConcurrency) {
        const pages = Array.from(
          { length: Math.min(pageConcurrency, totalPages - pageStart + 1) },
          (_, index) => pageStart + index,
        );
        const responses = await Promise.all(pages.map(fetchPage));
        if (cancelled) return;
        for (const response of responses) allItems.push(...(response.items ?? []));
      }
      if (cancelled) return;

      // Guard against duplicate rows if the upstream directory changes while
      // pagination is in progress. Never mark a partial directory as complete.
      const uniqueItems = [...new Map(allItems
        .filter((item) => Number.isSafeInteger(Number(item.id)) && Number(item.id) > 0)
        .map((item) => [Number(item.id), item])).values()];
      if (uniqueItems.length < totalCount) {
        throw new Error(`Statistics loaded ${uniqueItems.length} of ${totalCount} listings. Please refresh to retry the missing records.`);
      }
      setAdminAllListings(uniqueItems);
      setAdminAllListingsLoaded(true);
    })().catch((reason) => {
      if (!cancelled) {
        setAdminAllListings([]);
        setAdminAllListingsLoaded(false);
        setAdminAllListingsError(reason instanceof Error ? reason.message : "Could not load the full administrator listing directory.");
        console.error("Could not load the full administrator listing directory for statistics.", reason);
      }
    }).finally(() => {
      if (!cancelled) setAdminAllListingsLoading(false);
    });
    return () => { cancelled = true; };
  }, [loggedIn, isAdministrator, email, identityToken, view, adminAllListingsLoaded, refreshKey]);

  useEffect(() => {
    if (!email) {
      setOwnerListings([]);
      setOwnedListings([]);
      setOwnerContentLoading(false);
      return;
    }
    let cancelled = false;
    setOwnerContentLoading(true);
    setOwnerContentError("");
    setStatisticsReady(false);
    const loadOwnerListingsWithCounters = async () => {
      // Some WordPress installs expose the listing records before their view
      // counters have finished syncing. Do not commit an all-zero response to
      // the UI immediately; retry while the counters are still warming up.
      let result: {
        items?: Array<{ id: number; title?: string; slug?: string; url?: string; site_view_count?: number; app_view_count?: number }>;
        owned_items?: Array<{ id: number; title?: string; slug?: string; url?: string; site_view_count?: number; app_view_count?: number }>;
      } = {};
      for (let attempt = 0; attempt < 5; attempt += 1) {
        result = await fetchOwnerListings({ data: { email, ...(identityToken ? { identityToken } : {}) } }) as typeof result;
        if (cancelled) return;
        // Publish the actual owner listing options immediately; the remainder
        // of this loop only waits for dashboard view counters to settle.
        setOwnedListings((result.owned_items ?? result.items ?? []).map((item) => ({
          id: item.id,
          wpId: item.id,
          slug: item.slug ?? String(item.id),
          title: item.title ?? "Untitled listing",
          url: item.url,
          siteViewCount: Math.max(0, Number(item.site_view_count ?? 0) || 0),
          appViewCount: Math.max(0, Number(item.app_view_count ?? 0) || 0),
        })));
        const items = result.items ?? [];
        const hasAnyViews = items.some((item) =>
          Math.max(0, Number(item.site_view_count ?? 0) || 0) +
          Math.max(0, Number(item.app_view_count ?? 0) || 0) > 0
        );
        if (items.length === 0 || hasAnyViews || attempt === 4) break;
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
      if (cancelled) return;
      const mapOwnerListing = (item: { id: number; title?: string; slug?: string; url?: string; site_view_count?: number; app_view_count?: number }) => ({
        id: item.id,
        wpId: item.id,
        slug: item.slug ?? String(item.id),
        title: item.title ?? "Untitled listing",
        url: item.url,
        siteViewCount: Math.max(0, Number(item.site_view_count ?? 0) || 0),
        appViewCount: Math.max(0, Number(item.app_view_count ?? 0) || 0),
      });
      // Keep moderator-assigned listings in the broader dashboard, but provide
      // the Rentals form only the original author-owned listings.
      setOwnerListings((result.items ?? []).map(mapOwnerListing));
      setOwnedListings((result.owned_items ?? result.items ?? []).map(mapOwnerListing));
    };
    void loadOwnerListingsWithCounters()
      .catch((reason) => { if (!cancelled) setOwnerContentError(reason instanceof Error ? reason.message : "Could not load owner listings."); })
      .finally(() => { if (!cancelled) { setOwnerContentLoading(false); setStatisticsReady(true); } });
    return () => { cancelled = true; };
  }, [email, identityToken, refreshKey]);

  useEffect(() => {
    if (!email) { setLoading(false); return; }
    let cancelled = false;
    void fetchTableReservationOwnerDashboard({ data: { email, ...(userId ? { userId } : {}) } })
      .then((result) => {
        if (cancelled) return;
        setDashboard(result);
      })
      .catch(() => { if (!cancelled) setDashboard({ listings: [], reservations: [] }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [email, userId, refreshKey]);

  // Keep statistics in a loading state until either the dedicated owner-list
  // endpoint or the session's listing store has supplied view counters. The
  // owner endpoint can return an empty list before the session store hydrates.
  const statisticsDataLoading = isAdministrator ? (adminAllListingsLoading || (!adminAllListingsLoaded && !adminAllListingsError)) : (ownerContentLoading || (!ownerContentError && ownerListings.length === 0 && sessionListings.length === 0));
  const hasClaimedListing = isAdministrator || ownedListings.length > 0;
  const listingAccessLoading = !isAdministrator && (!statisticsReady || ownerContentLoading);

  const sessionListingsById = new Map(sessionListings.map((item) => [
    String(item.wpId ?? item.id ?? item.slug),
    item,
  ]));
  const sessionListingsBySlug = new Map(sessionListings.map((item) => [String(item.slug ?? ""), item]));
  const visibleOwnerListings = isAdministrator
    ? (adminAllListingsLoaded ? adminAllListings : adminListings).map((item) => ({
        id: item.id, wpId: item.id, slug: item.slug, title: item.title, url: item.url,
        siteViewCount: item.site_view_count ?? 0, appViewCount: item.app_view_count ?? 0,
      }))
    : ownerListings.length
      ? ownerListings.map((item) => {
          // The owner endpoint can briefly return stale zero counters while
          // the app session already has the current lifetime totals. Counters
          // are monotonic, so prefer the highest known value for each source.
          const sessionItem = sessionListingsById.get(String(item.wpId ?? item.id ?? item.slug))
            ?? sessionListingsBySlug.get(String(item.slug ?? ""));
          return {
            ...item,
            siteViewCount: Math.max(item.siteViewCount ?? 0, sessionItem?.siteViewCount ?? 0),
            appViewCount: Math.max(item.appViewCount ?? 0, sessionItem?.appViewCount ?? 0),
          };
        })
      : sessionListings.map((item) => ({
          id: item.wpId, wpId: item.wpId, slug: item.slug, title: item.name, url: item.siteUrl,
          siteViewCount: item.siteViewCount ?? 0, appViewCount: item.appViewCount ?? 0,
        }));
  useEffect(() => {
    if (!loggedIn || view !== "statistics") return;
    const ids = [...new Set(visibleOwnerListings.map((item) => Number(item.wpId ?? item.id)).filter((id) => Number.isInteger(id) && id > 0))].slice(0, 1000);
    if (!ids.length) {
      setDailyListingStats({});
      setDailyListingStatsLoading(false);
      return;
    }
    let cancelled = false;
    setDailyListingStatsLoading(true);
    setDailyListingStatsError("");
    void fetchWpDailyListingViewStats({ data: { ids } })
      .then((stats) => { if (!cancelled) setDailyListingStats(stats); })
      .catch((reason) => {
        if (!cancelled) {
          setDailyListingStats({});
          setDailyListingStatsError(reason instanceof Error ? reason.message : "Could not load dated listing analytics.");
        }
      })
      .finally(() => { if (!cancelled) setDailyListingStatsLoading(false); });
    return () => { cancelled = true; };
  }, [loggedIn, view, isAdministrator, adminAllListingsLoaded, adminAllListings, adminListings, ownerListings, sessionListings, refreshKey]);

  const listing = dashboard?.listings.find((item) => item.id === selectedListing) ?? visibleOwnerListings.find((item) => item.id === selectedListing);

  const sortedOwnerListings = [...visibleOwnerListings].sort((a, b) => {
    const siteA = a.siteViewCount ?? 0;
    const appA = a.appViewCount ?? 0;
    const siteB = b.siteViewCount ?? 0;
    const appB = b.appViewCount ?? 0;
    if (ownerViewsSort === "site-desc") return siteB - siteA || (appB - appA) || a.title.localeCompare(b.title);
    if (ownerViewsSort === "app-desc") return appB - appA || (siteB - siteA) || a.title.localeCompare(b.title);
    if (ownerViewsSort === "name-asc") return a.title.localeCompare(b.title);
    return (siteB + appB) - (siteA + appA) || a.title.localeCompare(b.title);
  });
  const ownerViewsPageCount = Math.max(1, Math.ceil(sortedOwnerListings.length / OWNER_VIEWS_PAGE_SIZE));
  const paginatedOwnerListings = sortedOwnerListings.slice((ownerViewsPage - 1) * OWNER_VIEWS_PAGE_SIZE, ownerViewsPage * OWNER_VIEWS_PAGE_SIZE);


  const activeView = view === "menu" ? "overview" : view;
  const totalBookings = (dashboard?.reservations.length ?? 0) + eventBookings.length + experienceBookings.length + vehicleBookingRequests.length;
  const totalNotifications = ownerNotifications.length + ownerEventNotifications.length + ownerClaimNotifications.length + adminClaimNotifications.length;
  const pendingBookings =
    (dashboard?.reservations.filter((item) => ["pending", "pending_review"].includes(item.status)).length ?? 0) +
    eventBookings.filter((item) => ["pending", "pending_payment"].includes(item.status ?? "")).length +
    experienceBookings.filter((item) => ["pending_review", "pending"].includes(item.status)).length +
    vehicleBookingRequests.filter((item) => item.status === "pending").length;
  const unreadNotifications = ownerNotifications.filter((item) => !item.read_at).length + ownerEventNotifications.filter((item) => !item.read_at).length + ownerClaimNotifications.filter((item) => !item.read_at).length + adminClaimNotifications.filter((item) => !item.read_at).length;

  const dashboardNav = [
    { key: "overview", label: "Overview", icon: ClipboardList, count: undefined, view: "menu" as const, bookingType: undefined, child: false },
    ...(isAdministrator ? [{ key: "admin-listings", label: "Admin: All Listings", icon: Settings2, count: adminListingsTotalCount || adminListings.length || undefined, view: "admin-listings" as const, bookingType: undefined, child: false }] : []),
    ...(isAdministrator ? [{ key: "admin-events", label: "Event Approvals", icon: CalendarCheck, count: getAdminEventApprovalCount(adminEventSubmissions), view: "admin-events" as const, bookingType: undefined, child: false }] : []),
    { key: "listings", label: "Listings", icon: Store, count: visibleOwnerListings.length || dashboard?.listings.length || 0, view: "listings" as const, bookingType: undefined, child: false },
    ...(hasClaimedListing ? [{ key: "statistics", label: "Statistics", icon: ChartNoAxesCombined, count: undefined, view: "statistics" as const, bookingType: undefined, child: false }] : []),
    { key: "status", label: "My Status", icon: Camera, count: undefined, view: "status" as const, bookingType: undefined, child: false },
    ...(hasClaimedListing ? [{ key: "moderators", label: "Listing Moderators", icon: ShieldCheck, count: undefined, view: "moderators" as const, bookingType: undefined, child: false }] : []),
    ...(hasClaimedListing ? [{ key: "rentals", label: "Rental Vehicles", icon: CarFront, count: undefined, view: "rentals" as const, bookingType: undefined, child: false }] : []),
    ...(hasClaimedListing ? [{ key: "ads", label: "XP Ads", icon: Megaphone, count: undefined, view: "ads" as const, bookingType: undefined, child: false }] : []),
    { key: "events", label: "Events", icon: CalendarDays, count: events.length, view: "events" as const, bookingType: undefined, child: false },
    { key: "experiences", label: "Experiences", icon: Ticket, count: experiences.length, view: "experiences" as const, bookingType: undefined, child: false },
    { key: "bookings", label: "Bookings", icon: ClipboardList, count: totalBookings, view: "bookings" as const, bookingType: undefined, child: false },
    { key: "table-reservations", label: "Table Reservations", icon: CalendarDays, count: dashboard?.reservations.length ?? 0, pendingCount: dashboard?.reservations.filter((reservation) => reservation.status === "pending").length ?? 0, view: "bookings" as const, bookingType: "table" as const, child: true },
    { key: "event-bookings", label: "Event Bookings", icon: CalendarDays, count: eventBookings.length, view: "bookings" as const, bookingType: "events" as const, child: true },
    { key: "experience-bookings", label: "Experience Bookings", icon: Ticket, count: experienceBookings.length, view: "bookings" as const, bookingType: "experiences" as const, child: true },
    { key: "vehicle-bookings", label: "Vehicle Bookings", icon: CarFront, count: vehicleBookingRequests.length, pendingCount: vehicleBookingRequests.filter((item) => item.status === "pending").length, view: "bookings" as const, bookingType: "vehicles" as const, child: true },
    { key: "notifications", label: "Notifications", icon: Bell, count: unreadNotifications, view: "notifications" as const, bookingType: undefined, child: false },
  ];

  async function markPartnerNotificationRead(key: string) {
    const now = new Date().toISOString();
    try {
      const ownerClaim = key.match(/^owner-claim-(\d+)$/);
      const adminClaim = key.match(/^claim-(\d+)$/);
      const event = key.match(/^event-(\d+)$/);
      const table = key.match(/^notice-(\d+)$/);
      if (ownerClaim) {
        const claimId = Number(ownerClaim[1]);
        await markOwnerListingClaimNotificationRead({ data: { email, identityToken: identityToken ?? undefined, claimId } });
        setOwnerClaimNotifications((current) => current.map((item) => item.id === claimId ? { ...item, read_at: now } : item));
      } else if (adminClaim) {
        const claimId = Number(adminClaim[1]);
        await markListingClaimNotificationRead({ data: { email, identityToken: identityToken ?? undefined, claimId } });
        setAdminClaimNotifications((current) => current.map((item) => item.id === claimId ? { ...item, read_at: now } : item));
      } else if (event) {
        const id = Number(event[1]);
        await markEventInboxRead({ data: { email, identityToken: identityToken ?? undefined, ids: [id] } });
        setOwnerEventNotifications((current) => current.map((item) => item.id === id ? { ...item, read_at: now } : item));
      } else if (table) {
        const id = Number(table[1]);
        await markTableReservationNotificationsRead({ data: { email, identityToken: identityToken ?? undefined, ids: [id] } });
        setOwnerNotifications((current) => current.map((item) => item.id === id ? { ...item, read_at: now } : item));
      }
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Could not mark this notification as read.");
    }
  }

  return (
    <div className="xp-partner-shell">
      <header className="xp-partner-header">
        <Link to="/dashboard" search={{}} className="xp-partner-brand"><Logo /><span className="xp-partner-brand-label">PARTNER</span></Link>
        <div className="xp-partner-header-right">
          
          <a href="https://xplorepondy.com" target="_blank" rel="noreferrer" className="xp-partner-site-link"><ExternalLink className="size-4" /> View website</a>
          <Link to="/dashboard" search={{ view: "notifications" }} aria-label="View notifications" className="xp-partner-icon-button"><Bell className="size-5" />{unreadNotifications > 0 && <span className="xp-partner-notification-dot">{Math.min(unreadNotifications, 99)}</span>}</Link>
          <ThemeToggle />
          <HeaderAuth showSignOut={false} />
          {loggedIn && <button type="button" className="xp-partner-icon-button md:hidden" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="xp-partner-mobile-menu" onClick={() => setMobileMenuOpen((open) => !open)}>{mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>}
        </div>
      </header>

      {loggedIn && mobileMenuOpen && (
        <>
        <button type="button" className="xp-partner-mobile-menu-backdrop md:hidden" aria-label="Close navigation menu" onClick={() => setMobileMenuOpen(false)} />
        <nav id="xp-partner-mobile-menu" aria-label="Mobile partner portal navigation" className="border-b border-border bg-card px-3 py-3 shadow-sm md:hidden">
          <div className="grid gap-1">
            {dashboardNav.map((item) => (
              <Link
                key={item.key}
                to="/dashboard"
                search={item.view === "menu" ? {} : { view: item.view, ...(item.bookingType ? { bookingType: item.bookingType } : {}) }}
                aria-current={item.bookingType ? activeView === "bookings" && searchBookingType === item.bookingType ? "page" : undefined : (item.key === "admin-listings" ? activeView === "admin-listings" || activeView === "admin-claims" : activeView === item.key) ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={"flex items-center gap-3 rounded-xl py-2 text-sm font-medium text-foreground transition hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary " + (item.child ? "min-h-10 pl-10 pr-3 text-[13px]" : "min-h-11 px-3")}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.count !== undefined && <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums">{item.count}</span>}{(item.key === "table-reservations" || item.key === "vehicle-bookings") && (item.pendingCount ?? 0) > 0 && <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">{item.pendingCount} pending</span>}
              </Link>
            ))}
            <Link to="/qr-scan" onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
              <QrCode className="size-4 shrink-0" /><span>Scan QR tickets</span>
            </Link>
            <Link to="/reservation-setup" search={{}} onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
              <Settings2 className="size-4 shrink-0" /><span>Reservation setup</span>
            </Link>
            <button type="button" onClick={() => { setMobileMenuOpen(false); useSession.getState().clearSession(); if (authEnabled) { void signOut().catch(() => { window.location.href = "/login"; }); } else { window.location.href = "/login"; } }} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-foreground transition hover:bg-muted">
              <X className="size-4 shrink-0" /><span>Sign out</span>
            </button>
          </div>
        </nav>
        </>
      )}

      {!loggedIn ? (
        <main className="xp-partner-signed-out">
          <section className="xp-partner-welcome">
            <div className="xp-partner-eyebrow"><Store className="size-4" /> PARTNER WORKSPACE</div>
            <h1>Everything your business needs, in one place.</h1>
            <p>Manage listings, events, experiences, table reservations and bookings across Xplore Pondy.</p>
            <div className="xp-partner-welcome-actions"><Button asChild size="lg"><Link to="/login">Sign in to your partner account</Link></Button><a href="https://xplorepondy.com" target="_blank" rel="noreferrer">Explore Xplore Pondy ↗</a></div>
            <div className="xp-partner-feature-grid">
              <div><Store /><strong>Listings</strong><span>Keep business details and photos up to date.</span></div>
              <div><CalendarDays /><strong>Events</strong><span>Publish events and follow registrations.</span></div>
              <div><Ticket /><strong>Experiences</strong><span>Manage activities, requests and capacity.</span></div>
              <div><Bell /><strong>Bookings & alerts</strong><span>Respond to guest activity from one inbox.</span></div>
            </div>
          </section>
        </main>
      ) : (
        <div className="xp-partner-app-layout">
          <aside className="xp-partner-sidebar">
            <div className="xp-partner-sidebar-label">WORKSPACE</div>
            <nav aria-label="Partner portal navigation" className="xp-partner-sidebar-nav">
              {dashboardNav.filter((item) => !item.child && item.key !== "events" && item.key !== "experiences" && item.key !== "bookings").map((item) => (
                <Link
                  key={item.key}
                  to="/dashboard"
                  search={item.view === "menu" ? {} : { view: item.view, ...(item.bookingType ? { bookingType: item.bookingType } : {}) }}
                  aria-current={item.bookingType ? activeView === "bookings" && searchBookingType === item.bookingType ? "page" : undefined : (item.key === "admin-listings" ? activeView === "admin-listings" || activeView === "admin-claims" : activeView === item.key) ? "page" : undefined}
                  className="xp-partner-nav-link"
                >
                  <item.icon className="size-5 shrink-0" strokeWidth={1.8} />
                  <span>{item.label}</span>
                  {item.count !== undefined && <span className="xp-partner-nav-count">{item.count.toLocaleString("en-IN")}</span>}
                </Link>
              ))}
              <div className="xp-partner-sidebar-divider" />
              {([
                { key: "events", label: "Events", icon: CalendarDays, count: events.length },
                { key: "experiences", label: "Experiences", icon: Ticket, count: experiences.length },
                { key: "bookings", label: "Bookings", icon: ClipboardList, count: totalBookings },
              ] as const).map((group) => {
                const active = activeView === group.key || (group.key === "bookings" && activeView === "bookings");
                const expanded = group.key === "bookings"
                  ? active
                  : group.key === "events"
                    ? active
                    : active;
                const children = group.key === "bookings"
                  ? [
                      { key: "table-reservations", label: "Table Reservations", icon: Armchair, count: dashboard?.reservations.length ?? 0, pendingCount: dashboard?.reservations.filter((reservation) => reservation.status === "pending").length ?? 0, bookingType: "table" as const },
                      { key: "event-bookings", label: "Event Bookings", icon: CalendarCheck, count: eventBookings.length, bookingType: "events" as const },
                      { key: "experience-bookings", label: "Experience Bookings", icon: Ticket, count: experienceBookings.length, bookingType: "experiences" as const },
                      { key: "vehicle-bookings", label: "Vehicle Bookings", icon: CarFront, count: vehicleBookingRequests.length, pendingCount: vehicleBookingRequests.filter((item) => item.status === "pending").length, bookingType: "vehicles" as const },
                    ]
                  : group.key === "events"
                    ? [{ key: "event-management", label: "Manage events", icon: CalendarDays, count: group.count, bookingType: undefined }]
                    : [{ key: "experience-management", label: "Manage experiences", icon: Ticket, count: group.count, bookingType: undefined }];
                return (
                  <div key={group.key} className="xp-partner-nav-group">
                    <Link
                      to="/dashboard"
                      search={{ view: group.key as "events" | "experiences" | "bookings" }}
                      aria-current={active && group.key !== "bookings" ? "page" : undefined}
                      className={"xp-partner-nav-link xp-partner-nav-group-link" + (active ? " is-expanded" : "")}
                    >
                      <group.icon className="size-5 shrink-0" strokeWidth={1.8} />
                      <span>{group.label}</span>
                      <span className="xp-partner-nav-count">{group.count.toLocaleString("en-IN")}</span>
                      {expanded ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
                    </Link>
                    {expanded && (
                      <div className="xp-partner-nav-children">
                        {children.map((child) => (
                          <Link
                            key={child.key}
                            to="/dashboard"
                            search={group.key === "bookings" ? { view: "bookings", bookingType: child.bookingType } : { view: group.key as "events" | "experiences" }}
                            aria-current={group.key === "bookings" && activeView === "bookings" && searchBookingType === child.bookingType ? "page" : undefined}
                            className="xp-partner-nav-child"
                          >
                            <child.icon className="size-5 shrink-0" strokeWidth={1.8} />
                            <span>{child.label}</span>
                            {(child.key === "table-reservations" || child.key === "vehicle-bookings") && (child.pendingCount ?? 0) > 0
                              ? <span className="xp-partner-nav-pending">{child.pendingCount} Pending ({child.count})</span>
                              : <span className="xp-partner-nav-count">{child.count}</span>}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="xp-partner-sidebar-divider" />
              <Link to="/dashboard" search={{ view: "notifications" }} aria-current={activeView === "notifications" ? "page" : undefined} className="xp-partner-nav-link">
                <Bell className="size-5 shrink-0" strokeWidth={1.8} /><span>Notifications</span>
                <span className="xp-partner-nav-count">{unreadNotifications}</span>
              </Link>
              <Link to="/qr-scan" className="xp-partner-nav-link"><QrCode className="size-5 shrink-0" strokeWidth={1.8} /><span>Scan QR Tickets</span></Link>
              <Link to="/reservation-setup" search={{}} className="xp-partner-nav-link"><Settings2 className="size-5 shrink-0" strokeWidth={1.8} /><span>Reservation Setup</span></Link>
            </nav>
            <div className="xp-partner-sidebar-footer">
              <div className="xp-partner-sidebar-status"><div className="xp-partner-online-dot" /><span>Connected to<br />Xplore Pondy</span></div>
              {loggedIn && (
                <button
                  type="button"
                  onClick={() => {
                    useSession.getState().clearSession();
                    if (authEnabled) void signOut().catch(() => { window.location.href = "/login"; });
                    else window.location.href = "/login";
                  }}
                  className="xp-partner-sidebar-signout"
                >
                  <LogOut className="size-5 shrink-0" /><span>Sign out</span>
                </button>
              )}
            </div>
          </aside>

          <main className="xp-partner-main">
            <div className="xp-partner-page-heading">
              <div><div className="xp-partner-eyebrow">PARTNER WORKSPACE</div><h1>{activeView === "overview" ? "Welcome back" : activeView === "admin-listings" ? "Administrator — All Listings" : activeView === "admin-claims" ? "Listing Claims" : activeView === "admin-events" ? "Event Approvals" : activeView === "listings" ? "My Listings" : activeView === "statistics" ? "Statistics" : activeView === "status" ? "My Status" : activeView === "rentals" ? "Rental Vehicles" : activeView === "ads" ? "XP Ads" : activeView === "events" ? "Events" : activeView === "experiences" ? "Experiences" : activeView === "bookings" ? "Bookings & Reservations" : "Notifications"}</h1><p>{email ? `Signed in as ${email}` : "Manage your business across Xplore Pondy."}</p></div>
              <div className="xp-partner-page-actions"><span className="xp-partner-date">{new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span><Button variant="outline" size="sm" disabled={refreshing} onClick={() => { setRefreshing(true); if (view === "statistics" && isAdministrator) { setAdminAllListings([]); setAdminAllListingsLoaded(false); setAdminAllListingsError(""); } setRefreshKey((key) => key + 1); toast.success("Refreshing dashboard data…"); window.setTimeout(() => setRefreshing(false), 900); }}><LoaderCircle className={`mr-2 size-4 ${refreshing ? "animate-spin" : ""}`} />{refreshing ? "Refreshing…" : "Refresh data"}</Button></div>
            </div>

            {isAdministrator && (view === "admin-listings" || view === "admin-claims" || view === "admin-events") && (
              <nav aria-label="Admin listing pages" className="mt-5 flex flex-wrap gap-2 border-b border-border/70 pb-3">
                <Link to="/dashboard" search={{ view: "admin-listings" }} aria-current={view === "admin-listings" ? "page" : undefined} className={"rounded-xl px-4 py-2 text-sm font-medium transition " + (view === "admin-listings" ? "bg-primary text-primary-foreground" : "border border-border/70 text-muted-foreground hover:bg-muted")}>All Listings</Link>
                <Link to="/dashboard" search={{ view: "admin-claims" }} aria-current={view === "admin-claims" ? "page" : undefined} className={"rounded-xl px-4 py-2 text-sm font-medium transition " + (view === "admin-claims" ? "bg-primary text-primary-foreground" : "border border-border/70 text-muted-foreground hover:bg-muted")}>Listing Claims</Link>
                <Link to="/dashboard" search={{ view: "admin-events" }} aria-current={view === "admin-events" ? "page" : undefined} className={"rounded-xl px-4 py-2 text-sm font-medium transition " + (view === "admin-events" ? "bg-primary text-primary-foreground" : "border border-border/70 text-muted-foreground hover:bg-muted")}>Event Approvals <span className="ml-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs">{adminEventSubmissions.filter(isPendingAdminEventReview).length}</span></Link>
              </nav>
            )}

            {view === "admin-events" && isAdministrator && (
              <section className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h2 className="font-display text-xl font-semibold">All events</h2><p className="mt-1 text-sm text-muted-foreground">Manage events across every partner account and administrator. Review pending submissions and control ticket booking for each event.</p></div>
                  <Button variant="outline" size="sm" disabled={adminEventSubmissionsLoading} onClick={() => setRefreshKey((key) => key + 1)}><LoaderCircle className={`mr-2 size-4 ${adminEventSubmissionsLoading ? "animate-spin" : ""}`} />Refresh queue</Button>
                </div>
                {adminEventSubmissionsError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{adminEventSubmissionsError}</p>}
                {adminEventSubmissionsLoading ? <p className="text-sm text-muted-foreground">Loading all events…</p> : adminEventSubmissions.length === 0 ? <div className="xp-partner-empty"><CalendarDays className="size-6" /><span>No events have been created yet.</span></div> : [...adminEventSubmissions].sort((a, b) => Number(isPendingAdminEventReview(b)) - Number(isPendingAdminEventReview(a)) || new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()).map((event) => (
                  <article key={event.id} className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{event.title}</h3><span className={"rounded-full px-2.5 py-1 text-xs font-semibold " + (event.status === "pending" ? "bg-amber-500/10 text-amber-700" : event.status === "publish" ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground")}>{event.review_status === "revision_missing" ? "Update needs resubmission" : event.review_status === "pending_update" || (event.revision_type === "update" && isPendingAdminEventReview(event)) ? "Update awaiting approval" : event.status === "publish" ? "Published" : event.status === "pending" ? "Pending review" : event.status === "future" ? "Scheduled" : event.status === "private" ? "Private" : "Draft"}</span></div><p className="mt-1 text-xs text-muted-foreground">Submitted by {event.author_name || "Partner"}{event.author_email ? ` · ${event.author_email}` : ""}{event.created_at ? ` · ${formatDisplayDateTime(event.created_at)}` : ""}</p></div>
                      <span className="text-xs text-muted-foreground">Event #{event.id}</span>
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                      <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Event date</p>
                        <p className="mt-1 text-sm font-semibold">{event.start_datetime ? new Date(event.start_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not specified"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{event.end_datetime ? `Ends ${new Date(event.end_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : "Date to be confirmed"}</p>
                      </div>
                      <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Start time</p>
                        <p className="mt-1 text-sm font-semibold">{event.start_datetime ? new Date(event.start_datetime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }) : "Not specified"}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{event.end_datetime ? `Ends ${new Date(event.end_datetime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}` : "End time not specified"}</p>
                      </div>
                      <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Event venue</p>
                        <p className="mt-1 text-sm font-semibold">{event.venue_name || "Not specified"}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{event.venue_address || "Venue address not provided"}</p>
                      </div>
                      <div className="rounded-xl border border-border/70 bg-background/50 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Organizer contact</p>
                        <p className="mt-1 truncate text-sm font-semibold">{event.organizer_phone || "Phone not provided"}</p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{event.organizer_email || event.author_email || "Email not provided"}</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-background/60 px-3 py-1.5 text-xs text-muted-foreground">{event.event_mode || "Event mode not set"}</span>
                      <span className="rounded-full bg-background/60 px-3 py-1.5 text-xs text-muted-foreground">{event.ticketing_mode || "Ticketing not set"}</span>
                      {(event.capacity ?? 0) > 0 && <span className="rounded-full bg-background/60 px-3 py-1.5 text-xs text-muted-foreground">Capacity: {event.capacity}</span>}
                    </div>
                    {(event.ticket_types?.length ?? 0) > 0 && <div className="mt-3 rounded-xl border border-border/70 bg-background/40 p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Ticket options</p><span className="text-xs text-muted-foreground">{event.ticket_types.length} ticket type{event.ticket_types.length === 1 ? "" : "s"}</span></div>
                      <div className="flex flex-wrap gap-2">{event.ticket_types.slice(0, 4).map((ticket, index) => <span key={ticket.name + index} className="rounded-lg border border-border/70 bg-card px-3 py-2 text-xs"><strong>{ticket.name}</strong><span className="ml-2 text-muted-foreground">{ticket.price > 0 ? `₹${ticket.price.toLocaleString("en-IN")}` : "Free"}</span></span>)}{event.ticket_types.length > 4 && <span className="self-center text-xs text-muted-foreground">+{event.ticket_types.length - 4} more</span>}</div>
                    </div>}
                    {event.description && <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.description.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()}</p>}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
                      <Button type="button" size="sm" variant="outline" onClick={() => setExpandedAdminEventId((current) => current === event.id ? null : event.id)}>
                        {expandedAdminEventId === event.id ? <><ChevronUp className="mr-1 size-4" />Hide event details</> : <><ChevronDown className="mr-1 size-4" />View full event details</>}
                      </Button>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => setPreviewAdminEventId(event.id)}>Preview event <ExternalLink className="ml-1 size-3.5" /></Button>
                        {event.edit_url && <Button asChild size="sm" variant="outline"><a href={event.edit_url} target="_blank" rel="noreferrer">Edit in WordPress <ExternalLink className="ml-1 size-3.5" /></a></Button>}
                      </div>
                    </div>
                    {expandedAdminEventId === event.id && (
                      <div className="mt-3 space-y-5 rounded-xl border border-border/60 bg-background/70 p-4">
                        {event.cover_image && <img src={event.cover_image} alt={event.title} className="max-h-80 w-full rounded-lg object-cover" />}
                        <div><h4 className="mb-2 text-sm font-semibold">Full event description</h4><div className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.description.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim() || "No description provided."}</div></div>
                        {event.gallery_images?.length > 0 && <div><h4 className="mb-2 text-sm font-semibold">Event gallery</h4><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{event.gallery_images.map((image, index) => <img key={image + index} src={image} alt={`${event.title} gallery ${index + 1}`} className="aspect-[4/3] w-full rounded-lg object-cover" />)}</div></div>}
                        <div className="grid gap-4 text-sm sm:grid-cols-2">
                          <div><h4 className="mb-2 font-semibold">Event information</h4><dl className="space-y-1 text-muted-foreground"><div><dt className="inline font-medium text-foreground">Mode: </dt><dd className="inline">{event.event_mode || "Not specified"}</dd></div><div><dt className="inline font-medium text-foreground">Ticketing: </dt><dd className="inline">{event.ticketing_mode || "Not specified"}</dd></div><div><dt className="inline font-medium text-foreground">Event type: </dt><dd className="inline">{event.event_types?.length ? event.event_types.join(", ") : "Not assigned"}</dd></div><div><dt className="inline font-medium text-foreground">Capacity: </dt><dd className="inline">{event.capacity || "Not specified"}</dd></div><div><dt className="inline font-medium text-foreground">Venue: </dt><dd className="inline">{event.venue_name || "Not specified"}{event.venue_address ? ` · ${event.venue_address}` : ""}</dd></div></dl></div>
                          <div><h4 className="mb-2 font-semibold">Organizer details</h4><dl className="space-y-1 text-muted-foreground"><div><dt className="inline font-medium text-foreground">Name: </dt><dd className="inline">{event.organizer_name || "Not provided"}</dd></div><div><dt className="inline font-medium text-foreground">Email: </dt><dd className="inline">{event.organizer_email || "Not provided"}</dd></div><div><dt className="inline font-medium text-foreground">Phone: </dt><dd className="inline">{event.organizer_phone || "Not provided"}</dd></div></dl></div>
                        </div>
                        <div><h4 className="mb-2 text-sm font-semibold">External booking sites</h4>{event.booking_sites?.length ? <div className="flex flex-wrap gap-3">{event.booking_sites.map((site) => <a key={site.name + site.url} href={site.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-sm hover:border-primary"><img src={site.logo_url} alt="" className="size-7 rounded object-contain" /><span>{site.name}</span><ExternalLink className="size-3.5" /></a>)}</div> : <p className="text-sm text-muted-foreground">No external booking sites supplied.</p>}</div>
                        <div><h4 className="mb-2 text-sm font-semibold">Ticket types</h4>{event.ticket_types?.length ? <div className="overflow-x-auto rounded-lg border border-border/60"><table className="w-full text-left text-sm"><thead className="bg-muted/60"><tr><th className="p-2">Ticket</th><th className="p-2">Price</th><th className="p-2">Quantity</th><th className="p-2">Per order</th></tr></thead><tbody>{event.ticket_types.map((ticket, index) => <tr key={ticket.name + index} className="border-t border-border/50"><td className="p-2">{ticket.name}</td><td className="p-2">{ticket.price > 0 ? `₹${ticket.price.toLocaleString("en-IN")}` : "Free"}</td><td className="p-2">{ticket.quantity}</td><td className="p-2">{ticket.min_per_order}–{ticket.max_per_order}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">No ticket types supplied.</p>}</div>
                        <div className="rounded-xl border border-border/70 p-3">
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h4 className="text-sm font-semibold">Event type taxonomy</h4><span className="text-xs text-muted-foreground">Administrator assignment</span></div>
                          {adminEventTypeOptions.length ? <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{adminEventTypeOptions.map((eventType) => <label key={eventType.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 rounded border-input accent-primary" checked={(event.event_type_ids ?? []).includes(eventType.id)} onChange={(e) => setAdminEventSubmissions((items) => items.map((item) => item.id === event.id ? { ...item, event_type_ids: e.target.checked ? [...(item.event_type_ids ?? []), eventType.id] : (item.event_type_ids ?? []).filter((id) => id !== eventType.id) } : item))} /><span>{eventType.parent ? "↳ " : ""}{eventType.name}</span></label>)}</div> : <p className="text-sm text-muted-foreground">No event types are configured in WordPress.</p>}
                          <div className="mt-3 flex justify-end"><Button size="sm" variant="outline" disabled={updatingAdminEventTypesId === event.id || !adminEventTypeOptions.length} onClick={async () => { setUpdatingAdminEventTypesId(event.id); try { const result = await updateAdminEventTypes({ data: { id: event.id, email, identityToken: identityToken ?? undefined, event_type_ids: event.event_type_ids ?? [] } }); setAdminEventSubmissions((items) => items.map((item) => item.id === event.id ? { ...item, event_type_ids: result.event_type_ids, event_types: result.event_types } : item)); toast.success(result.message || "Event types updated."); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not update event types."); } finally { setUpdatingAdminEventTypesId(null); } }}>{updatingAdminEventTypesId === event.id ? "Saving…" : "Save event types"}</Button></div>
                        </div>
                        {event.things_to_know && <div><h4 className="mb-2 text-sm font-semibold">Things to know</h4><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.things_to_know}</p></div>}
                        {event.terms_and_conditions && <div><h4 className="mb-2 text-sm font-semibold">Terms & conditions</h4><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.terms_and_conditions}</p></div>}
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold">Ticket booking</span>
                        <button type="button" role="switch" aria-checked={event.booking_enabled} aria-label={`${event.booking_enabled ? "Disable" : "Enable"} booking for ${event.title}`} disabled={updatingEventBookingId === event.id} onClick={async () => { const enabled = !event.booking_enabled; setUpdatingEventBookingId(event.id); try { const result = await updateAdminEventBooking({ data: { id: event.id, email, identityToken: identityToken ?? undefined, enabled } }); setAdminEventSubmissions((items) => items.map((item) => item.id === event.id ? { ...item, booking_enabled: result.booking_enabled } : item)); toast.success(result.message || (enabled ? "Booking enabled." : "Booking disabled.")); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not update booking settings."); } finally { setUpdatingEventBookingId(null); } }} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 ${event.booking_enabled ? "bg-primary" : "bg-muted-foreground/40"}`}>
                          <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${event.booking_enabled ? "translate-x-6" : "translate-x-1"}`} />
                        </button>
                        <span className={`text-xs font-semibold ${event.booking_enabled ? "text-emerald-600" : "text-muted-foreground"}`}>{updatingEventBookingId === event.id ? "Saving…" : event.booking_enabled ? "ON" : "OFF"}</span>
                      </div>
                      {isPendingAdminEventReview(event) && <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button size="sm" variant="outline" disabled={moderatingEventId === event.id} onClick={async () => { setModeratingEventId(event.id); try { const result = await moderateEventSubmission({ data: { id: event.id, email, identityToken: identityToken ?? undefined, decision: "reject" } }); setAdminEventSubmissions((items) => items.map((item) => item.id === event.id ? { ...item, status: result.status, published_status: result.status, review_status: result.review_status, revision_type: "new" } : item)); toast.success(result.message || "Event returned to draft."); setRefreshKey((key) => key + 1); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not reject this event."); } finally { setModeratingEventId(null); } }}>Reject</Button>
                        <Button size="sm" disabled={moderatingEventId === event.id} onClick={async () => { setModeratingEventId(event.id); try { const result = await moderateEventSubmission({ data: { id: event.id, email, identityToken: identityToken ?? undefined, decision: "approve" } }); setAdminEventSubmissions((items) => items.map((item) => item.id === event.id ? { ...item, status: result.status, published_status: result.status, review_status: result.review_status, revision_type: "new" } : item)); toast.success(result.message || "Event approved and published."); setRefreshKey((key) => key + 1); } catch (reason) { toast.error(reason instanceof Error ? reason.message : "Could not approve this event."); } finally { setModeratingEventId(null); } }}>{moderatingEventId === event.id ? "Saving…" : "Approve & publish"}</Button>
                      </div>}
                    </div>
                  </article>
                ))}
                {previewAdminEventId !== null && (() => {
                  const previewEvent = adminEventSubmissions.find((item) => item.id === previewAdminEventId);
                  if (!previewEvent) return null;
                  return (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPreviewAdminEventId(null); }}>
                      <section role="dialog" aria-modal="true" aria-labelledby="admin-event-preview-title" className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-background shadow-2xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-background/95 px-5 py-4 backdrop-blur">
                          <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Partner Portal · Draft preview</p><h2 id="admin-event-preview-title" className="font-display text-xl font-semibold">{previewEvent.title}</h2></div>
                          <Button type="button" size="icon" variant="outline" aria-label="Close event preview" onClick={() => setPreviewAdminEventId(null)}><X className="size-4" /></Button>
                        </div>
                        <div className="space-y-6 p-5 sm:p-7">
                          {previewEvent.cover_image && <img src={previewEvent.cover_image} alt={previewEvent.title} className="max-h-[420px] w-full rounded-xl object-cover" />}
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-border/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date & time</p><p className="mt-2 text-sm font-medium">{previewEvent.start_datetime || "Date not specified"}</p>{previewEvent.end_datetime && <p className="text-sm text-muted-foreground">Until {previewEvent.end_datetime}</p>}</div>
                            <div className="rounded-xl border border-border/70 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Venue</p><p className="mt-2 text-sm font-medium">{previewEvent.venue_name || "Venue not specified"}</p>{previewEvent.venue_address && <p className="text-sm text-muted-foreground">{previewEvent.venue_address}</p>}</div>
                          </div>
                          <div><h3 className="mb-2 font-display text-lg font-semibold">About this event</h3><div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: previewEvent.description || "<p>No description provided.</p>" }} /></div>
                          {previewEvent.gallery_images?.length > 0 && <div><h3 className="mb-3 font-display text-lg font-semibold">Event gallery</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{previewEvent.gallery_images.map((image, index) => <img key={image + index} src={image} alt={`${previewEvent.title} gallery ${index + 1}`} className="aspect-[4/3] w-full rounded-lg object-cover" />)}</div></div>}
                          <div className="grid gap-5 sm:grid-cols-2">
                            <div><h3 className="mb-2 font-display text-lg font-semibold">Event details</h3><dl className="space-y-2 text-sm"><div><dt className="text-muted-foreground">Event mode</dt><dd className="font-medium">{previewEvent.event_mode || "Not specified"}</dd></div><div><dt className="text-muted-foreground">Ticketing</dt><dd className="font-medium">{previewEvent.ticketing_mode || "Not specified"}</dd></div><div><dt className="text-muted-foreground">Capacity</dt><dd className="font-medium">{previewEvent.capacity || "Not specified"}</dd></div></dl></div>
                            <div><h3 className="mb-2 font-display text-lg font-semibold">Organizer</h3><dl className="space-y-2 text-sm"><div><dt className="text-muted-foreground">Name</dt><dd className="font-medium">{previewEvent.organizer_name || "Not provided"}</dd></div><div><dt className="text-muted-foreground">Email</dt><dd className="font-medium">{previewEvent.organizer_email || "Not provided"}</dd></div><div><dt className="text-muted-foreground">Phone</dt><dd className="font-medium">{previewEvent.organizer_phone || "Not provided"}</dd></div></dl></div>
                          </div>
                          <div><h3 className="mb-3 font-display text-lg font-semibold">Tickets</h3>{previewEvent.ticket_types?.length ? <div className="overflow-x-auto rounded-xl border border-border/70"><table className="w-full text-left text-sm"><thead className="bg-muted/60"><tr><th className="p-3">Ticket</th><th className="p-3">Price</th><th className="p-3">Available</th><th className="p-3">Per order</th></tr></thead><tbody>{previewEvent.ticket_types.map((ticket, index) => <tr key={ticket.name + index} className="border-t border-border/50"><td className="p-3 font-medium">{ticket.name}</td><td className="p-3">{ticket.price > 0 ? `₹${ticket.price.toLocaleString("en-IN")}` : "Free"}</td><td className="p-3">{ticket.quantity}</td><td className="p-3">{ticket.min_per_order}–{ticket.max_per_order}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted-foreground">No ticket types supplied.</p>}</div>
                          {previewEvent.things_to_know && <div><h3 className="mb-2 font-display text-lg font-semibold">Things to know</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{previewEvent.things_to_know}</p></div>}
                          {previewEvent.terms_and_conditions && <div><h3 className="mb-2 font-display text-lg font-semibold">Terms & conditions</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{previewEvent.terms_and_conditions}</p></div>}
                        </div>
                      </section>
                    </div>
                  );
                })()}
              </section>
            )}

            {view === "admin-claims" && isAdministrator && (
              <section className="mt-5">
                <ListingClaimsManager email={email} identityToken={identityToken ?? undefined} />
              </section>
            )}

            {activeView === "overview" && (
              <>
                <section className="xp-partner-welcome-strip">
                  
                  <div className="xp-partner-welcome-copy"><span className="xp-partner-welcome-tag">Xplore Pondy Partner</span><h2>Your business, beautifully managed.</h2><p>Keep your listings fresh, track customer activity and stay on top of new bookings.</p></div>
                </section>

                <section className="xp-partner-stats-grid" aria-label="Partner account summary">
                  {[
                    { label: "My Listings", view: "listings" as const, value: visibleOwnerListings.length || dashboard?.listings.length || 0, note: "Business profiles", icon: Store, color: "cyan" },
                    { label: "Active Events", view: "events" as const, value: events.filter((item) => item.status === "publish").length, note: `${events.length} total events`, icon: CalendarDays, color: "blue" },
                    { label: "Experiences", view: "experiences" as const, value: experiences.length, note: "Activities & tours", icon: Ticket, color: "amber" },
                    { label: "Total Bookings", view: "bookings" as const, value: totalBookings, note: `${pendingBookings} need attention`, icon: ClipboardList, color: "green" },
                  ].map((stat) => <Link to="/dashboard" search={{ view: stat.view }} className="xp-partner-stat-card transition hover:-translate-y-0.5 hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" key={stat.label} aria-label={`Open ${stat.label}`}><div className={`xp-partner-stat-icon ${stat.color}`}><stat.icon className="size-5" /></div><span className="xp-partner-stat-label">{stat.label}</span><strong>{loading || eventsLoading || experiencesLoading ? "…" : stat.value}</strong><span className="xp-partner-stat-note">{stat.note}</span></Link>)}
                </section>

                <section className="mt-5 rounded-2xl border border-border/70 bg-card p-4 sm:p-5" aria-label="Content views analytics">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h2 className="text-lg font-bold">Content views</h2><p className="mt-1 text-sm text-muted-foreground">Detail-page views for content you own across Xplore Pondy.</p></div>
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">All-time totals</span><Link to="/dashboard" search={{ view: "statistics" }} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted">Detailed statistics <ArrowLeft className="size-3.5 rotate-180" /></Link></div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {[
                      { label: "Listing views", site: visibleOwnerListings.reduce((sum, item) => sum + (item.siteViewCount ?? 0), 0), app: visibleOwnerListings.reduce((sum, item) => sum + (item.appViewCount ?? 0), 0), icon: Store },
                      { label: "Event views", site: events.reduce((sum, item) => sum + (item.site_view_count ?? 0), 0), app: events.reduce((sum, item) => sum + (item.app_view_count ?? item.view_count ?? 0), 0), icon: CalendarDays },
                      { label: "Experience views", site: experiences.reduce((sum, item) => sum + (item.site_view_count ?? 0), 0), app: experiences.reduce((sum, item) => sum + (item.app_view_count ?? item.view_count ?? 0), 0), icon: Ticket },
                    ].map((item) => <article key={item.label} className="rounded-xl border border-border/70 bg-background p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold"><item.icon className="size-4 text-primary" />{item.label}</div>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div><p className="text-[11px] leading-4 text-muted-foreground">xplorepondy.com</p><p className="mt-1 text-2xl font-bold tabular-nums">{item.site.toLocaleString("en-IN")}</p></div>
                        <div><p className="text-[11px] leading-4 text-muted-foreground">app.xplorepondy.com</p><p className="mt-1 text-2xl font-bold tabular-nums">{item.app.toLocaleString("en-IN")}</p></div>
                      </div>
                    </article>)}
                  </div>
                  <div className="mt-4 border-t border-border/70 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Your listings</h3><span className="text-xs text-muted-foreground">{visibleOwnerListings.length} listings</span></div><label className="flex items-center gap-2 text-xs text-muted-foreground">Sort by <select aria-label="Sort listings by views" value={ownerViewsSort} onChange={(event) => { setOwnerViewsSort(event.target.value as typeof ownerViewsSort); setOwnerViewsPage(1); }} className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"><option value="total-desc">Most total views</option><option value="site-desc">Most website views</option><option value="app-desc">Most app views</option><option value="name-asc">Listing name A–Z</option></select></label></div>
                    {isAdministrator && adminListingsLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading all administrator listings…</p> : isAdministrator && adminListingsError ? <p role="alert" className="mt-3 rounded-lg border border-destructive/40 p-3 text-sm text-destructive">Administrator listing catalogue failed to load: {adminListingsError}. The dashboard will not substitute the partner-only 100-listing result.</p> : ownerContentLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading listing views…</p> : ownerContentError ? <p className="mt-3 text-sm text-destructive">Listing views are unavailable: {ownerContentError}</p> : visibleOwnerListings.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">{isAdministrator ? "No administrator listings returned by WordPress yet." : "No owner listings found."}</p> : <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[580px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2 font-semibold">Listing</th><th className="px-3 py-2 font-semibold">xplorepondy.com</th><th className="px-3 py-2 font-semibold">app.xplorepondy.com</th><th className="px-3 py-2 font-semibold">Total</th></tr></thead><tbody>{paginatedOwnerListings.map((item) => <tr key={item.wpId ?? item.id ?? item.slug} className="border-t border-border/70"><td className="max-w-[260px] px-3 py-3"><div className="truncate font-medium">{item.title}</div>{item.slug && <a href={`https://app.xplorepondy.com/place/${encodeURIComponent(item.slug)}`} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">View in app ↗</a>}</td><td className="px-3 py-3 tabular-nums">{(item.siteViewCount ?? 0).toLocaleString("en-IN")}</td><td className="px-3 py-3 tabular-nums">{(item.appViewCount ?? 0).toLocaleString("en-IN")}</td><td className="px-3 py-3 font-semibold tabular-nums">{((item.siteViewCount ?? 0) + (item.appViewCount ?? 0)).toLocaleString("en-IN")}</td></tr>)}</tbody></table>{visibleOwnerListings.length > 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground"><span>Showing {(ownerViewsPage - 1) * OWNER_VIEWS_PAGE_SIZE + 1}–{Math.min(ownerViewsPage * OWNER_VIEWS_PAGE_SIZE, sortedOwnerListings.length)} of {sortedOwnerListings.length} listings</span><div className="flex items-center gap-2"><button type="button" disabled={ownerViewsPage <= 1} onClick={() => setOwnerViewsPage((page) => Math.max(1, page - 1))} className="rounded-lg border border-border px-3 py-2 text-foreground disabled:cursor-not-allowed disabled:opacity-40">Previous</button><span>Page {ownerViewsPage} of {ownerViewsPageCount}</span><button type="button" disabled={ownerViewsPage >= ownerViewsPageCount} onClick={() => setOwnerViewsPage((page) => Math.min(ownerViewsPageCount, page + 1))} className="rounded-lg border border-border px-3 py-2 text-foreground disabled:cursor-not-allowed disabled:opacity-40">Next</button></div></div>}</div>}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Views are cumulative. Website and app totals use their respective counters. Event and experience site-specific counts display as 0 until the WordPress owner API returns that source counter.</p>
                </section>

                <section className="xp-partner-content-grid">
                  <article className="xp-partner-panel xp-partner-bookings-panel">
                    <div className="xp-partner-panel-header"><div><h2>Booking activity</h2><p>Current reservations and customer requests</p></div><Link to="/dashboard" search={{ view: "bookings" }} className="xp-partner-text-link">View all <ArrowLeft className="size-3.5 rotate-180" /></Link></div>
                    <div className="xp-partner-booking-summary">
                      <Link to="/dashboard" search={{ view: "bookings", bookingType: "table" }}><span className="xp-partner-booking-summary-icon"><CalendarDays /></span><span><strong>Table reservations</strong><small>Guest seating requests</small></span><b>{dashboard?.reservations.length ?? 0}</b></Link>
                      <Link to="/dashboard" search={{ view: "bookings", bookingType: "events" }}><span className="xp-partner-booking-summary-icon blue"><CalendarDays /></span><span><strong>Event bookings</strong><small>Ticket registrations</small></span><b>{eventBookings.length}</b></Link>
                      <Link to="/dashboard" search={{ view: "bookings", bookingType: "experiences" }}><span className="xp-partner-booking-summary-icon amber"><Ticket /></span><span><strong>Experience requests</strong><small>Activities & tours</small></span><b>{experienceBookings.length}</b></Link>
                    </div>
                    <div className="xp-partner-panel-footer"><span><strong>{pendingBookings}</strong> booking items may need a response.</span><Link to="/dashboard" search={{ view: "bookings" }} className="xp-partner-text-link">Manage bookings <ArrowLeft className="size-3.5 rotate-180" /></Link></div>
                  </article>

                  <article className="xp-partner-panel xp-partner-quick-actions">
                    <div className="xp-partner-panel-header"><div><h2>Quick actions</h2><p>Jump straight into common tasks</p></div></div>
                    <div className="xp-partner-quick-grid">
                      <Link to="/my-listings"><span className="quick-icon teal"><Store /></span><strong>Manage listings</strong><small>Edit details & photos</small></Link>
                      <Link to="/submit-event"><span className="quick-icon violet"><CalendarDays /></span><strong>Create event</strong><small>Promote what’s on</small></Link>
                      <Link to="/submit-experiences" search={{}}><span className="quick-icon orange"><Ticket /></span><strong>Add experience</strong><small>Publish an activity</small></Link>
                      <Link to="/dashboard" search={{ view: "listings" }}><span className="quick-icon green"><Settings2 /></span><strong>Table reservations</strong><small>Setup availability</small></Link>
                    </div>
                  </article>
                </section>

                <section className="mt-5 overflow-hidden rounded-2xl border border-border/80 bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                    <div><h2 className="text-lg font-bold">Recent bookings</h2><p className="mt-1 text-sm text-muted-foreground">Latest guest activity across your business</p></div>
                    <Link to="/dashboard" search={{ view: "bookings" }} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">View all bookings <ArrowLeft className="size-3.5 rotate-180" /></Link>
                  </div>
                  {loading ? (
                    <div className="flex items-center gap-2 px-5 py-8 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Loading recent bookings…</div>
                  ) : (dashboard?.reservations.length ?? 0) === 0 ? (
                    <div className="px-5 py-8 text-sm text-muted-foreground">No table reservations yet. New guest bookings will appear here.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[690px] border-collapse text-left">
                        <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                          <tr><th className="px-5 py-3 font-semibold">Guest</th><th className="px-5 py-3 font-semibold">Service</th><th className="px-5 py-3 font-semibold">Date</th><th className="px-5 py-3 font-semibold">Guests</th><th className="px-5 py-3 font-semibold">Status</th></tr>
                        </thead>
                        <tbody>
                          {[...(dashboard?.reservations ?? [])].sort((a, b) => new Date(`${b.reservationDate}T${b.startTime || "00:00"}`).getTime() - new Date(`${a.reservationDate}T${a.startTime || "00:00"}`).getTime()).slice(0, 5).map((reservation) => {
                            const service = dashboard?.listings.find((item) => item.id === reservation.listingId)?.title ?? `Listing #${reservation.listingId}`;
                            const dateLabel = reservation.reservationDate ? new Date(`${reservation.reservationDate}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Date not set";
                            const status = String(reservation.status || "pending").replace(/[_-]/g, " ");
                            const statusClass = /confirm/.test(status) ? "bg-emerald-500/10 text-emerald-600" : /cancel/.test(status) ? "bg-red-500/10 text-red-600" : /complete|check.?in/.test(status) ? "bg-sky-500/10 text-sky-600" : "bg-amber-500/15 text-amber-700";
                            return <tr key={reservation.id} className="border-t border-border/70 text-sm">
                              <td className="px-5 py-3.5"><div className="font-semibold">{reservation.guestName || "Guest"}</div></td>
                              <td className="max-w-[260px] px-5 py-3.5"><span className="block truncate">{service}</span></td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-xs text-muted-foreground">{dateLabel}, {reservation.startTime ? formatReservationTime(reservation.startTime) : "Time not set"}</td>
                              <td className="px-5 py-3.5">{reservation.guests}</td>
                              <td className="px-5 py-3.5"><span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClass}`}>{status}</span></td>
                            </tr>;
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="xp-partner-content-grid secondary">
                  <article className="xp-partner-panel">
                    <div className="xp-partner-panel-header"><div><h2>Latest notifications</h2><p>Updates from your partner account</p></div><Link to="/dashboard" search={{ view: "notifications" }} className="xp-partner-text-link">View inbox <ArrowLeft className="size-3.5 rotate-180" /></Link></div>
                    {ownerNotificationsLoading ? <div className="xp-partner-empty"><LoaderCircle className="size-5 animate-spin" />Loading notifications…</div> : ownerNotificationsError ? <p role="alert" className="xp-partner-error">{ownerNotificationsError}</p> : totalNotifications === 0 ? <div className="xp-partner-empty"><Bell className="size-5" /><span>You’re all caught up. New booking alerts will appear here.</span></div> : <div className="xp-partner-notice-list">
                      {[...ownerClaimNotifications.map((item) => ({ key: `owner-claim-${item.id}`, title: item.status === "approved" ? "Listing claim approved" : "Listing claim rejected", body: `Your claim for ${item.listing_title} was ${item.status}.`, date: item.created_at, unread: !item.read_at, target: { view: "notifications" as const } })), ...adminClaimNotifications.map((item) => ({ key: `claim-${item.id}`, title: "New listing claim", body: `${item.listing_title} · ${item.first_name} ${item.last_name}`.trim(), date: item.created_at, unread: !item.read_at, target: { view: "admin-claims" as const } })), ...ownerEventNotifications.map((item) => ({ key: `event-${item.id}`, title: item.title, body: item.body, date: item.created_at, unread: !item.read_at, target: { view: "bookings" as const, bookingType: "events" as const, bookingId: Number(item.booking_id) || undefined } })), ...ownerNotifications.map((item) => ({ key: `notice-${item.id}`, title: item.title, body: item.body, date: item.created_at, unread: !item.read_at, target: { view: "notifications" as const } }))].slice(0, 4).map((item) => <Link key={item.key} to="/dashboard" search={item.target} onClick={() => { if (item.unread) void markPartnerNotificationRead(item.key); }} className="xp-partner-notice"><span className={`xp-partner-notice-icon ${item.unread ? "unread" : ""}`}><Bell className="size-4" /></span><span className="min-w-0 flex-1"><strong>{item.title}</strong><span>{item.body}</span><small>{formatDisplayDateTime(item.date)}</small></span>{item.unread && <i aria-label="Unread" />}</Link>)}
                    </div>}
                  </article>

                  <article className="xp-partner-panel">
                    <div className="xp-partner-panel-header"><div><h2>Business health</h2><p>A few things to keep your profile working hard</p></div></div>
                    <div className="xp-partner-health"><span className="xp-partner-health-icon"><CheckCircle2 /></span><div><strong>Keep listings up to date</strong><p>Fresh photos and accurate hours help travelers choose your business.</p><Link to="/my-listings" className="xp-partner-text-link">Review listings <ArrowLeft className="size-3.5 rotate-180" /></Link></div></div>
                    <div className="xp-partner-health"><span className="xp-partner-health-icon amber"><Bell /></span><div><strong>Respond to guest requests</strong><p>{pendingBookings ? `${pendingBookings} items may need action.` : "You have no obvious pending items in the loaded booking data."}</p><Link to="/dashboard" search={{ view: "bookings" }} className="xp-partner-text-link">Open bookings <ArrowLeft className="size-3.5 rotate-180" /></Link></div></div>
                    <div className="xp-partner-health"><span className="xp-partner-health-icon blue"><Settings2 /></span><div><strong>Check table availability</strong><p>Make sure operating hours and capacity match your service.</p><Link to="/my-listings" className="xp-partner-text-link">Manage reservation settings <ArrowLeft className="size-3.5 rotate-180" /></Link></div></div>
                  </article>
                </section>
              </>
            )}

            {!isAdministrator && !hasClaimedListing && ["rentals", "ads", "moderators", "statistics"].includes(view) && (
              <ListingClaimRequired loading={listingAccessLoading} onRefresh={() => { setRefreshKey((key) => key + 1); toast.success("Checking listing claim status…"); }} />
            )}

            {view === "moderators" && hasClaimedListing && (
              <ListingModeratorsManager
                email={email}
                identityToken={identityToken ?? undefined}
                listings={visibleOwnerListings.map((item) => ({
                  id: Number(item.id ?? item.wpId),
                  wpId: Number(item.wpId ?? item.id),
                  title: item.title,
                }))}
              />
            )}

            {view === "rentals" && hasClaimedListing && (
              <RentalVehiclesManager
                email={email}
                identityToken={identityToken ?? undefined}
                isAdministrator={isAdministrator}
                listingsLoading={!isAdministrator && ownedListings.length === 0 && ownerContentLoading}
                listings={(isAdministrator ? visibleOwnerListings : ownedListings)
                  .map((item) => ({
                    id: Number(item.id ?? item.wpId),
                    title: String(item.title ?? ""),
                    url: item.url,
                  }))
                  .filter((item) => Number.isSafeInteger(item.id) && item.id > 0 && item.title.trim())}
              />
            )}

            {view === "status" && (
              <OwnerStatusManager
                email={email}
                identityToken={identityToken ?? undefined}
                listings={visibleOwnerListings.map((item) => ({
                  id: Number(item.id ?? item.wpId),
                  wpId: Number(item.wpId ?? item.id),
                  title: item.title,
                  slug: item.slug,
                }))}
              />
            )}

            {view === "statistics" && hasClaimedListing && (() => {
              const selectedListings = statisticsListingFilter === "all"
                ? sortedOwnerListings
                : sortedOwnerListings.filter((item) => String(item.wpId ?? item.id ?? item.slug) === statisticsListingFilter);
              const selectedDailyDiagnostics = selectedListings.map((item) => {
                const id = Number(item.wpId ?? item.id);
                const stats = dailyListingStats[id];
                return `${item.title} (#${id}): ${stats ? `${stats.daily_tracking_total ?? "unknown"} daily views; latest ${stats.latest_daily_date ?? "none"}` : "no record returned by WordPress"}`;
              }).join("; ");
              const totalSiteViews = selectedListings.reduce((sum, item) => sum + (item.siteViewCount ?? 0), 0);
              const totalAppViews = selectedListings.reduce((sum, item) => sum + (item.appViewCount ?? 0), 0);
              const rangeDays = statisticsTimeRange === "today" || statisticsTimeRange === "yesterday" ? 1 : statisticsTimeRange === "7" ? 7 : statisticsTimeRange === "30" ? 30 : statisticsTimeRange === "90" ? 90 : statisticsTimeRange === "year" ? 365 : 0;
              const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const rangeStart = new Date();
              rangeStart.setHours(0, 0, 0, 0);
              if (statisticsTimeRange === "yesterday") rangeStart.setDate(rangeStart.getDate() - 1);
              else if (rangeDays > 0) rangeStart.setDate(rangeStart.getDate() - (rangeDays - 1));
              const rangeEnd = new Date();
              rangeEnd.setHours(0, 0, 0, 0);
              if (statisticsTimeRange === "yesterday") rangeEnd.setDate(rangeEnd.getDate() - 1);
              const rangeStartKey = dateKey(rangeStart);
              const rangeEndKey = dateKey(rangeEnd);
              const getListingRangeViews = (item: typeof selectedListings[number]) => {
                const id = Number(item.wpId ?? item.id);
                const daily = dailyListingStats[id]?.daily_app_views ?? {};
                if (statisticsTimeRange === "all") return Number(item.appViewCount ?? dailyListingStats[id]?.app_views ?? 0);
                return Object.entries(daily).reduce((sum, [day, row]) => day >= rangeStartKey && day <= rangeEndKey ? sum + row.app_views : sum, 0);
              };
              const getListingRangeSiteViews = (item: typeof selectedListings[number]) => {
                const id = Number(item.wpId ?? item.id);
                const daily = dailyListingStats[id]?.daily_site_views ?? {};
                if (statisticsTimeRange === "all") return Number(item.siteViewCount ?? 0);
                return Object.entries(daily).reduce((sum, [day, row]) => day >= rangeStartKey && day <= rangeEndKey ? sum + row.site_views : sum, 0);
              };
              const periodAppViews = selectedListings.reduce((sum, item) => sum + getListingRangeViews(item), 0);
              const periodSiteViews = selectedListings.reduce((sum, item) => sum + getListingRangeSiteViews(item), 0);
              const totalListingViews = statisticsTimeRange === "all" ? totalSiteViews + totalAppViews : periodSiteViews + periodAppViews;
              const selectedEvents = statisticsEventFilter === "all"
                ? events
                : events.filter((item) => String(item.id) === statisticsEventFilter);
              const getEventSiteViews = (item: EventAccountItem) => Math.max(0, Number(item.site_view_count ?? 0) || 0);
              const getEventAppViews = (item: EventAccountItem) => Math.max(0, Number(item.app_view_count ?? item.view_count ?? 0) || 0);
              const eventRangeDays = statisticsEventTimeRange === "today" || statisticsEventTimeRange === "yesterday" ? 1 : statisticsEventTimeRange === "7" ? 7 : statisticsEventTimeRange === "30" ? 30 : statisticsEventTimeRange === "90" ? 90 : statisticsEventTimeRange === "year" ? 365 : 0;
              const eventRangeStart = new Date();
              eventRangeStart.setHours(0, 0, 0, 0);
              if (statisticsEventTimeRange === "yesterday") eventRangeStart.setDate(eventRangeStart.getDate() - 1);
              else if (eventRangeDays > 0) eventRangeStart.setDate(eventRangeStart.getDate() - (eventRangeDays - 1));
              const eventRangeEnd = new Date();
              eventRangeEnd.setHours(0, 0, 0, 0);
              if (statisticsEventTimeRange === "yesterday") eventRangeEnd.setDate(eventRangeEnd.getDate() - 1);
              const eventDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const eventStartKey = eventDateKey(eventRangeStart);
              const eventEndKey = eventDateKey(eventRangeEnd);
              const getEventDailyViews = (item: EventAccountItem, source: "site" | "app") => Object.entries(item.daily_views ?? {}).reduce((sum, [day, row]) => day >= eventStartKey && day <= eventEndKey ? sum + Math.max(0, Number(row?.[source] ?? 0) || 0) : sum, 0);
              const getEventRangeSiteViews = (item: EventAccountItem) => statisticsEventTimeRange === "all" ? getEventSiteViews(item) : getEventDailyViews(item, "site");
              const getEventRangeAppViews = (item: EventAccountItem) => statisticsEventTimeRange === "all" ? getEventAppViews(item) : getEventDailyViews(item, "app");
              const getEventRangeViews = (item: EventAccountItem) => getEventRangeSiteViews(item) + getEventRangeAppViews(item);
              const getEventBookingRecords = (item: EventAccountItem) => eventBookings.filter((booking) => Number(booking.event_id) === Number(item.id)).length;
              const getEventTicketsSold = (item: EventAccountItem) => eventBookings
                .filter((booking) => Number(booking.event_id) === Number(item.id))
                .reduce((sum, booking) => sum + Math.max(0, Number(booking.quantity ?? 0) || 0), 0);
              const totalEventSiteViews = events.reduce((sum, item) => sum + getEventSiteViews(item), 0);
              const totalEventAppViews = events.reduce((sum, item) => sum + getEventAppViews(item), 0);
              const selectedEventSiteViews = selectedEvents.reduce((sum, item) => sum + getEventRangeSiteViews(item), 0);
              const selectedEventAppViews = selectedEvents.reduce((sum, item) => sum + getEventRangeAppViews(item), 0);
              const selectedEventBookingRecords = selectedEvents.reduce((sum, item) => sum + getEventBookingRecords(item), 0);
              const selectedEventTicketsSold = selectedEvents.reduce((sum, item) => sum + getEventTicketsSold(item), 0);
              const topEvents = [...selectedEvents].sort((a, b) =>
                getEventRangeViews(b) - getEventRangeViews(a)
              ).slice(0, 10);
              const maxEventViews = Math.max(1, ...topEvents.map((item) => getEventSiteViews(item) + getEventAppViews(item)));
              const totalExperienceSiteViews = experiences.reduce((sum, item) => sum + (item.site_view_count ?? 0), 0);
              const totalExperienceAppViews = experiences.reduce((sum, item) => sum + (item.app_view_count ?? item.view_count ?? 0), 0);
              const topListings = [...selectedListings]
                .sort((a, b) => statisticsTimeRange === "all"
                  ? ((b.siteViewCount ?? 0) + (b.appViewCount ?? 0)) - ((a.siteViewCount ?? 0) + (a.appViewCount ?? 0))
                  : getListingRangeViews(b) - getListingRangeViews(a))
                .slice(0, 10);
              const maxListingViews = Math.max(1, ...topListings.map((item) => statisticsTimeRange === "all" ? (item.siteViewCount ?? 0) + (item.appViewCount ?? 0) : getListingRangeViews(item)));
              const metricCards = [
                { label: "Listing views", site: totalSiteViews, app: totalAppViews, icon: Store, color: "cyan" },
                { label: "Event views", site: totalEventSiteViews, app: totalEventAppViews, icon: CalendarDays, color: "blue" },
                { label: "Experience views", site: totalExperienceSiteViews, app: totalExperienceAppViews, icon: Ticket, color: "amber" },
              ];
              return <div className="mt-5 space-y-5">
                <div className="inline-flex w-full max-w-sm rounded-xl border border-border bg-muted/40 p-1" role="tablist" aria-label="Statistics category">
                  <button type="button" role="tab" aria-selected={statisticsTab === "listings"} onClick={() => setStatisticsTab("listings")} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${statisticsTab === "listings" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Listings</button>
                  <button type="button" role="tab" aria-selected={statisticsTab === "events"} onClick={() => setStatisticsTab("events")} className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${statisticsTab === "events" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Events</button>
                </div>
                {statisticsTab === "listings" && <div role="tabpanel" className="space-y-5">
                <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><div className="xp-partner-eyebrow">PERFORMANCE OVERVIEW</div><h2 className="mt-1 text-xl font-bold">Content statistics</h2><p className="mt-1 text-sm text-muted-foreground">Cumulative detail-page views across your Xplore Pondy content.</p></div>{isAdministrator && adminAllListingsError && <p role="alert" className="mt-2 text-sm text-destructive">Could not load the complete administrator listing directory: {adminAllListingsError}. Displayed figures may be incomplete.</p>}
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">All-time totals</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-end gap-4 rounded-xl bg-muted/40 p-3">
                    <div className="flex min-w-40 max-w-full flex-col gap-2 text-sm font-medium">
                      <label htmlFor="statistics-time-range">Time Range</label>
                      <select id="statistics-time-range" aria-label="Filter statistics by time range" value={statisticsTimeRange} onChange={(event) => setStatisticsTimeRange(event.target.value)} className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm font-normal">
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="7">Last 7 Days</option>
                        <option value="30">Last 30 Days</option>
                        <option value="90">Last 90 Days</option>
                        <option value="year">Last Year</option>
                        <option value="all">All Time</option>
                      </select>
                    </div>
                    <div className="relative flex min-w-64 max-w-full flex-col gap-2 text-sm font-medium">
                      <label id="statistics-listing-label">Filter by listing</label>
                      <button
                        type="button"
                        aria-labelledby="statistics-listing-label"
                        aria-haspopup="listbox"
                        aria-expanded={statisticsListingDropdownOpen}
                        onClick={() => setStatisticsListingDropdownOpen((open) => !open)}
                        className="flex h-10 w-full items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 text-left text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="truncate">{statisticsListingFilter === "all" ? "All listings" : sortedOwnerListings.find((item) => String(item.wpId ?? item.id ?? item.slug) === statisticsListingFilter)?.title ?? "All listings"}</span>
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0 text-muted-foreground"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
                      </button>
                      {statisticsListingDropdownOpen && <div className="absolute left-0 top-full z-50 mt-1 w-full min-w-64 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl ring-1 ring-border/80">
                        <div className="border-b border-border bg-card p-2">
                          <input
                            autoFocus
                            id="statistics-listing-search"
                            type="search"
                            value={statisticsListingSearch}
                            onChange={(event) => setStatisticsListingSearch(event.target.value)}
                            placeholder="Search listings…"
                            aria-label="Search listings by name"
                            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          />
                        </div>
                        <div role="listbox" aria-labelledby="statistics-listing-label" className="max-h-64 overflow-y-auto bg-card p-1">
                          <button type="button" role="option" aria-selected={statisticsListingFilter === "all"} onClick={() => { setStatisticsListingFilter("all"); setStatisticsListingDropdownOpen(false); setStatisticsListingSearch(""); }} className={`w-full rounded-md px-3 py-2.5 text-left text-sm font-normal hover:bg-muted ${statisticsListingFilter === "all" ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}>All listings</button>
                          {sortedOwnerListings
                            .filter((item) => item.title.toLocaleLowerCase().includes(statisticsListingSearch.trim().toLocaleLowerCase()))
                            .map((item) => {
                              const value = String(item.wpId ?? item.id ?? item.slug);
                              const selected = statisticsListingFilter === value;
                              return <button key={item.wpId ?? item.id ?? item.slug} type="button" role="option" aria-selected={selected} onClick={() => { setStatisticsListingFilter(value); setStatisticsListingDropdownOpen(false); setStatisticsListingSearch(""); }} className={`w-full rounded-md px-3 py-2.5 text-left text-sm font-normal hover:bg-muted ${selected ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}>{item.title}</button>;
                            })}
                          {sortedOwnerListings.filter((item) => item.title.toLocaleLowerCase().includes(statisticsListingSearch.trim().toLocaleLowerCase())).length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No listings found.</p>}
                        </div>
                      </div>}
                    </div>
                    <span className="max-w-xl text-xs text-muted-foreground">{dailyListingStatsError ? dailyListingStatsError : statisticsTimeRange === "all" ? "Showing lifetime totals for website and app listing views." : selectedListings.some((item) => (item.appViewCount ?? 0) > 0) && selectedListings.every((item) => (dailyListingStats[Number(item.wpId ?? item.id)]?.daily_tracking_total ?? 0) === 0) ? `No daily records were returned for these listings. Diagnostics: ${selectedDailyDiagnostics || "no listing selected"}. WordPress must return daily records for the selected listing IDs; lifetime counters do not contain historical dates.` : "Date range filters website and app listing views using daily records. Event, experience and booking totals remain lifetime/current totals."}</span>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <article className="rounded-xl border border-border/70 bg-background p-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="rounded-lg bg-primary/10 p-2 text-primary"><ChartNoAxesCombined className="size-4"/></span>Total listing views</div><p className="mt-3 text-3xl font-bold tabular-nums">{statisticsDataLoading || (statisticsTimeRange !== "all" && dailyListingStatsLoading) ? <span className="xp-skeleton inline-block h-9 w-24 rounded-md align-middle" aria-label="Loading total listing views" /> : totalListingViews.toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-muted-foreground">{statisticsTimeRange === "all" ? "Website + app · lifetime" : "App views in selected period"}</p></article>
                    <article className="rounded-xl border border-border/70 bg-background p-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="rounded-lg bg-cyan-500/10 p-2 text-cyan-600"><Store className="size-4"/></span>Website listing views</div><p className="mt-3 text-3xl font-bold tabular-nums">{statisticsDataLoading ? <span className="xp-skeleton inline-block h-9 w-24 rounded-md align-middle" aria-label="Loading website listing views" /> : (statisticsTimeRange === "all" ? totalSiteViews : periodSiteViews).toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-muted-foreground">{statisticsTimeRange === "all" ? "xplorepondy.com · lifetime" : "xplorepondy.com · selected period"}</p></article>
                    <article className="rounded-xl border border-border/70 bg-background p-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="rounded-lg bg-sky-500/10 p-2 text-sky-600"><ExternalLink className="size-4"/></span>App listing views</div><p className="mt-3 text-3xl font-bold tabular-nums">{statisticsDataLoading || (statisticsTimeRange !== "all" && dailyListingStatsLoading) ? <span className="xp-skeleton inline-block h-9 w-24 rounded-md align-middle" aria-label="Loading app listing views" /> : (statisticsTimeRange === "all" ? totalAppViews : periodAppViews).toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-muted-foreground">{statisticsTimeRange === "all" ? "app.xplorepondy.com · lifetime" : "app.xplorepondy.com · selected period"}</p></article>
                    <article className="rounded-xl border border-border/70 bg-background p-4"><div className="flex items-center gap-2 text-sm font-semibold"><span className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600"><CalendarDays className="size-4"/></span>Bookings</div><p className="mt-3 text-3xl font-bold tabular-nums">{totalBookings.toLocaleString("en-IN")}</p><p className="mt-1 text-xs text-muted-foreground">Booking records and vehicle enquiries</p></article>
                  </div>
                </section>
                <div className="grid gap-5 xl:grid-cols-2">
                  <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3"><div><h2 className="font-bold">Top listings by views</h2><p className="mt-1 text-xs text-muted-foreground">{statisticsTimeRange === "all" ? "Top 10 by combined lifetime views" : "Top 10 by app views in selected period"}</p></div><ChartNoAxesCombined className="size-5 text-primary"/></div>
                    {statisticsDataLoading || (statisticsTimeRange !== "all" && dailyListingStatsLoading) ? <div className="mt-5 space-y-5" role="status" aria-label="Loading top listing statistics">{Array.from({ length: 6 }, (_, index) => <div key={index} className="space-y-2"><div className="flex justify-between gap-3"><span className="xp-skeleton h-4 w-56 max-w-[75%] rounded" /><span className="xp-skeleton h-4 w-12 rounded" /></div><div className="xp-skeleton h-2 w-full rounded-full" /><span className="xp-skeleton block h-3 w-40 rounded" /></div>)}</div> : ownerContentError ? <p role="alert" className="mt-4 text-sm text-destructive">{ownerContentError}</p> : topListings.length === 0 ? <div className="mt-5 space-y-4" aria-label="No listing rows to display">{Array.from({ length: 3 }, (_, index) => <div key={index} className="space-y-2 opacity-60"><div className="flex justify-between gap-3"><span className="h-4 w-48 max-w-[75%] rounded bg-muted/70" /><span className="h-4 w-12 rounded bg-muted/70" /></div><div className="h-2 w-full rounded-full bg-muted/70" /><div className="h-3 w-40 rounded bg-muted/70" /></div>)}</div> : <div className="mt-5 space-y-4">{topListings.map((item, index) => { const site = item.siteViewCount ?? 0; const app = item.appViewCount ?? 0; const total = statisticsTimeRange === "all" ? site + app : getListingRangeViews(item); return <div key={item.wpId ?? item.id ?? item.slug} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5"><div className="truncate text-sm font-medium" title={item.title}>{index + 1}. {item.title}</div><div className="text-sm font-bold tabular-nums">{total.toLocaleString("en-IN")}</div><div className="col-span-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(total ? 1 : 0, total / maxListingViews * 100)}%` }}/></div><p className="col-span-2 text-[11px] text-muted-foreground">{statisticsTimeRange === "all" ? `Website ${site.toLocaleString("en-IN")} · App ${app.toLocaleString("en-IN")}` : `App views in period: ${total.toLocaleString("en-IN")}`}</p></div>; })}</div>}
                  </section>
                  <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                    <h2 className="font-bold">Content type breakdown</h2><p className="mt-1 text-xs text-muted-foreground">Lifetime view totals from available counters</p>
                    <div className="mt-4 space-y-3">{statisticsDataLoading ? Array.from({ length: 3 }, (_, index) => <article key={index} className="rounded-xl border border-border/70 bg-background p-3" aria-hidden="true"><div className="flex items-center gap-2"><span className="xp-skeleton h-4 w-32 rounded" /><span className="xp-skeleton ml-auto h-4 w-12 rounded" /></div><div className="mt-3 grid grid-cols-2 gap-3"><div><span className="xp-skeleton block h-3 w-28 rounded" /><span className="xp-skeleton mt-2 block h-6 w-16 rounded" /></div><div><span className="xp-skeleton block h-3 w-28 rounded" /><span className="xp-skeleton mt-2 block h-6 w-16 rounded" /></div></div></article>) : metricCards.map((item) => { const total = item.site + item.app; return <article key={item.label} className="rounded-xl border border-border/70 bg-background p-3"><div className="flex items-center gap-2 text-sm font-semibold"><item.icon className="size-4 text-primary"/>{item.label}<span className="ml-auto tabular-nums">{total.toLocaleString("en-IN")}</span></div><div className="mt-3 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">xplorepondy.com</p><p className="text-xl font-bold tabular-nums">{item.site.toLocaleString("en-IN")}</p></div><div><p className="text-xs text-muted-foreground">app.xplorepondy.com</p><p className="text-xl font-bold tabular-nums">{item.app.toLocaleString("en-IN")}</p></div></div></article>; })}</div>
                    <p className="mt-3 text-xs text-muted-foreground">Event and experience website counts depend on the counters returned by WordPress.</p>
                  </section>
                </div>
                <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Listing performance details</h2><p className="mt-1 text-xs text-muted-foreground">{selectedListings.length} listings in this view{statisticsTimeRange === "all" ? " · lifetime totals" : " · app views in selected period"}</p></div><label className="flex items-center gap-2 text-xs text-muted-foreground">Sort by <select aria-label="Sort statistics table" value={ownerViewsSort} onChange={(event) => setOwnerViewsSort(event.target.value as typeof ownerViewsSort)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"><option value="total-desc">Most total views</option><option value="site-desc">Most website views</option><option value="app-desc">Most app views</option><option value="name-asc">Name A–Z</option></select></label></div>
                  {selectedListings.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No listings match this filter.</p> : <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2">Listing</th><th className="px-3 py-2">{statisticsTimeRange === "all" ? "Website · lifetime" : "Website"}</th><th className="px-3 py-2">{statisticsTimeRange === "all" ? "App · lifetime" : "App · selected period"}</th><th className="px-3 py-2">{statisticsTimeRange === "all" ? "Total · lifetime" : "Period total"}</th></tr></thead><tbody>{selectedListings.slice().sort((a,b) => { const av=statisticsTimeRange === "all" ? (a.siteViewCount??0)+(a.appViewCount??0) : getListingRangeViews(a); const bv=statisticsTimeRange === "all" ? (b.siteViewCount??0)+(b.appViewCount??0) : getListingRangeViews(b); return ownerViewsSort==="name-asc" ? a.title.localeCompare(b.title) : ownerViewsSort==="site-desc" && statisticsTimeRange === "all" ? (b.siteViewCount??0)-(a.siteViewCount??0) : ownerViewsSort==="app-desc" || statisticsTimeRange !== "all" ? getListingRangeViews(b)-getListingRangeViews(a) : bv-av; }).slice(0,50).map((item) => { const appValue = statisticsTimeRange === "all" ? (item.appViewCount??0) : getListingRangeViews(item); const siteValue = statisticsTimeRange === "all" ? (item.siteViewCount??0) : null; const totalValue = statisticsTimeRange === "all" ? (item.siteViewCount??0)+(item.appViewCount??0) : appValue; return <tr key={item.wpId ?? item.id ?? item.slug} className="border-t border-border/70"><td className="px-3 py-3"><div className="font-medium">{item.title}</div>{item.slug && <a href={`https://app.xplorepondy.com/place/${encodeURIComponent(item.slug)}`} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">View in app ↗</a>}</td><td className="px-3 py-3 tabular-nums">{siteValue === null ? "—" : siteValue.toLocaleString("en-IN")}</td><td className="px-3 py-3 tabular-nums">{appValue.toLocaleString("en-IN")}</td><td className="px-3 py-3 font-semibold tabular-nums">{totalValue.toLocaleString("en-IN")}</td></tr>; })}</tbody></table></div>}
                </section>
                </div>}
                {statisticsTab === "events" && <div role="tabpanel">
                <section className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h2 className="font-bold">Event statistics</h2><p className="mt-1 text-xs text-muted-foreground">Event detail-page views, registrations and tickets sold for your events.</p></div>
                    <div className="flex flex-wrap items-end gap-3">
                    <label className="flex min-w-40 flex-col gap-1.5 text-xs font-medium text-muted-foreground">Time Range
                      <select aria-label="Filter event statistics by time range" value={statisticsEventTimeRange} onChange={(event) => setStatisticsEventTimeRange(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal text-foreground">
                        <option value="today">Today</option><option value="yesterday">Yesterday</option><option value="7">Last 7 Days</option><option value="30">Last 30 Days</option><option value="90">Last 90 Days</option><option value="year">Last Year</option><option value="all">All Time</option>
                      </select>
                    </label>
                    <label className="flex min-w-52 flex-col gap-1.5 text-xs font-medium text-muted-foreground">Filter by event
                      <select aria-label="Filter statistics by event" value={statisticsEventFilter} onChange={(event) => setStatisticsEventFilter(event.target.value)} className="h-10 rounded-lg border border-border bg-background px-3 text-sm font-normal text-foreground">
                        <option value="all">All events</option>
                        {events.map((item) => <option key={item.id} value={String(item.id)}>{item.title}</option>)}
                      </select>
                    </label>
                    </div>
                  </div>
                  {statisticsEventTimeRange !== "all" && <p className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">Daily event views are shown for the selected date range. Older views from before daily tracking was enabled are included in All Time totals only. Booking and ticket figures remain current totals.</p>}
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {[
                      { label: "Total event views", value: selectedEventSiteViews + selectedEventAppViews, note: statisticsEventTimeRange === "all" ? "Website + app · lifetime" : "Selected period", icon: ChartNoAxesCombined },
                      { label: "Website views", value: selectedEventSiteViews, note: statisticsEventTimeRange === "all" ? "xplorepondy.com · lifetime" : "Selected period", icon: Store },
                      { label: "App views", value: selectedEventAppViews, note: statisticsEventTimeRange === "all" ? "app.xplorepondy.com · lifetime" : "Selected period", icon: ExternalLink },
                      { label: "Booking records", value: selectedEventBookingRecords, note: eventBookingsLoading ? "Loading bookings…" : "Registrations received", icon: ClipboardList },
                      { label: "Tickets sold", value: selectedEventTicketsSold, note: "Sum of booking quantities", icon: Ticket },
                    ].map((metric) => <article key={metric.label} className="rounded-xl border border-border/70 bg-background p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold"><metric.icon className="size-4 text-primary" />{metric.label}</div>
                      <p className="mt-2 text-2xl font-bold tabular-nums">{metric.value.toLocaleString("en-IN")}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{metric.note}</p>
                    </article>)}
                  </div>
                  {eventBookingError && <p role="status" className="mt-3 text-xs text-muted-foreground">Booking metrics are unavailable: {eventBookingError}</p>}
                  <div className="mt-5 grid gap-5 xl:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold">Top events by views</h3><p className="mt-1 text-xs text-muted-foreground">{statisticsEventTimeRange === "all" ? "Top 10 by combined lifetime views" : "Top 10 by views in selected period"}</p></div><ChartNoAxesCombined className="size-5 text-primary" /></div>
                      {eventsLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading event statistics…</p> : topEvents.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No events match this filter.</p> : <div className="mt-4 space-y-4">{topEvents.map((item, index) => {
                        const site = getEventSiteViews(item);
                        const app = getEventAppViews(item);
                        const total = getEventRangeViews(item);
                        return <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5">
                          <div className="truncate text-sm font-medium" title={item.title}>{index + 1}. {item.title}</div>
                          <div className="text-sm font-bold tabular-nums">{total.toLocaleString("en-IN")}</div>
                          <div className="col-span-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(total ? 1 : 0, total / maxEventViews * 100)}%` }} /></div>
                          <p className="col-span-2 text-[11px] text-muted-foreground">Website {getEventRangeSiteViews(item).toLocaleString("en-IN")} · App {getEventRangeAppViews(item).toLocaleString("en-IN")}</p>
                        </div>;
                      })}</div>}
                    </div>
                    <div>
                      <h3 className="font-semibold">Event performance details</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{selectedEvents.length} events · lifetime views and current booking totals</p>
                      {eventsLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading events…</p> : selectedEvents.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">No events match this filter.</p> : <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
                        <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2">Event</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Website</th><th className="px-3 py-2">App</th><th className="px-3 py-2">Total</th><th className="px-3 py-2">Tickets</th></tr></thead>
                        <tbody>{[...selectedEvents].sort((a, b) => (getEventSiteViews(b) + getEventAppViews(b)) - (getEventSiteViews(a) + getEventAppViews(a))).map((item) => {
                          const site = getEventSiteViews(item);
                          const app = getEventAppViews(item);
                          const status = String(item.status || "unknown").replace(/[_-]/g, " ");
                          const showEventViews = true;
                          return <tr key={item.id} className="border-t border-border/70">
                            <td className="max-w-[230px] px-3 py-3"><div className="truncate font-medium" title={item.title}>{item.title || `Event #${item.id}`}</div><div className="text-[11px] text-muted-foreground">{item.start_datetime ? new Date(item.start_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : `Event #${item.id}`}</div>{item.url && <a href={item.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">View event ↗</a>}</td>
                            <td className="px-3 py-3"><span className="capitalize">{status}</span></td>
                            <td className="px-3 py-3 tabular-nums">{site.toLocaleString("en-IN")}</td>
                            <td className="px-3 py-3 tabular-nums">{app.toLocaleString("en-IN")}</td>
                            <td className="px-3 py-3 font-semibold tabular-nums">{(site + app).toLocaleString("en-IN")}</td>
                            <td className="px-3 py-3 tabular-nums">{getEventTicketsSold(item).toLocaleString("en-IN")}</td>
                          </tr>;
                        })}</tbody>
                      </table></div>}
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">Event views use daily records for the selected period and lifetime counters for All Time. Views recorded before daily tracking was enabled are not available in historical date ranges. Booking and ticket figures use the current event booking records returned by WordPress.</p>
                </section>                </div>}

              </div>;
            })()}

            {view === "bookings" && (
              <section className="mt-5">
                <div className="hidden md:block"><OwnerTicketScanner email={email} identityToken={identityToken ?? undefined} cameraRequest={cameraRequest} onCameraRequestHandled={() => setCameraRequest(false)} onTableCheckedIn={(id, checkedAt) => setDashboard((current) => current ? { ...current, reservations: current.reservations.map((reservation) => reservation.id === id ? { ...reservation, checkedIn: true, checkedInAt: checkedAt } : reservation) } : current)} /></div>
                {!searchBookingType && <div className="mt-2 grid grid-cols-2 gap-1.5 sm:mt-3 sm:grid-cols-4 sm:gap-2">
                  {[
                    { key: "table", label: "Table reservations", count: dashboard?.reservations.length ?? 0 },
                    { key: "events", label: "Event bookings", count: eventBookings.length },
                    { key: "experiences", label: "Experience bookings", count: experienceBookings.length },
                    { key: "vehicles", label: "Vehicle bookings", count: vehicleBookingRequests.length },
                  ].map((item) => (
                    <button key={item.key} type="button" onClick={() => setBookingType(item.key as "table" | "events" | "experiences" | "vehicles")} className={`rounded-md border px-2 py-2 text-left transition sm:rounded-xl sm:p-3 ${bookingType === item.key ? "border-primary bg-primary/10" : "border-border/70 bg-background hover:bg-muted"}`}>
                      <span className="block text-xs text-muted-foreground">{item.label}</span>
                      <span className="mt-1 block text-xl font-semibold">{item.count}</span>
                    </button>
                  ))}
                </div>}
                {bookingType === "table" && (
                  dashboard ? <OwnerBookings dashboard={dashboard} listings={visibleOwnerListings} email={email} selectedListing={selectedListing} targetReservationId={searchBookingType === "table" ? searchBookingId : undefined} onUpdated={(id, status) => setDashboard((current) => current ? { ...current, reservations: current.reservations.map((reservation) => reservation.id === id ? { ...reservation, status } : reservation) } : current)} /> : <p className="mt-4 text-sm text-muted-foreground">Loading table reservations…</p>
                )}
                {bookingType === "events" && (
                  <div className="mt-3 space-y-2">
                    {isAdministrator && !eventBookingsLoading && !eventBookingError && <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-3 py-2 text-xs text-cyan-700 dark:text-cyan-300">Administrator cross-checking · showing registrations across all events ({eventBookings.length} records)</div>}
                    {eventBookingsLoading ? <p className="text-sm text-muted-foreground">Loading event bookings…</p> : eventBookingError ? <p className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive">{eventBookingError}</p> : eventBookings.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No customer bookings found for your events.</p> : eventBookings.map((booking) => (
                      <EventOwnerBookingCard
                        key={booking.id}
                        booking={booking}
                        administratorView={isAdministrator}
                        email={email}
                        identityToken={identityToken ?? undefined}
                        targetBookingId={searchBookingType === "events" ? searchBookingId : undefined}
                        onUpdated={(id, status) => setEventBookings((current) => current.map((item) => item.id === id ? { ...item, status } : item))}
                      />
                    ))}
                  </div>
                )}
                {bookingType === "experiences" && (
                  <div className="mt-3 space-y-2">
                    {experienceBookingsLoading ? <p className="text-sm text-muted-foreground">Loading experience bookings…</p> : experienceBookingError ? <p className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive">{experienceBookingError}</p> : experienceBookings.length === 0 ? <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No customer requests found for your experiences.</p> : experienceBookings.map((booking) => <ExperienceOwnerBookingCard key={booking.id} booking={booking} email={email} identityToken={identityToken ?? undefined} targetBookingId={searchBookingType === "experiences" ? searchBookingId : undefined} onUpdated={(id, status) => setExperienceBookings((current) => current.map((item) => item.id === id ? { ...item, status } : item))} />)}
                   </div>
                )}
                {bookingType === "vehicles" && (
                  <VehicleBookingsManager
                    email={email}
                    identityToken={identityToken ?? undefined}
                    onRequestUpdated={(updated) => setVehicleBookingRequests((current) => current.map((item) => item.id === updated.id ? updated : item))}
                    onRequestsLoaded={setVehicleBookingRequests}
                  />
                )}
              </section>
            )}

            {view === "admin-listings" && isAdministrator && (
              <section className="mt-5">
                <div className="xp-partner-panel-header"><div><h2>All directory listings</h2><p>Administrator access · {adminListingsTotalCount || adminListings.length} listings · Assign a WordPress owner after a claim or verified package purchase.</p></div></div>
                <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><label className="block text-sm">Search listings<input value={adminListingSearch} onChange={(event) => { setAdminListingSearch(event.target.value); setAdminListingsPage(1); }} placeholder="Search title, slug or current owner email" className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3" /></label><label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm"><input type="checkbox" checked={adminReservationEnabledOnly} onChange={(event) => { setAdminReservationEnabledOnly(event.target.checked); setAdminListingsPage(1); }} className="size-4 accent-primary" /><span>Table reservation enabled only</span></label></div>
                {adminListingsLoading ? <p className="mt-4 text-sm text-muted-foreground">{adminListingSearch.trim() ? "Searching the administrator directory…" : "Loading listings…"}</p> : adminListingsError ? <p role="alert" className="mt-4 text-sm text-destructive">{adminListingsError}</p> : <>{adminReservationEnabledOnly && adminReservationSettingsError && <p role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">Could not load table reservation settings: {adminReservationSettingsError}. The enabled-only filter may be incomplete.</p>}<div className="mt-3 overflow-x-auto rounded-xl border border-border/70"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-muted/60"><tr><th className="p-3">Listing</th><th className="p-3">Current owner</th><th className="p-3">Views</th><th className="p-3">Assign owner</th></tr></thead><tbody>{adminListings.filter((item) => { const reservationEnabled = item.table_reservation_enabled === true; return !adminReservationEnabledOnly || reservationEnabled; }).map((item) => <tr key={item.id} className="border-t border-border/70"><td className="p-3"><strong>{item.title}</strong><div className="text-xs text-muted-foreground">{item.status} · #{item.id}</div><a href={item.url} target="_blank" rel="noreferrer" className="text-xs text-primary">Open listing ↗</a><div className="mt-1 text-xs text-muted-foreground">Claim: {item.claim_status || "none"} · Package: {item.package_status || "none"}</div></td><td className="p-3">{item.owner_name || "Unassigned"}<div className="text-xs text-muted-foreground">{item.owner_email}</div></td><td className="p-3">{(item.site_view_count ?? 0) + (item.app_view_count ?? 0)}<div className="text-xs text-muted-foreground">Website {item.site_view_count ?? 0} · App {item.app_view_count ?? 0}</div></td><td className="p-3"><form className="flex gap-2" onSubmit={async (event) => { event.preventDefault(); const userEmail = (adminAssignmentEmails[item.id] ?? item.owner_email ?? "").trim(); if (!userEmail) { toast.error("Enter the partner's WordPress email."); return; } setAdminAssigningId(item.id); try { await assignAdminListing({ data: { email, ...(identityToken ? { identityToken } : {}), listingId: item.id, userEmail } }); setAdminListings((current) => current.map((row) => row.id === item.id ? { ...row, owner_email: userEmail, owner_name: userEmail, claim_status: "approved" } : row)); toast.success("Listing assigned. The partner's WordPress account now has the Owner role."); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not assign listing."); } finally { setAdminAssigningId(null); } }}><input type="email" required aria-label={`Owner email for ${item.title}`} placeholder="partner@example.com" value={adminAssignmentEmails[item.id] ?? item.owner_email ?? ""} onChange={(event) => setAdminAssignmentEmails((current) => ({ ...current, [item.id]: event.target.value }))} className="h-9 min-w-0 w-48 rounded-lg border border-border bg-background px-2 text-xs" /><Button size="sm" type="submit" disabled={adminAssigningId === item.id}>{adminAssigningId === item.id ? "Saving…" : "Assign"}</Button></form></td></tr>)}</tbody></table></div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-muted-foreground">Showing {adminListings.length ? ((adminListingsPage - 1) * ADMIN_LISTINGS_PAGE_SIZE) + 1 : 0}–{Math.min(adminListingsPage * ADMIN_LISTINGS_PAGE_SIZE, adminListingsTotalCount || adminListings.length)} of {adminListingsTotalCount || adminListings.length} listings</p>
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" disabled={adminListingsLoading || adminListingsPage <= 1} onClick={() => setAdminListingsPage((page) => Math.max(1, page - 1))}><ChevronLeft className="mr-1 size-4"/>Previous</Button>
                      <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">Page {adminListingsPage} of {adminListingsTotalPages}</span>
                      <Button size="sm" variant="outline" disabled={adminListingsLoading || adminListingsPage >= adminListingsTotalPages} onClick={() => setAdminListingsPage((page) => Math.min(adminListingsTotalPages, page + 1))}>Next<ChevronRight className="ml-1 size-4"/></Button>
                    </div>
                  </div>
                  {adminListingsLoading && <div role="status" aria-live="polite" className="mt-3 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm"><span className="inline-block size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary"/><span>Loading page {adminListingsPage} of administrator listings…</span></div>}
                </>}
              </section>
            )}

            {view === "listings" && (
              <section className="mt-5">
                <div className="rounded-3xl bg-card p-4 ring-1 ring-border/70 sm:p-6">
                  <div className="flex items-center gap-3">
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Store className="size-6" /></div>
                    <div><h2 className="font-display text-2xl font-semibold">Listing Owner</h2><p className="text-sm text-muted-foreground">Manage your directory listings and reservations.</p></div>
                  </div>

                  <OwnerListingsManager loggedIn={loggedIn} isAdministrator={isAdministrator} allowedListingIds={visibleOwnerListings.map((item) => Number(item.id ?? item.wpId)).filter((id) => Number.isFinite(id) && id > 0)} listingsResolved={!ownerContentLoading} email={email} identityToken={identityToken ?? undefined} />

                  {ownerContentLoading && <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />Loading your listings…</p>}
                  {ownerContentError && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 p-3 text-sm text-destructive">{ownerContentError}</p>}
                  {!ownerContentLoading && visibleOwnerListings.length === 0 && <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center"><Store className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No listings found</h3><p className="mt-1 text-sm text-muted-foreground">No directory listings are currently attached to this account.</p></div>}

                  {!ownerContentLoading && visibleOwnerListings.length > 0 && <>
                    <div className="relative mt-6">
                      <label id="dashboard-owner-listing-label" className="block text-sm font-medium">Select listing</label>
                      <button
                        id="dashboard-owner-listing-select"
                        type="button"
                        aria-labelledby="dashboard-owner-listing-label"
                        aria-haspopup="listbox"
                        aria-expanded={dashboardListingDropdownOpen}
                        onClick={() => { setDashboardListingDropdownOpen((open) => !open); setDashboardListingSearch(""); }}
                        className="mt-2 flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-background px-3 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <span className="truncate">{selectedListing ? visibleOwnerListings.find((item) => Number(item.id ?? item.wpId) === selectedListing)?.title ?? "Select listing" : "All listings"}</span>
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                      {dashboardListingDropdownOpen && <div className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl ring-1 ring-border/80">
                        <div className="border-b border-border p-2">
                          <input
                            autoFocus
                            type="search"
                            value={dashboardListingSearch}
                            onChange={(event) => setDashboardListingSearch(event.target.value)}
                            placeholder="Search listings..."
                            aria-label="Search listings"
                            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                        </div>
                        <div role="listbox" aria-labelledby="dashboard-owner-listing-label" className="max-h-64 overflow-y-auto p-1">
                          <button type="button" role="option" aria-selected={!selectedListing} onClick={() => { setSelectedListing(0); setDashboardListingDropdownOpen(false); setDashboardListingSearch(""); }} className={`w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted ${!selectedListing ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}>All listings</button>
                          {visibleOwnerListings.filter((item) => item.title.toLocaleLowerCase().includes(dashboardListingSearch.trim().toLocaleLowerCase()) || String(item.id ?? item.wpId ?? "").includes(dashboardListingSearch.trim())).map((item) => {
                            const value = Number(item.id ?? item.wpId);
                            const selected = selectedListing === value;
                            return <button key={item.id ?? item.wpId ?? item.slug} type="button" role="option" aria-selected={selected} onClick={() => { setSelectedListing(value); setDashboardListingDropdownOpen(false); setDashboardListingSearch(""); }} className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted ${selected ? "bg-primary text-primary-foreground hover:bg-primary" : ""}`}>{item.title}</button>;
                          })}
                          {visibleOwnerListings.filter((item) => item.title.toLocaleLowerCase().includes(dashboardListingSearch.trim().toLocaleLowerCase()) || String(item.id ?? item.wpId ?? "").includes(dashboardListingSearch.trim())).length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No matching listings found.</p>}
                        </div>
                      </div>}
                    </div>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Link to="/dashboard" search={selectedListing ? { view: "bookings", bookingType: "table", listingId: selectedListing } : { view: "bookings", bookingType: "table" }} className="group rounded-2xl border border-border/70 bg-background p-5 transition hover:border-primary/50 hover:bg-muted">
                        <CalendarDays className="size-6 text-primary" />
                        <h3 className="mt-3 font-display text-lg font-semibold">View Bookings</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{selectedListing ? `View and manage reservations for ${visibleOwnerListings.find((item) => Number(item.id ?? item.wpId) === selectedListing)?.title ?? "the selected listing"}.` : "View and manage reservations across all your listings."}</p>
                        <span className="mt-4 inline-block text-sm font-medium text-primary group-hover:underline">Open bookings →</span>
                      </Link>
                      {selectedListing ? <Link to="/reservation-setup" search={{ listingId: selectedListing, listingTitle: visibleOwnerListings.find((item) => Number(item.id ?? item.wpId) === selectedListing)?.title, listingSlug: visibleOwnerListings.find((item) => Number(item.id ?? item.wpId) === selectedListing)?.slug }} className="group rounded-2xl border border-border/70 bg-background p-5 transition hover:border-primary/50 hover:bg-muted">
                        <Settings2 className="size-6 text-primary" />
                        <h3 className="mt-3 font-display text-lg font-semibold">Setup Reservations</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Configure opening hours, slots, capacity and booking rules.</p>
                        <span className="mt-4 inline-block text-sm font-medium text-primary group-hover:underline">Open setup →</span>
                      </Link> : <div className="rounded-2xl border border-dashed border-border/70 bg-background/60 p-5">
                        <Settings2 className="size-6 text-muted-foreground" />
                        <h3 className="mt-3 font-display text-lg font-semibold">Setup Reservations</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Select a specific listing above to configure its opening hours, slots, capacity and booking rules.</p>
                      </div>}
                    </div>
                    <div className="mt-4 text-sm">{(() => { const listing = visibleOwnerListings.find((item) => Number(item.id ?? item.wpId) === selectedListing) ?? visibleOwnerListings[0]; return listing?.url ? <a href={listing.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">View listing ↗</a> : listing?.slug ? <a href={`https://xplorepondy.com/listing/${listing.slug}/`} target="_blank" rel="noreferrer" className="text-primary hover:underline">View listing ↗</a> : null; })()}</div>
                  </>}
                </div>
              </section>
            )}

            {view === "ads" && hasClaimedListing && (
              <PartnerAdsManager
                email={email}
                identityToken={identityToken ?? undefined}
                listings={visibleOwnerListings}
                isAdministrator={isAdministrator}
              />
            )}

            {view === "events" && (
              <section className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h2 className="font-display text-xl font-semibold">My events</h2><p className="text-sm text-muted-foreground">Manage your event details, track approval status and registrations.</p></div>
                  <Button asChild size="sm"><Link to="/submit-event"><FilePlus2 className="mr-2 size-4" />Create event</Link></Button>
                </div>
                {eventsLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading events…</p> : events.length === 0 ? <div className="xp-partner-empty mt-4"><CalendarDays className="size-6" /><span>No events found yet. Create your first event to start promoting it.</span></div> : <div className="space-y-4">
                  {events.map((event) => (
                    <article key={event.id} className="overflow-hidden rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {event.cover_image && <img src={event.cover_image} alt="" className="hidden size-16 shrink-0 rounded-xl object-cover sm:block" />}
                          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{event.title}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${event.review_status === "rejected" ? "bg-destructive/10 text-destructive" : event.status === "pending" ? "bg-amber-500/10 text-amber-700" : event.status === "publish" ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{event.review_status === "rejected" ? "Changes requested" : event.status === "pending" ? "Pending approval" : event.status === "publish" ? "Published" : event.status === "draft" ? "Draft" : event.status || "Unknown"}</span></div><p className="mt-1 text-xs text-muted-foreground">{event.booking_count ?? 0} registrations · Event #{event.id}</p></div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button asChild size="sm" variant="outline"><Link to="/my-events/$eventId/edit" params={{ eventId: String(event.id) }}>Edit event</Link></Button>
                          {event.url && event.status === "publish" && <Button asChild size="sm" variant="ghost"><a href={event.url} target="_blank" rel="noreferrer">View event <ExternalLink className="ml-1 size-3.5" /></a></Button>}
                        </div>
                      </div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl border border-border/70 bg-background/60 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Event date</p><p className="mt-1 text-sm font-semibold">{event.start_datetime ? new Date(event.start_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not specified"}</p><p className="mt-1 text-xs text-muted-foreground">{event.end_datetime ? `Ends ${new Date(event.end_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : "Date to be confirmed"}</p></div>
                        <div className="rounded-xl border border-border/70 bg-background/60 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Start time</p><p className="mt-1 text-sm font-semibold">{event.start_datetime ? new Date(event.start_datetime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }) : "Not specified"}</p><p className="mt-1 text-xs text-muted-foreground">{event.end_datetime ? `Ends ${new Date(event.end_datetime).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}` : "End time not specified"}</p></div>
                        <div className="rounded-xl border border-border/70 bg-background/60 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Event venue</p><p className="mt-1 text-sm font-semibold">{event.venue_name || "Not specified"}</p><p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{event.venue_address || "Venue address not provided"}</p></div>
                        <div className="rounded-xl border border-border/70 bg-background/60 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Organizer contact</p><p className="mt-1 truncate text-sm font-semibold">{event.organizer_phone || "Phone not provided"}</p><p className="mt-1 truncate text-xs text-muted-foreground">{event.organizer_email || "Email not provided"}</p></div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {event.event_mode && <span className="rounded-full bg-background/70 px-3 py-1.5 text-xs text-muted-foreground">{event.event_mode.replace(/_/g, " ")}</span>}
                        {event.ticketing_mode && <span className="rounded-full bg-background/70 px-3 py-1.5 text-xs text-muted-foreground">{event.ticketing_mode.replace(/_/g, " ")}</span>}
                        {event.capacity > 0 && <span className="rounded-full bg-background/70 px-3 py-1.5 text-xs text-muted-foreground">Capacity: {event.capacity}</span>}
                      </div>
                      {event.ticket_types?.length > 0 && <div className="mt-3 rounded-xl border border-border/70 bg-background/40 p-3"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Ticket options</p><span className="text-xs text-muted-foreground">{event.ticket_types.length} ticket types</span></div><div className="flex flex-wrap gap-2">{event.ticket_types.slice(0, 4).map((ticket, index) => <span key={ticket.name + index} className="rounded-lg border border-border/70 bg-card px-3 py-2 text-xs"><strong>{ticket.name}</strong><span className="ml-2 text-muted-foreground">{ticket.price > 0 ? `₹${ticket.price.toLocaleString("en-IN")}` : "Free"}</span></span>)}{event.ticket_types.length > 4 && <span className="self-center text-xs text-muted-foreground">+{event.ticket_types.length - 4} more</span>}</div></div>}
                      {isAdministrator && <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wide text-primary">Administrator · Event ownership</p><p className="text-xs text-muted-foreground">Current owner: {event.owner_email || "Not available"}</p></div>
                        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={async (submitEvent) => {
                          submitEvent.preventDefault();
                          const userEmail = (eventAssignmentEmails[event.id] ?? event.organizer_email ?? "").trim().toLowerCase();
                          const access = eventAssignmentAccess[event.id] ?? "owner";
                          if (!userEmail) { toast.error("Enter the organiser's WordPress account email."); return; }
                          setAssigningEventAccessId(event.id);
                          try {
                            const result = await adminAssignEventAccess({ data: { id: event.id, email, ...(identityToken ? { identityToken } : {}), userEmail, access } });
                            const refreshed = await fetchMyEvents({ data: { email, ...(identityToken ? { identityToken } : {}) } });
                            setEvents(refreshed.items ?? []);
                            setEventAssignmentEmails((current) => ({ ...current, [event.id]: "" }));
                            toast.success(result.message || "Event access updated.");
                          } catch (reason) {
                            toast.error(reason instanceof Error ? reason.message : "Could not assign event access.");
                          } finally { setAssigningEventAccessId(null); }
                        }}>
                          <input type="email" required aria-label={`Organiser WordPress email for ${event.title}`} placeholder="Organiser WordPress email" value={eventAssignmentEmails[event.id] ?? event.organizer_email ?? ""} onChange={(inputEvent) => setEventAssignmentEmails((current) => ({ ...current, [event.id]: inputEvent.target.value }))} className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
                          <select aria-label={`Access level for ${event.title}`} value={eventAssignmentAccess[event.id] ?? "owner"} onChange={(selectEvent) => setEventAssignmentAccess((current) => ({ ...current, [event.id]: selectEvent.target.value as "owner" | "moderator" }))} className="h-9 rounded-lg border border-border bg-background px-3 text-sm"><option value="owner">Full owner access</option><option value="moderator">Moderator access</option></select>
                          <Button size="sm" type="submit" disabled={assigningEventAccessId === event.id}>{assigningEventAccessId === event.id ? "Assigning…" : "Assign access"}</Button>
                        </form>
                        <p className="mt-2 text-xs text-muted-foreground">Full owner access transfers the event to the organiser's WordPress account. Moderator access allows editing and submitting changes for approval.</p>
                      </div>}
                      {event.description && <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{event.description.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim()}</p>}
                    </article>
                  ))}
                </div>}
              </section>
            )}

            {view === "experiences" && (
              <section className="mt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold">My experiences</h2>
                    <p className="text-sm text-muted-foreground">Manage your activity listings and booking requests.</p>
                  </div>
                  <Button asChild size="sm">
                    <Link to="/submit-experiences" search={{}}>
                      <FilePlus2 className="mr-2 size-4" />
                      Add experience
                    </Link>
                  </Button>
                </div>
                {experiencesLoading ? (
                  <p className="mt-4 text-sm text-muted-foreground">Loading experiences…</p>
                ) : experiences.length === 0 ? (
                  <div className="xp-partner-empty mt-4">
                    <Ticket className="size-6" />
                    <span>No experiences found yet. Add your first activity or tour.</span>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2">
                    {experiences.map((experience) => (
                      <div
                        key={experience.id}
                        className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{experience.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {experience.status} · Updated {experience.modified || "—"}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button asChild variant="outline" size="sm">
                            <Link to="/my-experiences/$experienceId/edit" params={{ experienceId: String(experience.id) }}>
                              Edit experience
                            </Link>
                          </Button>
                          {experience.status === "publish" && experience.url ? (
                            <Button asChild variant="ghost" size="sm">
                              <a href={experience.url} target="_blank" rel="noreferrer">
                                View experience <ExternalLink className="ml-1 size-3.5" />
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {view === "notifications" && (
              <section className="mt-5">
<div className="xp-partner-panel-header"><div><h2>Notifications inbox</h2><p>Updates for bookings, listing claims and event submissions. Administrators receive new event submissions to review.</p></div><Button variant="outline" size="sm" disabled={refreshing} onClick={() => { setRefreshing(true); setRefreshKey((key) => key + 1); toast.success("Refreshing notifications…"); window.setTimeout(() => setRefreshing(false), 900); }}>Refresh inbox</Button></div>{ownerNotificationsLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading notifications…</p> : ownerNotificationsError ? <p role="alert" className="mt-4 text-sm text-destructive">{ownerNotificationsError}</p> : totalNotifications === 0 ? <div className="xp-partner-empty mt-4"><Bell className="size-6" /><span>No notifications yet. Booking updates and listing claim decisions will appear here.</span></div> : <div className="xp-partner-notice-list mt-3">{[...ownerClaimNotifications.map((item) => ({ key: `owner-claim-${item.id}`, title: item.status === "approved" ? "Listing claim approved" : "Listing claim rejected", body: `Your claim for ${item.listing_title} was ${item.status}.`, date: item.created_at, unread: !item.read_at, target: { view: "notifications" as const } })), ...adminClaimNotifications.map((item) => ({ key: `claim-${item.id}`, title: "New listing claim", body: `${item.listing_title} · ${item.first_name} ${item.last_name}`.trim(), date: item.created_at, unread: !item.read_at, target: { view: "admin-claims" as const } })), ...ownerEventNotifications.map((item) => ({ key: `event-${item.id}`, title: item.title, body: item.body, date: item.created_at, unread: !item.read_at, target: isAdministrator && item.notification_type === "new_event_submission" ? { view: "admin-events" as const } : { view: "bookings" as const, bookingType: "events" as const } })), ...ownerNotifications.map((item) => ({ key: `notice-${item.id}`, title: item.title, body: item.body, date: item.created_at, unread: !item.read_at, target: { view: "bookings" as const, bookingType: "table" as const } }))].map((item) => <Link key={item.key} to="/dashboard" search={item.target} onClick={() => { if (item.unread) void markPartnerNotificationRead(item.key); }} className="xp-partner-notice"><span className={`xp-partner-notice-icon ${item.unread ? "unread" : ""}`}><Bell className="size-4" /></span><span className="min-w-0 flex-1"><strong>{item.title}</strong><span>{item.body}</span><small>{formatDisplayDateTime(item.date)}</small></span>{item.unread && <i aria-label="Unread" />}</Link>)}</div>}</section>
            )}

          </main>
        </div>
      )}

      <nav aria-label="Owner dashboard navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur-md md:hidden">
        <ul className="grid grid-cols-6">
          {[
            { key: "listings", label: "Listings", icon: Store, count: visibleOwnerListings.length || dashboard?.listings.length || 0 },
            {
              key: "statistics",
              label: "Stats",
              icon: ChartNoAxesCombined,
              count: undefined,
            },
            {
              key: "ads",
              label: "XP Ads",
              icon: Megaphone,
              count: undefined,
            },
            { key: "events", label: "Events", icon: CalendarDays, count: events.length },
            { key: "experiences", label: "Experiences", icon: Ticket, count: experiences.length },
            { key: "bookings", label: "Bookings", icon: ClipboardList, count: totalBookings },
          ].map((item) => (
            <li key={item.key}>
              <Link to="/dashboard" search={{ view: item.key as "listings" | "events" | "experiences" | "bookings" | "statistics" | "ads" }} aria-current={view === item.key ? "page" : undefined} className={`relative flex h-14 flex-col items-center justify-center gap-0.5 px-1 text-center text-[10px] font-medium transition-colors ${view === item.key ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                <item.icon className="size-5" /><span>{item.label}</span>
              </Link>
            </li>
          ))}
          <li><Link to="/qr-scan" aria-label="Scan QR tickets" className="flex h-14 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium text-muted-foreground hover:bg-primary/10 hover:text-primary"><QrCode className="size-5"/><span>QR Scan</span></Link></li>
        </ul>
      </nav>
    </div>
  );
}
