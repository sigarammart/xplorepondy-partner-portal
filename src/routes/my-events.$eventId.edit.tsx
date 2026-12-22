import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, MapPin, Plus, Search, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { useAppLoggedIn } from "@/lib/app-session";
import { fetchEventCategories, fetchEventTypes, fetchVenueTypes, searchEventPlaces, fetchMyEventForEdit, updateMyEvent, type EventCategoryOption, type EventTypeOption, type EventPlaceOption, type NewEventPayload, type EditableEvent } from "@/lib/events-api";
import { useSession } from "@/store/session";
import { PartnerEventEditLayout } from "@/components/partner-event-edit-layout";
import { EventModeratorsManager } from "@/components/event-moderators-manager";

export const Route = createFileRoute("/my-events/$eventId/edit")({ component: EditEventPage });

type TicketDraft = { name: string; price: string; enquire: boolean; quantity: string; min_per_order: string; max_per_order: string; description: string; fast_filling: boolean };
type BookingSiteDraft = { id: string; name: string; url: string; logo_url: string; enabled: boolean; logoFile: File | null; custom: boolean };
const BOOKING_SITE_PRESETS = [
  { name: "BookMyShow", logo_url: "https://xplorepondy.com/wp-content/uploads/2026/01/bookmyshow-logo.jpg" },
  { name: "District", logo_url: "https://xplorepondy.com/wp-content/uploads/2026/01/district-logo.jpg" },
  { name: "SortmyScene", logo_url: "https://xplorepondy.com/wp-content/uploads/2026/01/sory-my-scene-logo1.jpg" },
  { name: "Ticketsque", logo_url: "https://xplorepondy.com/wp-content/uploads/2026/01/Ticketsque-logo.jpg" },
  { name: "Skillbox", logo_url: "https://xplorepondy.com/wp-content/uploads/2026/01/skillbox-logo1.jpg" },
];
const blankBookingSites = (): BookingSiteDraft[] => BOOKING_SITE_PRESETS.map((site, index) => ({ id: `preset-${index}`, ...site, url: "", enabled: false, logoFile: null, custom: false }));

type FormDraft = {
  title: string; description: string; start_datetime: string; end_datetime: string;
  venue_name: string; venue_address: string; venue_listing_id: number; venue_latitude: number | null; venue_longitude: number | null;
  event_mode: "in_person" | "online" | "hybrid"; ticketing_mode: "free" | "paid" | "external"; category_ids: number[]; event_type_ids: number[]; venue_type_ids: number[]; capacity: string;
  organizer_name: string; organizer_email: string; organizer_phone: string; instagram_url: string; facebook_url: string; youtube_url: string; twitter_url: string; things_to_know: string; terms_and_conditions: string;
};
const blankTicket = (): TicketDraft => ({ name: "General", price: "0", enquire: false, quantity: "1", min_per_order: "1", max_per_order: "10", description: "", fast_filling: false });
const localDateTime = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};
function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read the selected image."));
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

function EventDescriptionEditor({ value, onChange, className }: { value: string; onChange: (html: string) => void; className: string }) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => { const editor = editorRef.current; if (editor && editor.innerHTML !== value) editor.innerHTML = value; }, [value]);
  function runCommand(command: string, commandValue?: string) { const editor = editorRef.current; if (!editor) return; editor.focus(); document.execCommand(command, false, commandValue); onChange(editor.innerHTML); }
  const tools = [
    { label: "B", title: "Bold", command: "bold", style: "font-bold" },
    { label: "I", title: "Italic", command: "italic", style: "italic" },
    { label: "U", title: "Underline", command: "underline", style: "underline" },
    { label: "H2", title: "Heading 2", command: "formatBlock", value: "h2", style: "font-semibold" },
    { label: "H3", title: "Heading 3", command: "formatBlock", value: "h3", style: "font-semibold" },
    { label: "• List", title: "Bulleted list", command: "insertUnorderedList", style: "" },
    { label: "1. List", title: "Numbered list", command: "insertOrderedList", style: "" },
    { label: "Quote", title: "Blockquote", command: "formatBlock", value: "blockquote", style: "" },
  ];
  return (
    <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      <div role="toolbar" aria-label="Event description formatting" className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/50 p-2">
        {tools.map((tool) => <button key={tool.title} type="button" title={tool.title} aria-label={tool.title} onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand(tool.command, tool.value)} className={"min-h-8 rounded-md border border-border/70 bg-card px-2.5 text-xs text-foreground transition hover:border-primary hover:bg-primary/10 " + tool.style}>{tool.label}</button>)}
        <button type="button" title="Insert link" aria-label="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={() => { const url = window.prompt("Enter the link URL"); if (url?.trim()) runCommand("createLink", url.trim()); }} className="min-h-8 rounded-md border border-border/70 bg-card px-2.5 text-xs text-foreground transition hover:border-primary hover:bg-primary/10">Link</button>
        <button type="button" title="Remove formatting" aria-label="Remove formatting" onMouseDown={(event) => event.preventDefault()} onClick={() => runCommand("removeFormat")} className="min-h-8 rounded-md border border-border/70 bg-card px-2.5 text-xs text-foreground transition hover:border-primary hover:bg-primary/10">Clear</button>
      </div>
      <div ref={editorRef} id="event-description" role="textbox" aria-label="Event description" aria-multiline="true" aria-required="true" contentEditable suppressContentEditableWarning onInput={(event) => onChange(event.currentTarget.innerHTML)} className={className + " min-h-44 resize-y overflow-y-auto rounded-none border-0 bg-transparent focus:border-0 focus:ring-0 [&_h2]:my-3 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:my-2 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-3"} data-placeholder="Describe the event, highlights and what visitors can expect…" />
      <div className="border-t border-border px-3 py-2 text-[11px] text-muted-foreground">Format your description with headings, lists, emphasis and links. Your formatting will be preserved on the event page.</div>
    </div>
  );
}

