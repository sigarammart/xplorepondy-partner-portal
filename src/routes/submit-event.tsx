import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, MapPin, Plus, Search, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { RichTextDescription } from "@/components/rich-text-description";
import { useAppLoggedIn } from "@/lib/app-session";
import { fetchEventCategories, fetchEventTypes, fetchVenueTypes, searchEventPlaces, submitEventFromApp, type EventCategoryOption, type EventTypeOption, type EventPlaceOption, type NewEventPayload } from "@/lib/events-api";
import { useSession } from "@/store/session";

export const Route = createFileRoute("/submit-event")({ component: SubmitEventPage });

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
const ORGANIZER_TERMS_VERSION = "2026-12-19";
const ORGANIZER_TERMS_TEXT = "Xplore Pondy – Event Organizer Terms & Conditions\nEffective Date: 19 December 2026\nPlatform: Xplore Pondy | Website: https://xplorepondy.com\n\nBy registering as an Event Organizer and listing an event on Xplore Pondy, you agree to these Terms & Conditions.\n\n1. ROLE OF THE PLATFORM\n1.1 Xplore Pondy operates as an online event discovery, marketing and, where enabled, ticketing intermediary facilitating interactions and transactions between Organizers and ticket buyers (Attendees).\n1.2 Xplore Pondy is not the creator, host, venue owner or manager of any event. The Organizer remains responsible for event planning, execution, safety, quality and delivery, subject to applicable law and the specific services Xplore Pondy expressly agrees to provide.\n\n2. ORGANIZER ELIGIBILITY & ACCOUNT RESPONSIBILITY\n2.1 You represent that you are at least 18 years old and have legal authority to enter into this Agreement for yourself or the business you represent.\n2.2 You must provide accurate identity, KYC, business registration, PAN, bank account and GST details, where applicable, before receiving any payout.\n2.3 You are responsible for keeping your Organizer account credentials confidential and for activities carried out through your account. Notify Xplore Pondy promptly if you suspect unauthorised access.\n\n3. EVENT LISTINGS, PRICING & INVENTORY\n3.1 You must provide truthful, complete and current event information, including date, time, venue, age restrictions, inclusions, ticket prices, availability and refund rules. You must promptly update Xplore Pondy about material changes.\n3.2 Unless otherwise agreed in writing, ticket prices on Xplore Pondy must not exceed prices offered through your own channels, competing platforms or the venue box office for the same ticket tier.\n3.3 You must honour all valid tickets issued for your event. You must not withdraw or reduce allocated ticket inventory without prior written notice and coordination with Xplore Pondy.\n\n4. STATUTORY LICENCES, PERMITS & COMPLIANCE\n4.1 You are solely responsible for obtaining and maintaining all governmental, municipal, venue and third-party permissions required to host the event in India, including, where applicable: Police, Fire and local municipal permissions or NOCs; excise and liquor permits; copyright and public-performance music licences (including applicable PPL, IPRS, Novex or other rights-holder licences); and crowd management, medical, accessibility and venue-safety clearances.\n4.2 Xplore Pondy may request copies of relevant licences and permissions and may suspend or remove an event listing if required documentation is missing or compliance concerns arise.\n\n5. FEES, TAXES & PAYOUT SETTLEMENTS\n5.1 Any platform commission, service fee and payment-gateway or convenience fee will be disclosed and agreed in writing before the applicable ticket sales or payout arrangement. Event-specific commercial terms agreed in writing form part of this Agreement.\n5.2 Applicable taxes, including GST, will be charged or withheld as required by prevailing law. Payouts may be subject to applicable TDS, GST TCS and other statutory deductions.\n5.3 Where Xplore Pondy processes ticket payments, net ticket proceeds and settlement timelines will be calculated and communicated in the applicable written commercial arrangement, after agreed commissions, fees, taxes, refunds and chargebacks.\n5.4 Any reserve or holdback for chargebacks, disputes or pending refund claims will apply only where disclosed and agreed in the applicable written commercial arrangement or required by law.\n\n6. CANCELLATIONS, POSTPONEMENTS & REFUNDS\n6.1 If you cancel, postpone or materially change an event, including its headline artist, date or venue, you must notify Xplore Pondy immediately in writing and provide accurate information for Attendees.\n6.2 You are responsible for attendee refunds arising from cancellation, postponement or non-delivery, subject to applicable law and the agreed ticketing arrangement. If ticket proceeds have already been paid to you, you must promptly return amounts reasonably required to process valid refunds within the timeline notified by Xplore Pondy.\n6.3 Treatment of platform commissions and payment-gateway charges for Organizer-initiated cancellations will follow the applicable written commercial arrangement and applicable law.\n6.4 For force majeure events beyond reasonable control, including natural disasters, government restrictions or public-health emergencies, refund handling will follow applicable law and the refund policy communicated to Attendees.\n\n7. INTELLECTUAL PROPERTY & PROMOTIONAL RIGHTS\n7.1 You warrant that you own or have obtained all necessary rights and permissions for the event name, logos, posters, artist images, videos and promotional content uploaded to Xplore Pondy.\n7.2 You grant Xplore Pondy a non-exclusive, royalty-free, worldwide licence to use, reproduce, display and distribute submitted event content on its website, applications, social media and marketing channels for platform operation and event promotion.\n\n8. ATTENDEE DATA & PRIVACY\n8.1 Where attendee information is shared with you, it may be used only to manage event entry, communicate essential event information and perform event operations.\n8.2 You must comply with applicable privacy and data-protection laws, including the Digital Personal Data Protection Act, 2023, to the extent in force and applicable. You must not sell, rent, disclose, spam or misuse attendee personal data and must protect it against unauthorised access.\n\n9. INDEMNIFICATION & LIMITATION OF LIABILITY\n9.1 To the extent permitted by law, you agree to indemnify and hold harmless Xplore Pondy, its owners, employees and affiliates against third-party claims, losses, damages, penalties and reasonable legal costs arising from your event, personal injury or property damage at the event, your breach of this Agreement, infringement of third-party rights, or failure to obtain required permits, except to the extent caused by the indemnified party's negligence, wilful misconduct or breach of law.\n9.2 To the maximum extent permitted by applicable law, Xplore Pondy's aggregate liability arising from a specific event will not exceed the platform fees actually retained by Xplore Pondy for that event. This limitation does not apply where prohibited by law.\n\n10. TERMINATION & SUSPENSION\n10.1 Xplore Pondy may suspend or remove an event listing, restrict Organizer account access or withhold a payout where reasonably necessary to investigate suspected fraud, misrepresentation, unlawful activity, safety risks or a breach of these Terms, subject to applicable law and any required notice or process.\n\n11. GOVERNING LAW & DISPUTE RESOLUTION\n11.1 This Agreement is governed by the laws of India.\n11.2 Subject to mandatory legal rights or jurisdiction, courts having competent jurisdiction in Puducherry, India, will have jurisdiction over disputes arising from this Agreement.\n\n12. ORGANIZER CONFIRMATION\nBy selecting the acceptance checkbox and submitting your event, you confirm that you have read, understood and agree to these Event Organizer Terms & Conditions and that you are authorised to accept them on behalf of the Organizer.";
const STANDARD_EVENT_TERMS = "Tickets for this event are available for purchase exclusively through the SkillBox platform.\n\nPlease keep your ticket QR code ready for check-in at the venue. Attendees are advised to arrive on time to ensure a smooth entry process and avoid delays due to security or ticket verification procedures.\n\nThe event entry QR code will be available only through the SkillBox mobile application. Ticket holders must download the SkillBox App and log in using the same email address and/or mobile number used at the time of booking to access their ticket and QR code. Failure to access the QR code due to non-compliance with this requirement shall not be the responsibility of SkillBox or the Event Organizer.\n\nAll attendees must carry a valid government-recognized photo identification document for identity and age verification purposes, including but not limited to an Aadhaar Card, Driving License, Passport, or PAN Card.\n\nAlcoholic beverages may only be purchased and consumed by individuals who are of legal drinking age, as determined by the venue's policies and the applicable laws of the territory in which the event is held. All alcohol-related regulations shall be governed by the laws applicable at the event location.\n\nAttendees may be photographed, filmed, videographed, or sound recorded during the event. Such recordings may be used by the Event Organizer and its affiliates for promotional, advertising, marketing, security, broadcast, publication, archival, or commercial purposes without any further consent, compensation, or notice to attendees.\n\nThe Event Organizer reserves the right to refuse admission or remove any attendee from the venue if such attendee is found to be acting in a disruptive, unlawful, dangerous, intoxicated, abusive, or otherwise inappropriate manner. No refund shall be issued in such cases.\n\nTickets are non-refundable and non-transferable. Lost, stolen, damaged, duplicated, or tampered tickets may be rendered invalid at the sole discretion of the Event Organizer.\n\nIn the event of cancellation, postponement, rescheduling, venue change, artist lineup modification, or any other event-related change, the ticket shall remain valid as determined by the Event Organizer. Except where specifically required by applicable law, neither SkillBox nor the Event Organizer shall be liable for any additional compensation, reimbursement, or consequential losses.\n\nThe Event Organizer shall not be liable for any cancellation, delay, interruption, or modification of the event due to circumstances beyond its reasonable control, including but not limited to acts of God, natural disasters, extreme weather conditions, government restrictions, public health emergencies, strikes, labor disputes, civil unrest, terrorism, war, or other force majeure events.\n\nBy attending the event, each attendee agrees to indemnify, defend, and hold harmless the Event Organizer, venue owners, artists, sponsors, partners, contractors, employees, agents, and representatives from and against any claims, losses, damages, liabilities, costs, and expenses arising from the attendee's actions, omissions, misconduct, negligence, or violation of these Terms & Conditions.\n\nNo refund or replacement will be provided for a purchased ticket. Tickets are for personal use only and must not be transferred in breach of the applicable terms. A breach of this condition may entitle the organizer to cancel the tickets without prior notification, refund, compensation, or liability.\n\nPlease do not carry dangerous or potentially hazardous objects, including but not limited to weapons, knives, guns, fireworks, laser devices, and bottles, to the venue. Such items may be removed, and attendees may be refused entry or ejected.\n\nThe sponsors, bands, organizers, and management are not responsible for any injury or damage that may occur during or at the event.\n\nNo liability or claims arising from the consumption of food, drink, or any other substance will be entertained by the management, to the extent permitted by applicable law.\n\nParking near or at the event premises is at the risk of the vehicle owner.\n\nBy attending, ticket holders grant the organizers the right to use recordings of their appearance, including video and still footage, in any media globally for broadcast, advertising, publicity, and promotional purposes, without further approval or compensation, subject to applicable law.\n\nThe management reserves the exclusive right, without refund or other recourse, to refuse admission to anyone found to be in breach of these terms and conditions, including ejecting ticket holders from the venue after entry.";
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