function EditEventPage() {
  const { eventId } = Route.useParams();
  const eventIdNumber = Number(eventId);
  const { loggedIn, wpUser, grokUser } = useAppLoggedIn();
  const identityToken = useSession((state) => state.wpIdentityToken);
  const sessionEmail = useSession((state) => state.user?.email ?? "");
  const email = (grokUser?.primaryEmail || wpUser?.email || sessionEmail).trim().toLowerCase();
  const displayName = String(grokUser?.displayName || wpUser?.name || "");
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<EventCategoryOption[]>([]);
  const [eventTypes, setEventTypes] = useState<EventTypeOption[]>([]);
  const [venueTypes, setVenueTypes] = useState<EventTypeOption[]>([]);
  const [placeQuery, setPlaceQuery] = useState("");
  const [places, setPlaces] = useState<EventPlaceOption[]>([]);
  const [placeLoading, setPlaceLoading] = useState(false);
  const [selectedPlace, setSelectedPlace] = useState<EventPlaceOption | null>(null);
  const [tickets, setTickets] = useState<TicketDraft[]>([blankTicket()]);
  const [bookingSites, setBookingSites] = useState<BookingSiteDraft[]>(blankBookingSites);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [existingEvent, setExistingEvent] = useState<EditableEvent | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState<FormDraft>({
    title: "", description: "", start_datetime: "", end_datetime: "",
    venue_name: "", venue_address: "", venue_listing_id: 0, venue_latitude: null, venue_longitude: null,
    event_mode: "in_person", ticketing_mode: "free", category_ids: [], event_type_ids: [], venue_type_ids: [], capacity: "0",
    organizer_name: displayName, organizer_email: email, organizer_phone: "", instagram_url: "", facebook_url: "", youtube_url: "", twitter_url: "", things_to_know: "", terms_and_conditions: "",
  });

  useEffect(() => {
    let active = true;
    if (!loggedIn || !email) { setLoadingCategories(false); return; }
    Promise.all([
      fetchEventCategories({ data: { email, identityToken: identityToken ?? undefined } }),
      fetchEventTypes({ data: { email, identityToken: identityToken ?? undefined } }),
      fetchVenueTypes({ data: { email, identityToken: identityToken ?? undefined } }),
    ])
      .then(([categoryResult, typeResult, venueTypeResult]) => {
        if (!active) return;
        setCategories(categoryResult.items ?? []);
        setEventTypes(typeResult.items ?? []);
        setVenueTypes(venueTypeResult.items ?? []);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load event categories and types."); })
      .finally(() => { if (active) setLoadingCategories(false); });
    return () => { active = false; };
  }, [loggedIn, email, identityToken]);

  useEffect(() => {
    let active = true;
    if (!loggedIn || !email || !Number.isInteger(eventIdNumber) || eventIdNumber < 1) { setLoadingEvent(false); return; }
    fetchMyEventForEdit({ data: { id: eventIdNumber, email, identityToken: identityToken ?? undefined } })
      .then((result) => {
        if (!active) return;
        setExistingEvent(result);
        setDraft({
          title: result.title, description: result.description,
          start_datetime: result.start_datetime.replace(" ", "T").slice(0, 16),
          end_datetime: result.end_datetime.replace(" ", "T").slice(0, 16),
          venue_name: result.venue_name, venue_address: result.venue_address,
          venue_listing_id: result.venue_listing_id || 0, venue_latitude: result.venue_latitude,
          venue_longitude: result.venue_longitude, event_mode: result.event_mode || "in_person",
          ticketing_mode: result.ticketing_mode || "free", category_ids: result.category_ids || (result.category_id ? [result.category_id] : []), event_type_ids: result.event_type_ids || [], venue_type_ids: result.venue_type_ids || [],
          capacity: String(result.capacity ?? 0), organizer_name: result.organizer_name,
          organizer_email: result.organizer_email, organizer_phone: result.organizer_phone,
          instagram_url: result.social_links?.instagram || "", facebook_url: result.social_links?.facebook || "", youtube_url: result.social_links?.youtube || "", twitter_url: result.social_links?.twitter || "",
          things_to_know: result.things_to_know || "", terms_and_conditions: result.terms_and_conditions || "",
        });
        setTickets((result.ticket_types?.length ? result.ticket_types : [blankTicket()]).map((ticket) => ({
          name: ticket.name, price: String(ticket.price), enquire: ticket.enquire === true, quantity: String(ticket.quantity),
          min_per_order: String(ticket.min_per_order), max_per_order: String(ticket.max_per_order), description: ticket.description || "", fast_filling: ticket.fast_filling === true,
        })));
        const savedBookingSites = result.booking_sites ?? [];
        const presetSites = blankBookingSites().map((site) => {
          const saved = savedBookingSites.find((item) => item.name.toLowerCase() === site.name.toLowerCase());
          return saved ? { ...site, enabled: true, url: saved.url } : site;
        });
        const customSites = savedBookingSites.filter((item) => !BOOKING_SITE_PRESETS.some((preset) => preset.name.toLowerCase() === item.name.toLowerCase())).map((item, index) => ({
          id: `custom-saved-${index}`, name: item.name, url: item.url, logo_url: item.logo_url, enabled: true, logoFile: null, custom: true,
        }));
        setBookingSites([...presetSites, ...customSites]);
        if (result.venue_listing_id) setSelectedPlace({ id: result.venue_listing_id, title: result.venue_name, address: result.venue_address, latitude: result.venue_latitude, longitude: result.venue_longitude, image: "" });
        setPlaceQuery(result.venue_name || "");
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load this event."); })
      .finally(() => { if (active) setLoadingEvent(false); });
    return () => { active = false; };
  }, [loggedIn, email, identityToken, eventIdNumber]);

  useEffect(() => {
    setDraft((current) => ({
      ...current,
      organizer_name: current.organizer_name || displayName,
      organizer_email: current.organizer_email || email,
    }));
  }, [displayName, email]);

  function setField<K extends keyof FormDraft>(key: K, value: FormDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function findPlaces() {
    if (placeQuery.trim().length < 2) { setPlaces([]); return; }
    setPlaceLoading(true);
    setError("");
    try {
      const result = await searchEventPlaces({ data: { email, identityToken: identityToken ?? undefined, query: placeQuery.trim() } });
      setPlaces(result.items ?? []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not search Places.");
    } finally {
      setPlaceLoading(false);
    }
  }

  function choosePlace(place: EventPlaceOption) {
    setSelectedPlace(place);
    setField("venue_name", place.title);
    setField("venue_address", place.address || "");
    setField("venue_listing_id", place.id);
    setField("venue_latitude", place.latitude);
    setField("venue_longitude", place.longitude);
    setPlaces([]);
    setPlaceQuery(place.title);
  }

  function clearPlace() {
    setSelectedPlace(null);
    setField("venue_listing_id", 0);
    setField("venue_latitude", null);
    setField("venue_longitude", null);
    setPlaceQuery("");
  }

  function updateBookingSite(id: string, patch: Partial<BookingSiteDraft>) {
    setBookingSites((current) => current.map((site) => site.id === id ? { ...site, ...patch } : site));
  }
  function addCustomBookingSite() {
    setBookingSites((current) => [...current, { id: `custom-${Date.now()}-${current.length}`, name: "", url: "", logo_url: "", enabled: true, logoFile: null, custom: true }]);
  }
  function updateTicket<K extends keyof TicketDraft>(index: number, key: K, value: TicketDraft[K]) {
    setTickets((current) => current.map((ticket, i) => i === index ? { ...ticket, [key]: value } : ticket));
  }

  function validStep(target: number) {
    const panel = document.querySelector<HTMLElement>(`[data-submit-step="${target}"]`);
    if (!panel) return true;
    const fields = Array.from(panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input, textarea, select"));
    for (const field of fields) {
      if (field.disabled || field.type === "file" || field.type === "button" || field.type === "search") continue;
      if (!field.checkValidity()) {
        setStep(target);
        window.setTimeout(() => { field.reportValidity(); field.focus(); }, 0);
        return false;
      }
    }
    if (target === 1 && !draft.description.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").trim()) { setStep(1); setError("Please enter an event description."); return false; }
    if (target === 1 && draft.start_datetime && draft.end_datetime && draft.end_datetime <= draft.start_datetime) {
      setStep(1);
      setError("The event end date and time must be after its start.");
      return false;
    }
    if (target === 2 && draft.venue_listing_id && selectedPlace && selectedPlace.id !== draft.venue_listing_id) {
      setError("Please reselect the Place or clear the Place link.");
      return false;
    }
    return true;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    for (const target of [1, 2, 3]) {
      if (!validStep(target)) return;
    }
    if (tickets.some((ticket) => ticket.enquire) && !draft.organizer_phone.trim()) { setError("Add an organiser mobile number so visitors can call to enquire about ticket prices."); setStep(3); return; }
    const activeBookingSites = bookingSites.filter((site) => site.enabled);
    if (activeBookingSites.some((site) => !site.name.trim() || !(site.url.trim().startsWith("https://") || site.url.trim().startsWith("http://")))) { setError("Enter a valid event URL for every selected booking site."); setStep(2); return; }
    if (activeBookingSites.some((site) => site.custom && !site.logoFile && !site.logo_url)) { setError("Upload a logo for each custom booking site."); setStep(2); return; }
    if (activeBookingSites.some((site) => site.logoFile && site.logoFile.size > 1 * 1024 * 1024)) { setError("Each custom booking site logo must be 1 MB or smaller."); setStep(2); return; }
    if (galleryFiles.length > 8) { setError("Please choose no more than 8 gallery images."); setStep(1); return; }
    const images = [coverFile, ...galleryFiles].filter((file): file is File => Boolean(file));
    if (images.some((file) => file.size > 3 * 1024 * 1024)) {
      setError("Each event image must be 3 MB or smaller. Please resize larger images and try again.");
      setStep(1);
      return;
    }
    if (images.reduce((total, file) => total + file.size, 0) > 12 * 1024 * 1024) {
      setError("Please keep the combined size of your event images under 12 MB so the upload completes reliably.");
      setStep(1);
      return;
    }
    setSaving(true);
    try {
      const coverImageData = coverFile ? await readImage(coverFile) : undefined;
      const galleryImageData = await Promise.all(galleryFiles.map(async (file) => ({ data: await readImage(file), name: file.name })));
      const bookingSitePayload = await Promise.all(activeBookingSites.map(async (site) => ({
        name: site.name.trim(), url: site.url.trim(), ...(site.logo_url ? { logo_url: site.logo_url } : {}),
        ...(site.logoFile ? { logo_data: await readImage(site.logoFile), logo_name: site.logoFile.name } : {}),
      })));
      const payload: NewEventPayload = {
        title: draft.title.trim(),
        description: draft.description.trim(),
        start_datetime: draft.start_datetime,
        end_datetime: draft.end_datetime,
        venue_name: draft.venue_name.trim(),
        venue_address: draft.venue_address.trim(),
        venue_listing_id: draft.venue_listing_id,
        venue_latitude: draft.venue_latitude,
        venue_longitude: draft.venue_longitude,
        event_mode: draft.event_mode,
        ticketing_mode: draft.ticketing_mode,
        category_ids: draft.category_ids,
        event_type_ids: draft.event_type_ids,
        venue_type_ids: draft.venue_type_ids,
        capacity: Math.max(0, Number(draft.capacity) || 0),
        organizer_name: draft.organizer_name.trim(),
        organizer_email: draft.organizer_email.trim(),
        organizer_phone: draft.organizer_phone.trim(),
        social_links: { instagram: draft.instagram_url.trim(), facebook: draft.facebook_url.trim(), youtube: draft.youtube_url.trim(), twitter: draft.twitter_url.trim() },
        things_to_know: draft.things_to_know,
        terms_and_conditions: draft.terms_and_conditions,
        booking_sites: bookingSitePayload,
        ticket_types: tickets.map((ticket) => ({
          name: ticket.name.trim(),
          price: ticket.enquire ? 0 : Math.max(0, Number(ticket.price) || 0),
          enquire: ticket.enquire,
          quantity: Math.max(1, Number(ticket.quantity) || 1),
          min_per_order: Math.max(1, Number(ticket.min_per_order) || 1),
          max_per_order: Math.max(Math.max(1, Number(ticket.min_per_order) || 1), Number(ticket.max_per_order) || 10),
          description: ticket.description.trim(), fast_filling: ticket.fast_filling,
        })),
        ...(coverImageData ? { cover_image_data: coverImageData, cover_image_name: coverFile?.name } : {}),
        ...(galleryImageData.length ? { gallery_images: galleryImageData } : {}),
      };
      const result = await updateMyEvent({ data: { id: eventIdNumber, email, identityToken: identityToken ?? undefined, event: payload } });
      setSuccess(`${result.message}${typeof result.booking_sites_saved === "number" ? ` Saved ${result.booking_sites_saved} external booking site${result.booking_sites_saved === 1 ? "" : "s"}.` : ""}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your event could not be submitted. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
  const labelClass = "block text-sm font-medium";
  const minDate = "2000-01-01T00:00";

  return (
    <PartnerEventEditLayout><div className="mx-auto w-full max-w-5xl py-2 sm:py-3">
      <Link to="/my-events" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My Events</Link>
      <header className="mt-5">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Event dashboard</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">Edit event</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Update your event details. Changes will be sent to the Xplore Pondy team for review.</p>
      </header>

      {!loggedIn ? (
        <section className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
          <CalendarDays className="mx-auto size-9 text-primary" /><h2 className="mt-3 font-semibold">Sign in to submit an event</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to manage your event submissions and registration details.</p>
          <Button className="mt-4" asChild><Link to="/login">Sign in</Link></Button>
        </section>
      ) : success ? (
        <section className="mt-6 rounded-2xl border border-emerald-500/30 bg-card p-6 sm:p-8">
          <CheckCircle2 className="size-10 text-emerald-600" /><h2 className="mt-3 font-display text-2xl font-semibold">Changes submitted for review</h2>
          <p className="mt-2 text-sm text-muted-foreground">{success}</p>
          <div className="mt-5 flex flex-wrap gap-3"><Button asChild><Link to="/my-events">View My Events</Link></Button><Button variant="outline" asChild><Link to="/my-events">Return to My Events</Link></Button></div>
        </section>
      ) : (
        <>
          {existingEvent?.access_role === "owner" && <EventModeratorsManager eventId={eventIdNumber} email={email} identityToken={identityToken ?? undefined} initialEmails={existingEvent.moderator_emails ?? []} />}
          {existingEvent?.access_role === "moderator" && <div className="mt-5 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm"><strong>Event Moderator access</strong><p className="mt-1 text-muted-foreground">You can edit event information and submit changes for approval. Organiser ownership, ticket pricing, payment settings and booking links are controlled by the event owner.</p></div>}
          {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error}</div>}
          {(loadingCategories || loadingEvent) && <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> {loadingEvent ? "Loading event details…" : "Loading event categories…"}</div>}
          <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
            {[
              ["1", "Event details"], ["2", "Tickets"], ["3", "Policies & organiser"],
            ].map(([number, label], index) => {
              const n = index + 1;
              return <button key={number} type="button" onClick={() => { if (n < step || validStep(step)) setStep(n); }} className={`flex items-center gap-2 rounded-xl border px-2 py-3 text-left text-xs transition sm:px-4 sm:text-sm ${step === n ? "border-primary bg-primary/5 text-primary" : step > n ? "border-emerald-500/40 bg-emerald-500/5" : "border-border text-muted-foreground"}`}><span className="flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold">{step > n ? <CheckCircle2 className="size-4" /> : number}</span><span className="font-medium">{label}</span></button>;
            })}
          </div>

          <form noValidate onSubmit={handleSubmit} className="mt-4 space-y-5 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-6">
            <section data-submit-step="1" hidden={step !== 1} className="space-y-5">
              <div><h2 className="font-display text-xl font-semibold">Event details</h2><p className="mt-1 text-sm text-muted-foreground">Tell visitors what your event is about and when it takes place.</p></div>
              <div><label className={labelClass} htmlFor="event-title">Event title *</label><input id="event-title" className={fieldClass} required maxLength={180} value={draft.title} onChange={(e) => setField("title", e.target.value)} placeholder="e.g. Heritage Music Night" /></div>
              <div><label className={labelClass} htmlFor="event-description">Event description *</label><EventDescriptionEditor value={draft.description} onChange={(html) => setField("description", html)} className={fieldClass} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="event-start">Start date and time *</label><input id="event-start" type="datetime-local" min={minDate} className={fieldClass} required value={draft.start_datetime} onChange={(e) => setField("start_datetime", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="event-end">End date and time *</label><input id="event-end" type="datetime-local" min={draft.start_datetime || minDate} className={fieldClass} required value={draft.end_datetime} onChange={(e) => setField("end_datetime", e.target.value)} /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><span className={labelClass}>Event categories</span><p className="mb-2 text-xs text-muted-foreground">Select all categories that apply.</p>{loadingCategories ? <p className="text-sm text-muted-foreground">Loading categories…</p> : categories.length ? <div className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">{categories.map((category) => <label key={category.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 rounded border-input accent-primary" checked={draft.category_ids.includes(category.id)} onChange={(e) => setField("category_ids", e.target.checked ? [...draft.category_ids, category.id] : draft.category_ids.filter((id) => id !== category.id))} /><span>{category.name}</span></label>)}</div> : <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">No event categories are currently available.</p>}</div>
                <div className="sm:col-span-2">
                  <span className={labelClass}>Event type</span>
                  <p className="mb-2 text-xs text-muted-foreground">Select all event types that apply. These options come from the WordPress event_type taxonomy.</p>
                  {loadingCategories ? <p className="text-sm text-muted-foreground">Loading event types…</p> : eventTypes.length ? <div className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">{eventTypes.map((eventType) => <label key={eventType.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 rounded border-input accent-primary" checked={draft.event_type_ids.includes(eventType.id)} onChange={(e) => setField("event_type_ids", e.target.checked ? [...draft.event_type_ids, eventType.id] : draft.event_type_ids.filter((id) => id !== eventType.id))} /><span>{eventType.parent ? "↳ " : ""}{eventType.name}</span></label>)}</div> : <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">No event types are currently available in WordPress.</p>}
                </div>
                <div className="sm:col-span-2"><span className={labelClass}>Venue types</span><p className="mb-2 text-xs text-muted-foreground">Select all venue types that apply.</p>{loadingCategories ? <p className="text-sm text-muted-foreground">Loading venue types…</p> : venueTypes.length ? <div className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-2 lg:grid-cols-3">{venueTypes.map((venueType) => <label key={venueType.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 rounded border-input accent-primary" checked={draft.venue_type_ids.includes(venueType.id)} onChange={(e) => setField("venue_type_ids", e.target.checked ? [...draft.venue_type_ids, venueType.id] : draft.venue_type_ids.filter((id) => id !== venueType.id))} /><span>{venueType.name}</span></label>)}</div> : <p className="rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground">No venue types are currently available in WordPress.</p>}</div><div><label className={labelClass} htmlFor="event-capacity">Capacity (0 = unlimited)</label><input id="event-capacity" type="number" min={0} step={1} className={fieldClass} value={draft.capacity} onChange={(e) => setField("capacity", e.target.value)} /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="event-mode">Event format</label><select id="event-mode" className={fieldClass} value={draft.event_mode} onChange={(e) => setField("event_mode", e.target.value as FormDraft["event_mode"])}><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></select></div>
                <div>{existingEvent?.cover_image && <img src={existingEvent.cover_image} alt="Current event cover" className="mb-2 max-h-40 w-full rounded-xl object-cover" />}<label className={labelClass} htmlFor="event-cover">Event cover image (optional replacement)</label><input id="event-cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className={fieldClass} onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} /><p className="mt-1 text-xs text-muted-foreground">JPEG, PNG, WebP or GIF · max 3 MB</p></div>
              </div>
              <div>{(existingEvent?.gallery_images ?? []).length > 0 && <div className="mb-2 flex flex-wrap gap-2">{existingEvent?.gallery_images.map((image) => <img key={image.id} src={image.thumbnail || image.url} alt={image.alt || "Existing gallery image"} className="size-16 rounded-lg object-cover" />)}</div>}<label className={labelClass} htmlFor="event-gallery">Gallery images (optional replacement)</label><input id="event-gallery" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className={fieldClass} onChange={(e) => setGalleryFiles(Array.from(e.target.files ?? []).slice(0, 8))} /><p className="mt-1 text-xs text-muted-foreground">Up to 8 images, each max 3 MB {galleryFiles.length ? `· ${galleryFiles.length} selected` : ""}</p></div>
              <div className="flex justify-end"><Button type="button" onClick={() => { if (validStep(1)) setStep(2); }}>Next: Tickets <ChevronRight className="ml-2 size-4" /></Button></div>
            </section>

            <section data-submit-step="2" hidden={step !== 2} className="space-y-5">
              <div><h2 className="font-display text-xl font-semibold">Venue and tickets</h2><p className="mt-1 text-sm text-muted-foreground">Link an existing Place to connect your event to Xplore Pondy’s directory, or enter the venue manually.</p></div>
              <div className="rounded-xl border border-border p-4">
                <label className={labelClass} htmlFor="place-search">Find an existing Place</label>
                <div className="mt-1.5 flex gap-2"><input id="place-search" className={fieldClass + " mt-0"} value={placeQuery} onChange={(e) => setPlaceQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void findPlaces(); } }} placeholder="Search places, cafés, venues…" /><Button type="button" variant="outline" disabled={placeLoading || placeQuery.trim().length < 2} onClick={() => void findPlaces()}>{placeLoading ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}<span className="ml-2 hidden sm:inline">Search</span></Button></div>
                {places.length > 0 && <div className="mt-2 divide-y rounded-xl border border-border">{places.map((place) => <button type="button" key={place.id} onClick={() => choosePlace(place)} className="flex w-full items-start gap-3 p-3 text-left hover:bg-muted/60">{place.image ? <img src={place.image} alt="" className="size-12 rounded-lg object-cover" /> : <MapPin className="mt-1 size-5 shrink-0 text-primary" />}<span className="min-w-0"><strong className="block text-sm">{place.title}</strong><span className="mt-0.5 block text-xs text-muted-foreground">{place.address || "Address not listed"}</span></span></button>)}</div>}
                {selectedPlace && <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="size-4" /> Linked to {selectedPlace.title}<button type="button" onClick={clearPlace} className="ml-auto underline">Unlink</button></p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="venue-name">Venue name *</label><input id="venue-name" className={fieldClass} required maxLength={180} value={draft.venue_name} onChange={(e) => { setField("venue_name", e.target.value); if (selectedPlace && e.target.value !== selectedPlace.title) clearPlace(); }} placeholder="Enter venue name" /></div>
                <div><label className={labelClass} htmlFor="venue-address">Venue address</label><input id="venue-address" className={fieldClass} maxLength={250} value={draft.venue_address} onChange={(e) => setField("venue_address", e.target.value)} placeholder="Street, area, city" /></div>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">Ticket types</h3><p className="mt-1 text-xs text-muted-foreground">Paid checkout is not enabled yet; paid-ticket settings can be saved for review.</p></div><Button type="button" variant="outline" size="sm" disabled={tickets.length >= 20} onClick={() => setTickets((current) => [...current, { ...blankTicket(), name: "" }])}><Plus className="mr-1 size-4" /> Add ticket</Button></div>
                <div className="mt-3 max-w-sm"><label className={labelClass} htmlFor="ticketing-mode">Registration mode</label><select id="ticketing-mode" className={fieldClass} value={draft.ticketing_mode} onChange={(e) => setField("ticketing_mode", e.target.value as FormDraft["ticketing_mode"])}><option value="free">Free registration</option><option value="paid">Paid tickets</option><option value="external">External registration</option></select></div>
              <div className="mt-3 space-y-3">{tickets.map((ticket, index) => <div key={index} className="rounded-xl border border-border p-3">
                  <div className="mb-3 flex items-center justify-between"><span className="text-sm font-semibold">Ticket type {index + 1}</span><Button type="button" variant="ghost" size="sm" disabled={tickets.length === 1} onClick={() => setTickets((current) => current.filter((_, i) => i !== index))}><Trash2 className="mr-1 size-3.5" /> Remove</Button></div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div><label className={labelClass}>Ticket name *</label><input className={fieldClass} required maxLength={100} value={ticket.name} onChange={(e) => updateTicket(index, "name", e.target.value)} /></div>
                    <div><label className={labelClass}>Price (INR ₹)</label><input className={fieldClass} type="number" min={0} step="0.01" required={!ticket.enquire} disabled={ticket.enquire} value={ticket.enquire ? "" : ticket.price} placeholder={ticket.enquire ? "Price on enquiry" : "Enter ticket price"} onChange={(e) => updateTicket(index, "price", e.target.value)} /></div>
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ticket.enquire} onChange={(e) => updateTicket(index, "enquire", e.target.checked)} className="size-4 rounded border-input accent-primary" /> Price not disclosed — show Enquire / Call</label>
                    <div><label className={labelClass}>Quantity offered *</label><input className={fieldClass} type="number" min={1} step={1} required value={ticket.quantity} onChange={(e) => updateTicket(index, "quantity", e.target.value)} /></div>
                    <div><label className={labelClass}>Minimum per order</label><input className={fieldClass} type="number" min={1} max={100} value={ticket.min_per_order} onChange={(e) => updateTicket(index, "min_per_order", e.target.value)} /></div>
                    <div><label className={labelClass}>Maximum per order</label><input className={fieldClass} type="number" min={1} max={100} value={ticket.max_per_order} onChange={(e) => updateTicket(index, "max_per_order", e.target.value)} /></div>
                    <div className="sm:col-span-2"><label className={labelClass}>Ticket description / inclusions</label><textarea className={fieldClass} rows={3} maxLength={2000} value={ticket.description} onChange={(e) => updateTicket(index, "description", e.target.value)} placeholder={"Entry inclusions\nAccess details\nFood and drink information"} /></div>
                    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={ticket.fast_filling} onChange={(e) => updateTicket(index, "fast_filling", e.target.checked)} className="size-4 rounded border-input accent-primary" /> Show Fast Filling badge on this ticket</label>
                  </div>
                </div>)}</div>
                <div className="mt-3 flex justify-start"><Button type="button" variant="outline" size="sm" disabled={tickets.length >= 20} onClick={() => setTickets((current) => [...current, { ...blankTicket(), name: "" }])}><Plus className="mr-1 size-4" /> Add ticket</Button></div>
              </div>
              <div className="border-t border-border pt-4">
                <div><h3 className="font-semibold">External booking sites</h3><p className="mt-1 text-xs text-muted-foreground">Select the platforms where this event is listed. Each selected platform will appear as a logo link on the public event page.</p></div>
                <div className="mt-3 space-y-3">
                  {bookingSites.map((site) => <div key={site.id} className="rounded-xl border border-border p-3">
                    <label className="flex items-center gap-3">
                      <input type="checkbox" checked={site.enabled} onChange={(e) => updateBookingSite(site.id, { enabled: e.target.checked })} className="size-4 rounded border-input accent-primary" />
                      {site.logo_url && <img src={site.logo_url} alt="" className="h-8 w-20 rounded object-contain" />}
                      <span className="text-sm font-medium">{site.custom ? (site.name || "Custom booking site") : site.name}</span>
                    </label>
                    {site.enabled && <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {site.custom && <div><label className={labelClass}>Booking site name *</label><input className={fieldClass} value={site.name} onChange={(e) => updateBookingSite(site.id, { name: e.target.value })} placeholder="Booking platform name" /></div>}
                      <div className={site.custom ? "" : "sm:col-span-2"}><label className={labelClass}>Event page URL *</label><input className={fieldClass} type="url" required value={site.url} onChange={(e) => updateBookingSite(site.id, { url: e.target.value })} placeholder="https://..." /></div>
                      {site.custom && <div><label className={labelClass}>Booking site logo *</label><input className={fieldClass} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => updateBookingSite(site.id, { logoFile: e.target.files?.[0] ?? null })} /><p className="mt-1 text-xs text-muted-foreground">{site.logoFile?.name || (site.logo_url ? "Existing logo retained" : "PNG, JPG or WebP · max 1 MB")}</p></div>}
                      {site.custom && <div className="flex items-end"><Button type="button" variant="ghost" size="sm" onClick={() => setBookingSites((current) => current.filter((item) => item.id !== site.id))}><Trash2 className="mr-1 size-4" /> Remove site</Button></div>}
                    </div>}
                  </div>)}
                </div>
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addCustomBookingSite}><Plus className="mr-1 size-4" /> Add booking site</Button>
              </div>
              <div className="flex flex-wrap justify-between gap-3"><Button type="button" variant="outline" onClick={() => setStep(1)}><ChevronLeft className="mr-2 size-4" /> Back</Button><Button type="button" onClick={() => { if (validStep(2)) setStep(3); }}>Next: Policies & organiser <ChevronRight className="ml-2 size-4" /></Button></div>
            </section>

            <section data-submit-step="3" hidden={step !== 3} className="space-y-5">
              <div><h2 className="font-display text-xl font-semibold">Policies and organiser</h2><p className="mt-1 text-sm text-muted-foreground">Give visitors the key details they need before attending.</p></div>
              <div><label className={labelClass} htmlFor="event-rules">Things to know <span className="font-normal text-muted-foreground">(one item per line)</span></label><textarea id="event-rules" className={fieldClass} rows={4} value={draft.things_to_know} onChange={(e) => setField("things_to_know", e.target.value)} placeholder={"Age restrictions\nEntry requirements\nWhat to bring"} /></div>
              <div><label className={labelClass} htmlFor="event-terms">Terms and conditions <span className="font-normal text-muted-foreground">(one term per line)</span></label><textarea id="event-terms" className={fieldClass} rows={4} value={draft.terms_and_conditions} onChange={(e) => setField("terms_and_conditions", e.target.value)} placeholder={"Tickets are subject to venue rules.\nPlease arrive before the event starts."} /></div>
              <div className="border-t border-border pt-4"><h3 className="font-semibold">Organiser information</h3><div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="organizer-name">Organiser name *</label><input id="organizer-name" className={fieldClass} required maxLength={180} value={draft.organizer_name} onChange={(e) => setField("organizer_name", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="organizer-email">Organiser email *</label><input id="organizer-email" type="email" className={fieldClass} required maxLength={254} value={draft.organizer_email} onChange={(e) => setField("organizer_email", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="organizer-phone">Organiser phone</label><input id="organizer-phone" type="tel" className={fieldClass} maxLength={40} value={draft.organizer_phone} onChange={(e) => setField("organizer_phone", e.target.value)} /></div>
              </div></div>
              <div className="border-t border-border pt-4">
                <h3 className="font-semibold">Event social media links <span className="font-normal text-xs text-muted-foreground">(optional)</span></h3>
                <p className="mt-1 text-xs text-muted-foreground">Add the official social profiles for this event. Visitors can use these links to follow event updates.</p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div><label className={labelClass} htmlFor="event-instagram">Instagram</label><input id="event-instagram" type="url" className={fieldClass} maxLength={2048} value={draft.instagram_url} onChange={(e) => setField("instagram_url", e.target.value)} placeholder="https://www.instagram.com/your-event" /></div>
                  <div><label className={labelClass} htmlFor="event-facebook">Facebook</label><input id="event-facebook" type="url" className={fieldClass} maxLength={2048} value={draft.facebook_url} onChange={(e) => setField("facebook_url", e.target.value)} placeholder="https://www.facebook.com/your-event" /></div>
                  <div><label className={labelClass} htmlFor="event-youtube">YouTube</label><input id="event-youtube" type="url" className={fieldClass} maxLength={2048} value={draft.youtube_url} onChange={(e) => setField("youtube_url", e.target.value)} placeholder="https://www.youtube.com/@your-channel" /></div>
                  <div><label className={labelClass} htmlFor="event-twitter">X (Twitter)</label><input id="event-twitter" type="url" className={fieldClass} maxLength={2048} value={draft.twitter_url} onChange={(e) => setField("twitter_url", e.target.value)} placeholder="https://x.com/your-event" /></div>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground"><ShieldCheck className="mr-2 inline size-4" />Your changes will be submitted for Administrator approval. The currently published event will remain visible while your changes are reviewed; approved changes will then replace the live version. Paid checkout is not enabled yet.</div>
              <div className="flex flex-wrap justify-between gap-3"><Button type="button" variant="outline" onClick={() => setStep(2)}><ChevronLeft className="mr-2 size-4" /> Back</Button><Button type="submit" disabled={saving || loadingCategories || loadingEvent || !existingEvent}>{saving ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}{saving ? "Submitting changes…" : "Submit changes for review"}</Button></div>
            </section>
          </form>
        </>
      )}
    </div></PartnerEventEditLayout>
  );
}