function SubmitEventPage() {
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
  const [saving, setSaving] = useState(false);
  const [organizerTermsAccepted, setOrganizerTermsAccepted] = useState(false);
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
    if (target === 1 && !draft.description.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()) {
      setStep(1);
      setError("Enter an event description before continuing.");
      return false;
    }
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
    if (!organizerTermsAccepted) { setError("Please read and accept the Event Organizer Terms & Conditions before submitting."); setStep(3); return; }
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
        organizer_terms_accepted: true,
        organizer_terms_version: ORGANIZER_TERMS_VERSION,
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
      const result = await submitEventFromApp({ data: { email, identityToken: identityToken ?? undefined, event: payload } });
      setSuccess(result.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your event could not be submitted. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const fieldClass = "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";
  const labelClass = "block text-sm font-medium";
  const minDate = localDateTime();

  return (
    <main className="mx-auto max-w-4xl px-1 py-5 sm:py-8">
      <Link to="/my-events" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> My Events</Link>
      <header className="mt-5">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-primary">Event dashboard</p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">Submit an event</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Share your event with Pondicherry visitors. Your submission will be reviewed by the Xplore Pondy team before it goes live.</p>
      </header>

      {!loggedIn ? (
        <section className="mt-6 rounded-2xl border border-border bg-card p-6 text-center">
          <CalendarDays className="mx-auto size-9 text-primary" /><h2 className="mt-3 font-semibold">Sign in to submit an event</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to manage your event submissions and registration details.</p>
          <Button className="mt-4" asChild><Link to="/login">Sign in</Link></Button>
        </section>
      ) : success ? (
        <section className="mt-6 rounded-2xl border border-emerald-500/30 bg-card p-6 sm:p-8">
          <CheckCircle2 className="size-10 text-emerald-600" /><h2 className="mt-3 font-display text-2xl font-semibold">Event submitted successfully</h2>
          <p className="mt-2 text-sm text-muted-foreground">{success}</p>
          <div className="mt-5 flex flex-wrap gap-3"><Button asChild><Link to="/my-events">View My Events</Link></Button><Button variant="outline" onClick={() => window.location.reload()}>Submit another event</Button></div>
        </section>
      ) : (
        <>
          {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error}</div>}
          {loadingCategories && <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" /> Loading event categories…</div>}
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
              <div><RichTextDescription id="event-description" label="Event description *" value={draft.description} onChange={(value) => setField("description", value)} placeholder="Describe the event, highlights and what visitors can expect…" maxLength={20000} /></div>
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
              <div role="note" aria-label="Important event image branding policy" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-100">
                <p className="font-semibold">Important</p>
                <p className="mt-1">Event cover images must NOT contain logos or branding of third-party ticketing platforms or competitors. Violation may result in a <strong>15% fine per ticket</strong>.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="event-mode">Event format</label><select id="event-mode" className={fieldClass} value={draft.event_mode} onChange={(e) => setField("event_mode", e.target.value as FormDraft["event_mode"])}><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></select></div>
                <div><label className={labelClass} htmlFor="event-cover">Event cover image</label><input id="event-cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className={fieldClass} onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} /><p className="mt-1 text-xs text-muted-foreground">JPEG, PNG, WebP or GIF · max 3 MB</p></div>
              </div>
              <div><label className={labelClass} htmlFor="event-gallery">Gallery images</label><input id="event-gallery" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" className={fieldClass} onChange={(e) => setGalleryFiles(Array.from(e.target.files ?? []).slice(0, 8))} /><p className="mt-1 text-xs text-muted-foreground">Up to 8 images, each max 3 MB {galleryFiles.length ? `· ${galleryFiles.length} selected` : ""}</p></div>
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
              <div><div className="flex flex-wrap items-center justify-between gap-2"><label className={labelClass} htmlFor="event-terms">Terms and conditions <span className="font-normal text-muted-foreground">(optional)</span></label><Button type="button" variant="outline" size="sm" onClick={() => setField("terms_and_conditions", STANDARD_EVENT_TERMS)}>Use standard event terms</Button></div><p className="mt-1 text-xs text-muted-foreground">Insert the suggested ticketing, entry, safety, refund and event policy terms, then edit them to match your event, ticketing provider and local requirements.</p><textarea id="event-terms" className={fieldClass} rows={10} maxLength={5000} value={draft.terms_and_conditions} onChange={(e) => setField("terms_and_conditions", e.target.value)} placeholder={"Add your event terms and conditions here…"} /></div>
              <div className="border-t border-border pt-4"><h3 className="font-semibold">Organiser information</h3><div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div><label className={labelClass} htmlFor="organizer-name">Organiser name *</label><input id="organizer-name" className={fieldClass} required maxLength={180} value={draft.organizer_name} onChange={(e) => setField("organizer_name", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="organizer-email">Organiser email *</label><input id="organizer-email" type="email" className={fieldClass} required maxLength={254} value={draft.organizer_email} onChange={(e) => setField("organizer_email", e.target.value)} /></div>
                <div><label className={labelClass} htmlFor="organizer-phone">Organiser phone</label><input id="organizer-phone" type="tel" className={fieldClass} maxLength={40} value={draft.organizer_phone} onChange={(e) => setField("organizer_phone", e.target.value)} /></div>
               </div>
               <div className="border-t border-border pt-4">
                 <h3 className="font-semibold">Event social media links <span className="text-xs font-normal text-muted-foreground">(optional)</span></h3>
                 <p className="mt-1 text-xs text-muted-foreground">Add official profiles so visitors can follow event updates.</p>
                 <div className="mt-3 grid gap-4 sm:grid-cols-2">
                   <div><label className={labelClass} htmlFor="event-instagram">Instagram</label><input id="event-instagram" type="url" className={fieldClass} maxLength={2048} value={draft.instagram_url} onChange={(e) => setField("instagram_url", e.target.value)} placeholder="https://www.instagram.com/your-event" /></div>
                   <div><label className={labelClass} htmlFor="event-facebook">Facebook</label><input id="event-facebook" type="url" className={fieldClass} maxLength={2048} value={draft.facebook_url} onChange={(e) => setField("facebook_url", e.target.value)} placeholder="https://www.facebook.com/your-event" /></div>
                   <div><label className={labelClass} htmlFor="event-youtube">YouTube</label><input id="event-youtube" type="url" className={fieldClass} maxLength={2048} value={draft.youtube_url} onChange={(e) => setField("youtube_url", e.target.value)} placeholder="https://www.youtube.com/@your-channel" /></div>
                   <div><label className={labelClass} htmlFor="event-twitter">X (Twitter)</label><input id="event-twitter" type="url" className={fieldClass} maxLength={2048} value={draft.twitter_url} onChange={(e) => setField("twitter_url", e.target.value)} placeholder="https://x.com/your-event" /></div>
                 </div>
               </div>
              </div></div>
              <section aria-labelledby="organizer-agreement-heading" className="space-y-3 border-t border-border pt-5">
                <div><h3 id="organizer-agreement-heading" className="font-display text-lg font-semibold">Event Organizer Terms &amp; Conditions <span className="text-destructive">*</span></h3><p className="mt-1 text-sm text-muted-foreground">Please read the agreement. Acceptance is required before your event can be submitted.</p></div>
                <div tabIndex={0} aria-label="Event Organizer Terms and Conditions" className="max-h-80 overflow-y-auto rounded-xl border border-border bg-muted/30 p-4 text-sm leading-6 whitespace-pre-wrap">{ORGANIZER_TERMS_TEXT}</div>
                <label className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={organizerTermsAccepted} onChange={(e) => setOrganizerTermsAccepted(e.target.checked)} required /><span>I have read, understood and agree to the Xplore Pondy Event Organizer Terms &amp; Conditions. I confirm that I am authorised to accept this agreement on behalf of the Organizer.</span></label>
              </section>
              <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground"><ShieldCheck className="mr-2 inline size-4" />Your event will be saved as Pending review. The Xplore Pondy team must approve it before it appears publicly. Paid checkout is not enabled yet.</div>
              <div className="flex flex-wrap justify-between gap-3"><Button type="button" variant="outline" onClick={() => setStep(2)}><ChevronLeft className="mr-2 size-4" /> Back</Button><Button type="submit" disabled={saving || loadingCategories || !organizerTermsAccepted}>{saving ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}{saving ? "Submitting event…" : "Submit event for review"}</Button></div>
            </section>
          </form>
        </>
      )}
    </main>
  );
}
