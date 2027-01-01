import { useEffect, useRef, useState, type FormEvent } from "react";
import { MapPin, LoaderCircle, ChevronLeft, ChevronRight, Search, ShieldCheck, Bold, Italic, Underline, List, ListOrdered, Link2, Heading2, Quote, RemoveFormatting } from "lucide-react";
import { resolvePlace, searchGooglePlacesOnly, type PlaceSuggestion } from "@/lib/places";
import { CheckCircle2, ClipboardList, ExternalLink, FilePlus2, Pencil, RefreshCw, Store, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createOwnerListingSubmission, fetchAdminListingDetail, fetchAdminListings, fetchOwnerListingFormSchema, fetchOwnerListings, searchAdminListings, searchClaimableListings, submitOwnerListingClaim, submitOwnerListingEdit, uploadOwnerListingImage, type ClaimableListing } from "@/lib/owner-listings";

type OwnerManagedListing = {
  id: number; title: string; description?: string; status: string; url?: string; owner_email?: string; author_email?: string; email?: string; owner?: { email?: string }; author?: { email?: string };
  modified_gmt?: string; featured_image?: string | null;
  fields?: Record<string, unknown>;
  can_propose_edit?: boolean;
  categories?: Record<string, Array<{ id: number; name: string; slug: string }>>;
};
type OwnerSubmission = {
  id: number; title: string; status: string; kind: string; target_listing_id: number;
  created_gmt?: string; review_note?: string; submitted_fields?: string[];
};
type ListingsResponse = { items: OwnerManagedListing[]; submissions: OwnerSubmission[] };
type FormField = { id: string; label: string; type: string; groups?: string[]; options?: Array<{ value: string; label: string }> };
type CategoryFieldGroup = { id: string; label: string; category_ids: number[]; fields: string[] };
type FormSchema = {
  fields: FormField[];
  category_field_groups?: CategoryFieldGroup[];
  taxonomies: Record<string, Array<{ id: number; name: string; slug: string; parent: number }>>;
};

function matchingCategoryFieldGroups(schema: FormSchema | null, selectedCategoryIds: number[]): CategoryFieldGroup[] {
  if (!schema || selectedCategoryIds.length === 0) return [];
  const terms = schema.taxonomies.listing_category ?? [];
  const byId = new Map(terms.map((term) => [term.id, term]));
  const selectedAndAncestorIds = new Set<number>();
  for (const selectedId of selectedCategoryIds) {
    let term = byId.get(Number(selectedId));
    while (term && !selectedAndAncestorIds.has(term.id)) {
      selectedAndAncestorIds.add(term.id);
      term = term.parent ? byId.get(term.parent) : undefined;
    }
  }
  return (schema.category_field_groups ?? []).filter((group) =>
    group.category_ids.some((categoryId) => selectedAndAncestorIds.has(Number(categoryId)))
  );
}

function normalizeCategoryCheckboxValues(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap((item) => normalizeCategoryCheckboxValues(item));
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, item]) => {
      if (item === true || ["1", "true", "yes", "on"].includes(String(item).toLowerCase())) return [key];
      if (item === false || item == null || item === "" || item === 0 || item === "0") return [];
      return [String(item)];
    });
  }
  if (value == null || value === "" || value === false || value === 0 || value === "0") return [];
  return [String(value)];
}


function RichTextDescription({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastValueRef = useRef(value);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.innerHTML !== value) editor.innerHTML = value;
    lastValueRef.current = value;
  }, [value]);

  function runCommand(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    const next = editorRef.current?.innerHTML ?? "";
    lastValueRef.current = next;
    onChange(next);
  }

  function insertLink() {
    const raw = window.prompt("Enter the link URL (https://…)");
    if (!raw) return;
    const url = raw.trim();
    if (!/^https?:\/\//i.test(url)) {
      window.alert("Please enter a complete http:// or https:// URL.");
      return;
    }
    runCommand("createLink", url);
  }

  const tools = [
    { label: "Bold", icon: Bold, action: () => runCommand("bold") },
    { label: "Italic", icon: Italic, action: () => runCommand("italic") },
    { label: "Underline", icon: Underline, action: () => runCommand("underline") },
    { label: "Heading", icon: Heading2, action: () => runCommand("formatBlock", "<h3>") },
    { label: "Bulleted list", icon: List, action: () => runCommand("insertUnorderedList") },
    { label: "Numbered list", icon: ListOrdered, action: () => runCommand("insertOrderedList") },
    { label: "Quote", icon: Quote, action: () => runCommand("formatBlock", "<blockquote>") },
    { label: "Link", icon: Link2, action: insertLink },
    { label: "Clear formatting", icon: RemoveFormatting, action: () => runCommand("removeFormat") },
  ];

  return <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-background">
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2" role="toolbar" aria-label="Description formatting">
      {tools.map(({ label, icon: Icon, action }) => <button key={label} type="button" title={label} aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={action} className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><Icon className="size-4"/></button>)}
    </div>
    <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label="Listing description" aria-multiline="true" data-placeholder="Describe the place or service" onInput={(event) => { const next = event.currentTarget.innerHTML; lastValueRef.current = next; onChange(next); }} onBlur={(event) => { const next = event.currentTarget.innerHTML; lastValueRef.current = next; onChange(next); }} className="listing-description-editor min-h-40 max-h-80 overflow-y-auto px-3 py-3 text-sm leading-6 text-foreground outline-none" />
    <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground"><span>Use the toolbar to format your description.</span><span>{value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").length.toLocaleString()} / 12,000</span></div>
  </div>;
}

async function fileToBase64(file: File): Promise<string> { return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error("Could not read image file.")); reader.onload = () => { const result = String(reader.result ?? ""); resolve(result.slice(result.indexOf(",") + 1)); }; reader.readAsDataURL(file); }); }

const EDITABLE_FIELDS = [
  { key: "phone", label: "Contact phone", placeholder: "Business phone number" },
  { key: "website", label: "Website", placeholder: "https://example.com" },
  { key: "email", label: "Business email", placeholder: "contact@example.com" },
  { key: "facebook", label: "Facebook page", placeholder: "https://facebook.com/yourbusiness" },
  { key: "instagram", label: "Instagram profile", placeholder: "https://instagram.com/yourbusiness" },
  { key: "price_min", label: "Minimum price", placeholder: "e.g. 100" },
  { key: "price_max", label: "Maximum price", placeholder: "e.g. 1000" },
  { key: "listing_tagline", label: "Short tagline", placeholder: "A short introduction" },
  { key: "features_must_try", label: "Highlights / known for", placeholder: "Popular items, features, or highlights" },
  { key: "friendly_address", label: "Business address (short)", placeholder: "e.g. Heritage Town, Puducherry" },
];

const OPENING_HOURS = [
  { day: "Monday", key: "monday" },
  { day: "Tuesday", key: "tuesday" },
  { day: "Wednesday", key: "wednesday" },
  { day: "Thursday", key: "thursday" },
  { day: "Friday", key: "friday" },
  { day: "Saturday", key: "saturday" },
  { day: "Sunday", key: "sunday" },
];

const LOCATION_FIELD_KEYS = ["address", "friendly_address", "place_id", "geolocation_lat", "geolocation_long"];
const OPENING_HOUR_KEYS = OPENING_HOURS.flatMap(({ key }) => [`${key}_opening_hour`, `${key}_closing_hour`]);
type DayIntervals = Array<{ open: string; close: string }>;
function emptyOpeningHours(): Record<string, DayIntervals> {
  return Object.fromEntries(OPENING_HOURS.map(({ key }) => [key, [{ open: "", close: "" }]]));
}
function readIntervals(fields: Record<string, unknown>, key: string): DayIntervals {
  const opens = Array.isArray(fields[`${key}_opening_hour`]) ? fields[`${key}_opening_hour`] as unknown[] : [fields[`${key}_opening_hour`]];
  const closes = Array.isArray(fields[`${key}_closing_hour`]) ? fields[`${key}_closing_hour`] as unknown[] : [fields[`${key}_closing_hour`]];
  const length = Math.max(opens.length, closes.length, 1);
  return Array.from({ length }, (_, i) => ({ open: opens[i] == null ? "" : String(opens[i]), close: closes[i] == null ? "" : String(closes[i]) }));
}
function emptyListingFields() {
  return Object.fromEntries([...LOCATION_FIELD_KEYS, ...EDITABLE_FIELDS.map((field) => field.key), ...OPENING_HOUR_KEYS].map((key) => [key, ""])) as Record<string, string>;
}

function statusLabel(status: string) {
  if (status === "publish") return "Published";
  return status.replace(/-/g, " ");
}
function statusClass(status: string) {
  return status === "publish" || status === "approved"
    ? "bg-emerald-500/10 text-emerald-700"
    : status === "rejected"
      ? "bg-destructive/10 text-destructive"
      : "bg-amber-500/10 text-amber-700";
}

export function OwnerListingsManager({ loggedIn, isAdministrator, allowedListingIds, listingsResolved, email, identityToken }: { loggedIn: boolean; isAdministrator: boolean; allowedListingIds: number[]; listingsResolved: boolean; email?: string; identityToken?: string }) {
  const ownerIdentity = { email, identityToken };
  const [items, setItems] = useState<OwnerManagedListing[]>([]);
  const [listingPage, setListingPage] = useState(1);
  const [listingPageCount, setListingPageCount] = useState(1);
  const [listingSearch, setListingSearch] = useState("");
  const [searchItems, setSearchItems] = useState<OwnerManagedListing[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const listingsPerPage = 10;
  const [submissions, setSubmissions] = useState<OwnerSubmission[]>([]);
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OwnerManagedListing | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<Record<string, string>>(() => emptyListingFields());
  const [categoryFields, setCategoryFields] = useState<Record<string, unknown>>({});
  const [openingHours, setOpeningHours] = useState<Record<string, DayIntervals>>(() => emptyOpeningHours());
  const copyTimeToAllDays = (field: "open" | "close", intervalIndex: number, value: string) => {
    setOpeningHours((current) => Object.fromEntries(OPENING_HOURS.map(({ key: dayKey }) => {
      const intervals = [...(current[dayKey] ?? [{ open: "", close: "" }])];
      while (intervals.length <= intervalIndex) intervals.push({ open: "", close: "" });
      intervals[intervalIndex] = { ...intervals[intervalIndex], [field]: value };
      return [dayKey, intervals];
    })));
  };
  const [addressQuery, setAddressQuery] = useState("");
  const [galleryUploads, setGalleryUploads] = useState<Array<{ id: number; url: string; name: string }>>([]);
  const [featuredUpload, setFeaturedUpload] = useState<{ id: number; url: string; name: string } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [enableReservation, setEnableReservation] = useState(false);
  const [addressHits, setAddressHits] = useState<PlaceSuggestion[]>([]);
  const [addressBusy, setAddressBusy] = useState(false);
  const [taxonomies, setTaxonomies] = useState<Record<string, number[]>>({});
  const [taxonomySearch, setTaxonomySearch] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [claimSearch, setClaimSearch] = useState("");
  const [claimResults, setClaimResults] = useState<ClaimableListing[]>([]);
  const [claimSearching, setClaimSearching] = useState(false);
  const [claimSearchError, setClaimSearchError] = useState("");
  const [claimSelection, setClaimSelection] = useState<ClaimableListing | null>(null);
  const [claimFirstName, setClaimFirstName] = useState("");
  const [claimLastName, setClaimLastName] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claimDetails, setClaimDetails] = useState("");
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState("");
  const [submittedClaimIds, setSubmittedClaimIds] = useState<number[]>([]);
  // The owner dashboard selector is the canonical source of listing ownership.
  // Do not display or offer edits for posts returned by the secondary API unless
  // their IDs are also present in that verified owner-scoped list.
  const allowedIds = new Set(allowedListingIds);
  const visibleItems = listingsResolved ? (isAdministrator ? items : items.filter((item) => allowedIds.has(item.id))) : [];
  const normalizedListingSearch = listingSearch.trim().toLocaleLowerCase();
  const localFilteredItems = visibleItems.filter((item) =>
    item.title.toLocaleLowerCase().includes(normalizedListingSearch) ||
    String(item.id).includes(normalizedListingSearch) ||
    item.status.toLocaleLowerCase().includes(normalizedListingSearch)
  );
  // Administrators search the complete directory through WordPress when a
  // query is entered. Non-admin users continue to search their already-loaded
  // owner-scoped list locally.
  const filteredItems = isAdministrator && normalizedListingSearch.length > 0 ? searchItems : localFilteredItems;
  const totalListingPages = isAdministrator ? listingPageCount : Math.max(1, Math.ceil(filteredItems.length / listingsPerPage));
  const paginatedItems = isAdministrator ? filteredItems : filteredItems.slice((listingPage - 1) * listingsPerPage, listingPage * listingsPerPage);

  useEffect(() => {
    const query = claimSearch.trim();
    if (isAdministrator || !loggedIn || query.length < 2) {
      setClaimResults([]);
      setClaimSearching(false);
      setClaimSearchError("");
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setClaimSearching(true);
      setClaimSearchError("");
      void searchClaimableListings({ data: { search: query, ...ownerIdentity } })
        .then((result) => {
          if (cancelled) return;
          const ownIds = new Set([...allowedListingIds, ...items.map((item) => item.id), ...submittedClaimIds]);
          setClaimResults((result.items ?? []).filter((item) => !ownIds.has(Number(item.id))));
        })
        .catch((reason) => {
          if (!cancelled) {
            setClaimResults([]);
            setClaimSearchError(reason instanceof Error ? reason.message : "Could not search existing listings.");
          }
        })
        .finally(() => { if (!cancelled) setClaimSearching(false); });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [claimSearch, isAdministrator, loggedIn, email, identityToken, allowedListingIds.join(","), items.map((item) => item.id).join(","), submittedClaimIds.join(",")]);

  useEffect(() => {
    const query = addressQuery.trim();
    if (query.length < 2 || !formOpen) { setAddressHits([]); return; }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setAddressBusy(true);
      void searchGooglePlacesOnly(query).then((hits) => {
        if (!cancelled) setAddressHits(hits);
      }).catch(() => {
        if (!cancelled) setAddressHits([]);
      }).finally(() => { if (!cancelled) setAddressBusy(false); });
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [addressQuery, formOpen]);

  async function loadListingsAndSubmissions(page = 1) {
    const ownerResult = await fetchOwnerListings({ data: ownerIdentity }) as ListingsResponse;
    if (isAdministrator) {
      const response = await fetchAdminListings({ data: { ...ownerIdentity, page, perPage: listingsPerPage } }) as {
        items?: Array<Omit<Partial<OwnerManagedListing>, "title"> & { id: number; title?: string | { rendered?: string } }>;
        total_pages?: number;
        total?: number;
      };
      const listingItems: OwnerManagedListing[] = (response.items ?? []).map((item) => ({
        ...item,
        id: Number(item.id),
        title: typeof item.title === "string" ? item.title : item.title?.rendered ?? `Listing #${item.id}`,
        status: String(item.status ?? "publish"),
        owner_email: typeof item.owner_email === "string" ? item.owner_email : typeof item.author_email === "string" ? item.author_email : typeof item.email === "string" ? item.email : typeof item.owner?.email === "string" ? item.owner.email : typeof item.author?.email === "string" ? item.author.email : "",
      }));
      return { ...ownerResult, items: listingItems, totalPages: Math.max(1, Number(response.total_pages) || 1) };
    }
    const listingItems = Array.isArray(ownerResult.items) ? ownerResult.items : [];
    const ownedItems = Array.isArray((ownerResult as { owned_items?: OwnerManagedListing[] }).owned_items)
      ? (ownerResult as { owned_items: OwnerManagedListing[] }).owned_items
      : listingItems;
    const ownedIds = new Set(ownedItems.map((listing) => Number(listing.id)));
    return {
      ...ownerResult,
      items: listingItems.map((listing) => ({ ...listing, can_propose_edit: ownedIds.has(Number(listing.id)) })),
      totalPages: Math.max(1, Math.ceil(listingItems.length / listingsPerPage)),
    };
  }

  async function loadAdminListingPage(page: number) {
    if (!isAdministrator) { setListingPage(page); return; }
    setLoading(true);
    setError("");
    try {
      const response = await fetchAdminListings({ data: { ...ownerIdentity, page, perPage: listingsPerPage } }) as {
        items?: Array<Omit<Partial<OwnerManagedListing>, "title"> & { id: number; title?: string | { rendered?: string } }>;
        total_pages?: number;
      };
      const listingItems: OwnerManagedListing[] = (response.items ?? []).map((item) => ({
        ...item,
        id: Number(item.id),
        title: typeof item.title === "string" ? item.title : item.title?.rendered ?? `Listing #${item.id}`,
        status: String(item.status ?? "publish"),
        owner_email: typeof item.owner_email === "string" ? item.owner_email : typeof item.author_email === "string" ? item.author_email : typeof item.email === "string" ? item.email : typeof item.owner?.email === "string" ? item.owner.email : typeof item.author?.email === "string" ? item.author.email : "",
      }));
      setItems(listingItems);
      setListingPage(page);
      setListingPageCount(Math.max(1, Number(response.total_pages) || listingPageCount));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load this listing page.");
    } finally {
      setLoading(false);
    }
  }

  async function refresh() {
    setLoading(true); setError("");
    try {
      const result = await loadListingsAndSubmissions();
      setItems(result.items);
      setListingPage(1);
      setListingPageCount(result.totalPages);
      setSubmissions(Array.isArray(result.submissions) ? result.submissions : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load owner listings.");
    } finally { setLoading(false); }
  }

  useEffect(() => {
    if (!isAdministrator || !loggedIn || !listingsResolved) {
      setSearchItems([]);
      setSearchLoading(false);
      return;
    }
    const query = listingSearch.trim();
    if (!query) {
      setSearchItems([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);
    const timer = window.setTimeout(() => {
      void searchAdminListings({
        data: { search: query, ...ownerIdentity },
      }).then((result) => {
        if (cancelled) return;
        const response = result as { items?: OwnerManagedListing[] };
        setSearchItems(Array.isArray(response.items) ? response.items : []);
      }).catch((reason) => {
        if (!cancelled) {
          setSearchItems([]);
          setError(reason instanceof Error ? reason.message : "Could not search the administrator listing directory.");
        }
      }).finally(() => {
        if (!cancelled) setSearchLoading(false);
      });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAdministrator, loggedIn, listingsResolved, listingSearch, email, identityToken]);

  useEffect(() => {
    if (!loggedIn) { setItems([]); setSubmissions([]); return; }
    let cancelled = false;
    setLoading(true); setError("");
    void Promise.all([loadListingsAndSubmissions(), fetchOwnerListingFormSchema({ data: ownerIdentity })])
      .then(([listingsResult, schemaResult]) => {
        if (cancelled) return;
        setItems(listingsResult.items);
        setListingPage(1);
        setListingPageCount(listingsResult.totalPages);
        setSubmissions(Array.isArray(listingsResult.submissions) ? listingsResult.submissions : []);
        setSchema(schemaResult as FormSchema);
      })
      .catch((reason) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Could not load owner listing management.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [loggedIn, isAdministrator, email, identityToken]);

  function startNew() {
    const nextCategoryFields = Object.fromEntries((schema?.fields ?? []).filter((field) => field.groups?.length && field.type !== "repeater").map((field) => [field.id, field.type === "checkbox" ? [] : ""]));
    setEditing(null); setTitle(""); setDescription(""); setFields(emptyListingFields()); setCategoryFields(nextCategoryFields); setOpeningHours(emptyOpeningHours()); setGalleryUploads([]); setFeaturedUpload(null); setEnableReservation(false); setAddressQuery(""); setAddressHits([]); setTaxonomies({}); setTaxonomySearch({}); setFormError(""); setFormOpen(true);
  }
  async function startEdit(item: OwnerManagedListing) {
    setFormError("");
    let source = item;
    // Directory rows may be summaries. Load the authenticated detail record
    // so owners and administrators receive the registered WordPress edit fields.
    try {
        const raw = await fetchAdminListingDetail({ data: { listingId: item.id, ...ownerIdentity } }) as {
          id?: number;
          title?: string | { rendered?: string; raw?: string };
          content?: string | { rendered?: string; raw?: string };
          description?: string;
          excerpt?: string | { rendered?: string; raw?: string };
          link?: string;
          url?: string;
          featured_image?: string | null;
          fields?: Record<string, unknown>;
          categories?: Record<string, Array<{ id: number; name: string; slug: string }>>;
          meta?: Record<string, unknown>;
          _embedded?: Record<string, Array<Array<{ id: number; name: string; slug: string; taxonomy?: string }>>>;
          [key: string]: unknown;
        };
        const meta = raw.meta ?? {};
        // Some partner/WordPress responses expose get_post_meta() values as
        // one-element arrays (e.g. _phone: ["..."]). Unwrap those scalar
        // wrappers while preserving associative gallery objects.
        const normalizeMetaValue = (value: unknown): unknown => {
          let normalized = value;
          while (Array.isArray(normalized) && normalized.length === 1) normalized = normalized[0];
          return normalized;
        };
        const valueFor = (key: string): unknown => {
          const candidates = [meta[key], meta[`_${key}`], meta[key.replace(/^_/, "")]];
          const found = candidates.find((value) => value !== undefined && value !== null && value !== "");
          return found === undefined ? "" : normalizeMetaValue(found);
        };
        // Prefer real REST meta values, falling back to any fields that the
        // admin-list endpoint happened to include.
        const fields: Record<string, unknown> = { ...(item.fields ?? {}), ...(raw.fields ?? {}) };
        // The WordPress field registry calls these gallery and screenshot;
        // the form uses the underlying Listeo meta names for preview handling.
        if (fields._gallery === undefined && raw.fields?.gallery !== undefined) fields._gallery = raw.fields.gallery;
        if (fields._thumbnail_id === undefined && raw.fields?.screenshot !== undefined) fields._thumbnail_id = raw.fields.screenshot;
        for (const key of Object.keys(emptyListingFields())) {
          const metaValue = valueFor(key);
          if (metaValue !== "") fields[key] = metaValue;
          else if (fields[key] === undefined || fields[key] === null) fields[key] = "";
        }
        // Media keys are not ordinary text inputs, but must be retained for
        // the existing-photo preview in the edit form.
        const galleryValue = valueFor("_gallery");
        const thumbnailValue = valueFor("_thumbnail_id");
        if (galleryValue !== "") fields._gallery = galleryValue;
        if (thumbnailValue !== "") fields._thumbnail_id = thumbnailValue;
        const taxonomyTerms: Record<string, Array<{ id: number; name: string; slug: string }>> = {};
        const embeddedTerms = raw._embedded?.["wp:term"];
        if (Array.isArray(embeddedTerms)) {
          for (const group of embeddedTerms) {
            if (!Array.isArray(group)) continue;
            for (const term of group) {
              if (!term || typeof term !== "object" || !term.taxonomy || !Number.isFinite(Number(term.id))) continue;
              (taxonomyTerms[term.taxonomy] ??= []).push({ id: Number(term.id), name: String(term.name ?? ""), slug: String(term.slug ?? "") });
            }
          }
        }
        const titleObject = raw.title && typeof raw.title === "object" ? raw.title : null;
        const contentObject = raw.content && typeof raw.content === "object" ? raw.content : null;
        const titleValue = typeof raw.title === "string" ? raw.title : titleObject?.raw || titleObject?.rendered;
        const descriptionValue = typeof raw.content === "string" ? raw.content : contentObject?.raw || contentObject?.rendered || raw.description;
        source = {
          ...item,
          title: typeof titleValue === "string" && titleValue.trim()
            ? titleValue.replace(/&#8217;/g, "’").replace(/&#038;/g, "&").replace(/&#8211;/g, "–").replace(/&#8212;/g, "—").replace(/&amp;/g, "&").replace(/<[^>]*>/g, "").trim()
            : item.title,
          description: typeof descriptionValue === "string" ? descriptionValue : item.description,
          url: typeof raw.link === "string" ? raw.link : typeof raw.url === "string" ? raw.url : item.url,
          featured_image: typeof raw.featured_image === "string" ? raw.featured_image : item.featured_image,
          fields,
          categories: Object.keys(taxonomyTerms).length ? taxonomyTerms : raw.categories ?? item.categories,
        };
    } catch (reason) {
      if (isAdministrator) {
        toast.error(reason instanceof Error ? reason.message : "Could not load the full listing details.");
        return;
      }
      // Keep owner-list data as a fallback if the public detail request fails.
    }
    const nextFields: Record<string, string> = emptyListingFields();
    for (const key of Object.keys(nextFields)) {
      const value = source.fields?.[key];
      nextFields[key] = Array.isArray(value) ? value.join(", ") : value == null ? "" : String(value);
    }
    setOpeningHours(Object.fromEntries(OPENING_HOURS.map(({ key }) => [key, readIntervals(source.fields ?? {}, key)])));
    for (const field of EDITABLE_FIELDS) {
      const value = source.fields?.[field.key];
      nextFields[field.key] = Array.isArray(value) ? value.join(", ") : value == null ? "" : String(value);
    }
    const nextTaxonomies: Record<string, number[]> = {};
    for (const [taxonomy, terms] of Object.entries(source.categories ?? {})) nextTaxonomies[taxonomy] = terms.map((term) => term.id);
    const categoryFieldIds = [...new Set((schema?.category_field_groups ?? []).flatMap((group) => group.fields))]
      .filter((fieldId) => schema?.fields.some((field) => field.id === fieldId && field.type !== "repeater"));
    const nextCategoryFields: Record<string, unknown> = {};
    for (const fieldId of categoryFieldIds) {
      const schemaField = schema?.fields.find((field) => field.id === fieldId);
      const value = source.fields?.[fieldId];
      nextCategoryFields[fieldId] = schemaField?.type === "checkbox"
        ? normalizeCategoryCheckboxValues(value)
        : value == null ? "" : value;
    }
    // Existing Listeo media is stored separately from ordinary listing
    // fields: _gallery is an attachment-ID => URL map and _thumbnail_id is
    // the selected cover attachment.
    const rawGallery = source.fields?._gallery;
    const galleryMap = rawGallery && typeof rawGallery === "object" && !Array.isArray(rawGallery)
      ? rawGallery as Record<string, unknown>
      : {};
    const nextGallery = Object.entries(galleryMap)
      .map(([id, url]) => ({ id: Number(id), url: String(url ?? ""), name: String(url ?? "").split("/").pop() || `Image ${id}` }))
      .filter((image) => Number.isFinite(image.id) && image.id > 0 && (image.url.startsWith("https://") || image.url.startsWith("http://")));
    const thumbnailId = Number(source.fields?._thumbnail_id ?? source.fields?.thumbnail_id ?? 0);
    const featuredUrl = source.featured_image || nextGallery.find((image) => image.id === thumbnailId)?.url || "";
    setGalleryUploads(nextGallery);
    setFeaturedUpload(featuredUrl && thumbnailId > 0
      ? { id: thumbnailId, url: featuredUrl, name: featuredUrl.split("/").pop() || "Featured image" }
      : null);
    setEditing(source); setTitle(source.title); setDescription(source.description ?? ""); setEnableReservation(false);
    setFields(nextFields); setCategoryFields(nextCategoryFields); setAddressQuery(nextFields.friendly_address || nextFields.address || ""); setAddressHits([]); setTaxonomies(nextTaxonomies); setTaxonomySearch({}); setFormError(""); setFormOpen(true);
  }
  async function submitClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!claimSelection || !email) return;
    setClaimSubmitting(true);
    setClaimSearchError("");
    try {
      await submitOwnerListingClaim({
        data: {
          ...ownerIdentity,
          email,
          listingId: claimSelection.id,
          firstName: claimFirstName.trim(),
          lastName: claimLastName.trim(),
          phone: claimPhone.trim(),
          details: claimDetails.trim(),
        },
      });
      setSubmittedClaimIds((current) => [...new Set([...current, claimSelection.id])]);
      setClaimResults((current) => current.filter((item) => item.id !== claimSelection.id));
      setClaimSuccess(`Your claim for “${claimSelection.title}” has been submitted for administrator review.`);
      toast.success("Listing claim submitted.");
    } catch (reason) {
      setClaimSearchError(reason instanceof Error ? reason.message : "Your listing claim could not be submitted.");
    } finally {
      setClaimSubmitting(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setFormError("");
    const intervalFields: Record<string, unknown> = { ...fields };
    for (const { key } of OPENING_HOURS) {
      const intervals = openingHours[key] ?? [{ open: "", close: "" }];
      intervalFields[`${key}_opening_hour`] = intervals.map((item) => item.open).filter(Boolean);
      intervalFields[`${key}_closing_hour`] = intervals.map((item) => item.close).filter(Boolean);
    }
    intervalFields.gallery = galleryUploads.map((item) => item.id);
    intervalFields.screenshot = featuredUpload?.id ?? 0;
    const payload = { title: title.trim(), description, fields: { ...intervalFields, ...categoryFields }, taxonomies };
    try {
      let savedListingId = editing?.id ?? 0;
      if (editing) {
        await submitOwnerListingEdit({ data: { ...payload, listingId: editing.id, ...ownerIdentity } });
        toast.success("Edit submitted for administrator review");
      } else {
        const result = await createOwnerListingSubmission({ data: { ...payload, ...ownerIdentity } }) as { id?: number; listing_id?: number; listingId?: number; submission_id?: number; title?: string; slug?: string };
        savedListingId = Number(result.listing_id ?? result.listingId ?? result.id ?? result.submission_id ?? 0);
        toast.success("New listing submitted for administrator review");
      }
      setFormOpen(false);
      await refresh();
      if (enableReservation && savedListingId > 0) {
        const params = new URLSearchParams({ listingId: String(savedListingId), listingTitle: title.trim(), listingSlug: String((payload as any).slug ?? "") });
        window.location.assign(`/reservation-setup?${params.toString()}`);
      } else if (enableReservation) {
        toast.error("Listing was submitted, but its ID was not returned. Open My Listings and choose the listing to set up reservations.");
      }
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : "Could not submit this listing.");
    } finally { setSaving(false); }
  }

  return <section className="mt-5 rounded-3xl bg-card p-4 ring-1 ring-border/70 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-display text-xl font-semibold">Manage directory listings</h2><p className="mt-1 text-sm text-muted-foreground">Add listings and propose edits. Changes are reviewed before affecting the public directory.</p></div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={loading} onClick={() => void refresh()}><RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`}/>Refresh</Button>
        <Button size="sm" onClick={startNew}><FilePlus2 className="mr-2 size-4"/>Add listing</Button>
      </div>
    </div>
    {!loading && !error && visibleItems.length > 0 && <div className="relative mt-4">
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={listingSearch}
        onChange={(event) => { setListingSearch(event.target.value); if (!isAdministrator) setListingPage(1); }}
        placeholder="Search your listings by name, ID, or status..."
        aria-label="Search managed directory listings"
        className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
    </div>}
    {loading && <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin"/>Loading owner listing records…</p>}
    {loading && isAdministrator && items.length > 0 && <div role="status" aria-live="polite" className="mt-3 flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <LoaderCircle className="size-5 shrink-0 animate-spin text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Loading page {Math.min(listingPage + 1, totalListingPages)}…</p>
        <div className="mt-2 flex gap-2" aria-hidden="true">
          <span className="h-2 flex-1 animate-pulse rounded-full bg-primary/20" />
          <span className="h-2 flex-1 animate-pulse rounded-full bg-primary/30 [animation-delay:150ms]" />
          <span className="h-2 flex-1 animate-pulse rounded-full bg-primary/20 [animation-delay:300ms]" />
        </div>
      </div>
    </div>}
    {error && <div role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><p className="font-medium">Owner listing service unavailable</p><p className="mt-1">{error}</p><p className="mt-1 text-xs">The latest plugin must be installed on WordPress and the server-side bridge secret configured before submissions can be sent.</p></div>}
    {!isAdministrator && loggedIn && (
      <section className="mt-5 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/5 via-card to-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-600"><ShieldCheck className="size-6"/></div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">Claim an existing listing</h3>
            <p className="mt-1 text-sm text-muted-foreground">Already listed on Xplore Pondy? Search for your business and request ownership instead of creating a duplicate listing.</p>
          </div>
        </div>
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/>
          <input
            type="search"
            value={claimSearch}
            onChange={(event) => setClaimSearch(event.target.value)}
            placeholder="Search your business or listing name…"
            aria-label="Search existing Xplore Pondy listings to claim"
            className="h-12 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {claimSearching && <LoaderCircle className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-primary"/>}
        </div>
        {claimSearch.trim().length < 2 ? (
          <p className="mt-2 text-xs text-muted-foreground">Enter at least two characters to search the public directory.</p>
        ) : claimSearchError ? (
          <p role="alert" className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{claimSearchError}</p>
        ) : !claimSearching && claimResults.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">No claimable listings found. Check the spelling or try another business name.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {claimResults.map((candidate) => (
              <article key={candidate.id} className="flex flex-col gap-3 rounded-xl border border-border/70 bg-background p-3 sm:flex-row sm:items-center">
                {candidate.featured_image
                  ? <img src={candidate.featured_image} alt="" className="size-14 shrink-0 rounded-xl object-cover"/>
                  : <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Store className="size-6"/></div>}
                <div className="min-w-0 flex-1">
                  <h4 className="truncate font-semibold">{candidate.title}</h4>
                  <p className="mt-1 text-xs text-muted-foreground">Listing ID: {candidate.id}</p>
                  {candidate.url && <a href={candidate.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">View public listing <ExternalLink className="size-3"/></a>}
                </div>
                <Button type="button" size="sm" onClick={() => {
                  setClaimSelection(candidate);
                  setClaimFirstName("");
                  setClaimLastName("");
                  setClaimPhone("");
                  setClaimDetails("");
                  setClaimSuccess("");
                  setClaimSearchError("");
                }}>Claim this listing</Button>
              </article>
            ))}
          </div>
        )}
        {claimSuccess && <p role="status" className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="mr-2 inline size-4"/>{claimSuccess}</p>}
        <p className="mt-3 text-xs text-muted-foreground">Claims are reviewed by the Xplore Pondy team. Ownership and owner tools are enabled only after approval.</p>
      </section>
    )}
    {!loading && !error && items.length === 0 && <div className="mt-4 rounded-2xl border border-dashed border-border p-5 text-center"><Store className="mx-auto size-7 text-muted-foreground"/><p className="mt-2 font-medium">No owner-managed listings found</p><p className="mt-1 text-sm text-muted-foreground">Submit a new directory listing for administrator review.</p><Button className="mt-3" onClick={startNew}><FilePlus2 className="mr-2 size-4"/>Add your first listing</Button></div>}
    {filteredItems.length > 0 && <><div className="mt-4 space-y-2">{paginatedItems.map((item) => <article key={item.id} className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background p-3 sm:flex-row sm:items-center">
      {item.featured_image ? <img src={item.featured_image} alt="" className="size-16 shrink-0 rounded-xl object-cover"/> : <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store className="size-6"/></div>}
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{item.title}</h3><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass(item.status)}`}>{statusLabel(item.status)}</span></div><p className="mt-1 text-xs text-muted-foreground">Listing ID: {item.id}{item.modified_gmt ? ` · Updated ${new Date(item.modified_gmt).toLocaleDateString()}` : ""}</p>{item.owner_email && <p className="mt-1 text-xs text-muted-foreground">Owner email: <a href={`mailto:${item.owner_email}`} className="font-medium text-foreground hover:text-primary hover:underline">{item.owner_email}</a></p>}{item.url && item.status === "publish" && <a href={item.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">View listing <ExternalLink className="ml-1 inline size-3.5"/></a>}</div>
      {(isAdministrator || item.can_propose_edit) && <Button size="sm" variant="outline" onClick={() => startEdit(item)}><Pencil className="mr-2 size-4"/>Propose edit</Button>}
    </article>)}</div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
        <p className="text-xs text-muted-foreground">Showing {((listingPage - 1) * listingsPerPage) + 1}–{Math.min(listingPage * listingsPerPage, filteredItems.length)} of {filteredItems.length} listings</p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={listingPage <= 1} onClick={() => void loadAdminListingPage(Math.max(1, listingPage - 1))}><ChevronLeft className="mr-1 size-4"/>Previous</Button>
          <span className="min-w-16 text-center text-xs tabular-nums text-muted-foreground">Page {listingPage} of {totalListingPages}</span>
          <Button size="sm" variant="outline" disabled={listingPage >= totalListingPages} onClick={() => void loadAdminListingPage(Math.min(totalListingPages, listingPage + 1))}>Next<ChevronRight className="ml-1 size-4"/></Button>
        </div>
      </div>
    </>}
    {!loading && !error && visibleItems.length > 0 && filteredItems.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">No listings match “{listingSearch.trim()}”. Try a different search.</p>}
    {submissions.length > 0 && <div className="mt-6"><div className="flex items-center gap-2"><ClipboardList className="size-5 text-primary"/><h3 className="font-semibold">Submission history</h3></div><div className="mt-3 space-y-2">{submissions.map((submission) => <article key={submission.id} className="rounded-xl border border-border/70 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="font-medium">{submission.title}</p><p className="mt-1 text-xs text-muted-foreground">{submission.kind === "edit" ? `Edit request for listing #${submission.target_listing_id}` : "New listing request"}{submission.created_gmt ? ` · ${new Date(submission.created_gmt).toLocaleDateString()}` : ""}</p></div><span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass(submission.status)}`}>{statusLabel(submission.status)}</span></div>{submission.review_note && <p className="mt-2 rounded-lg bg-muted/60 p-2 text-sm"><strong>Admin note:</strong> {submission.review_note}</p>}</article>)}</div></div>}
    {claimSelection && (
      <div className="fixed inset-0 z-[110] flex items-end justify-center overflow-y-auto bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Claim an existing listing">
        <form onSubmit={(event) => void submitClaim(event)} className="w-full max-w-lg rounded-t-3xl bg-card p-5 shadow-2xl sm:rounded-3xl sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Listing ownership request</p><h2 className="mt-1 font-display text-xl font-semibold">Claim this listing</h2><p className="mt-1 text-sm text-muted-foreground">{claimSelection.title}</p></div>
            <button type="button" aria-label="Close claim form" onClick={() => setClaimSelection(null)} disabled={claimSubmitting} className="rounded-lg p-2 hover:bg-muted"><X className="size-5"/></button>
          </div>
          <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-muted-foreground">
            Tell us how you are connected to this business. The Xplore Pondy team will verify your claim before assigning the listing to your account.
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">First name<input required maxLength={60} value={claimFirstName} onChange={(event) => setClaimFirstName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>
            <label className="block text-sm font-medium">Last name<input required maxLength={60} value={claimLastName} onChange={(event) => setClaimLastName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>
            <label className="block text-sm font-medium sm:col-span-2">Account email<input type="email" readOnly value={email ?? ""} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-muted px-3 font-normal text-muted-foreground"/></label>
            <label className="block text-sm font-medium sm:col-span-2">Phone number<input type="tel" maxLength={30} value={claimPhone} onChange={(event) => setClaimPhone(event.target.value)} placeholder="Business or contact phone" className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>
            <label className="block text-sm font-medium sm:col-span-2">Verification details <span className="text-destructive">*</span><textarea required minLength={10} maxLength={3000} rows={5} value={claimDetails} onChange={(event) => setClaimDetails(event.target.value)} placeholder="Explain your role in this business and provide details that can help verify your ownership or authority…" className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-normal"/></label>
          </div>
          {claimSearchError && <p role="alert" className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{claimSearchError}</p>}
          <p className="mt-3 text-xs text-muted-foreground">Submitting this form does not immediately change the public listing owner. The claim remains pending until it is reviewed.</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setClaimSelection(null)} disabled={claimSubmitting}>Cancel</Button>
            <Button type="submit" disabled={claimSubmitting || !claimFirstName.trim() || !claimLastName.trim() || !email || claimDetails.trim().length < 10}>{claimSubmitting && <LoaderCircle className="mr-2 size-4 animate-spin"/>}{claimSubmitting ? "Submitting…" : "Submit claim"}</Button>
          </div>
        </form>
      </div>
    )}
    {formOpen && <div className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-black/60 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editing ? "Propose listing edits" : "Submit a new listing"}>
      <form onSubmit={(event) => void submit(event)} className="max-h-[96dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-card p-4 shadow-2xl sm:rounded-3xl sm:p-6 md:w-[min(100%,96vw)] lg:w-[min(100%,98vw)]">
        <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl font-semibold">{editing ? "Propose listing edits" : "Add a directory listing"}</h2><p className="mt-1 text-sm text-muted-foreground">{editing ? "Your changes are reviewed before the live listing changes." : "Your listing stays unpublished until an administrator reviews it."}</p></div><button type="button" aria-label="Close form" onClick={() => setFormOpen(false)} className="rounded-lg p-2 hover:bg-muted"><X className="size-5"/></button></div>
        {formError && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 p-3 text-sm text-destructive">{formError}</p>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">Listing name <span className="text-destructive">*</span><input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal" placeholder="Business or place name"/></label>
          <div className="block text-sm font-medium sm:col-span-2"><label htmlFor="listing-description-editor">Description</label><div id="listing-description-editor"><RichTextDescription value={description} onChange={setDescription}/></div></div>
          <div className="relative block text-sm font-medium sm:col-span-2">
            Business address
            <div className="relative mt-1.5">
              <input type="text" autoComplete="off" value={addressQuery} onChange={(event) => {
                const value = event.target.value;
                setAddressQuery(value);
                setFields((current) => ({ ...current, address: value, place_id: "", geolocation_lat: "", geolocation_long: "" }));
              }} placeholder="Search Google for the business address or place name" className="h-11 w-full rounded-xl border border-border bg-background px-3 pr-10 font-normal"/>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">{addressBusy ? <LoaderCircle className="size-4 animate-spin"/> : <MapPin className="size-4"/>}</span>
            </div>
            {addressHits.length > 0 && <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-xl">{addressHits.map((hit) => <button type="button" key={hit.id} onClick={() => {
              setAddressBusy(true);
              void resolvePlace(hit).then((resolved) => {
                const label = resolved.label || hit.label;
                setAddressQuery(label);
                setAddressHits([]);
                setFields((current) => ({ ...current, address: label, place_id: hit.id, geolocation_lat: resolved.lat == null ? "" : String(resolved.lat), geolocation_long: resolved.lng == null ? "" : String(resolved.lng) }));
              }).catch(() => setFormError("Could not resolve that Google Place. Please select another result.")).finally(() => setAddressBusy(false));
            }} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">{hit.label}</button>)}</div>}
            <p className="mt-1 text-xs text-muted-foreground">Search for the existing place (for example, “Auro Mithra Heritage Stay”) and select its Google suggestion. This saves the full formatted address, Place ID and map coordinates. Set the short Business address separately for listing cards.</p>
            {fields.geolocation_lat && fields.geolocation_long && <p className="mt-1 text-xs tabular-nums text-muted-foreground">Coordinates: {Number(fields.geolocation_lat).toFixed(6)}, {Number(fields.geolocation_long).toFixed(6)} · Place ID {fields.place_id ? "saved" : "missing"}</p>}
          </div>
          {EDITABLE_FIELDS.map((field) => <label key={field.key} className="block text-sm font-medium">{field.label}<input type={["website", "facebook", "instagram"].includes(field.key) ? "url" : field.key === "email" ? "email" : field.key.startsWith("price_") ? "number" : "text"} value={fields[field.key] ?? ""} onChange={(event) => setFields((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>)}

        </div>
        {schema && Object.entries(schema.taxonomies).map(([taxonomy, terms]) => {
          const query = (taxonomySearch[taxonomy] ?? "").trim().toLowerCase();
          const selectedIds = taxonomies[taxonomy] ?? [];
          const visibleTerms = terms.filter((term) => selectedIds.includes(term.id) || (query.length > 0 && term.name.toLowerCase().includes(query))).slice(0, 40);
          return <fieldset key={taxonomy} className="mt-5 rounded-xl border border-border/70 p-3">
            <legend className="px-1 text-sm font-semibold">{taxonomy.replace(/_/g, " ").replace(/^./, (char) => char.toUpperCase())}</legend>
            <input type="search" value={taxonomySearch[taxonomy] ?? ""} onChange={(event) => setTaxonomySearch((current) => ({ ...current, [taxonomy]: event.target.value }))} placeholder={`Search ${taxonomy.replace(/_/g, " ")}…`} className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"/>
            <div className="mt-2 flex flex-wrap gap-1.5">{terms.filter((term) => selectedIds.includes(term.id)).map((term) => <span key={term.id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">{term.name}<button type="button" aria-label={`Remove ${term.name}`} onClick={() => setTaxonomies((current) => ({ ...current, [taxonomy]: (current[taxonomy] ?? []).filter((id) => id !== term.id) }))}><X className="size-3"/></button></span>)}</div>
            {visibleTerms.length > 0 ? <div className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-border/60 p-2">{visibleTerms.map((term) => <label key={term.id} className="flex items-center gap-2 py-1.5 text-sm"><input type="checkbox" checked={selectedIds.includes(term.id)} onChange={(event) => setTaxonomies((current) => ({ ...current, [taxonomy]: event.target.checked ? [...(current[taxonomy] ?? []), term.id] : (current[taxonomy] ?? []).filter((id) => id !== term.id) }))} className="size-4 rounded border-border"/><span>{term.name}</span></label>)}</div> : <p className="mt-2 text-xs text-muted-foreground">{query ? "No matching terms. Try another search." : "Search to find categories and features."}</p>}
            {query && terms.filter((term) => term.name.toLowerCase().includes(query)).length > 40 && <p className="mt-1 text-xs text-muted-foreground">Showing the first 40 matches. Refine your search for more specific results.</p>}
          </fieldset>;
        })}
        {matchingCategoryFieldGroups(schema, taxonomies.listing_category ?? []).map((group) => <fieldset key={group.id} className="mt-5 rounded-xl border border-primary/20 bg-primary/[0.03] p-3 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold">{group.label}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {group.fields.map((fieldId) => {
              const field = schema?.fields.find((candidate) => candidate.id === fieldId);
              if (!field || field.type === "repeater") return null;
              const rawValue = categoryFields[field.id];
              const selectedValues = Array.isArray(rawValue) ? rawValue.map(String) : [];
              const scalarValue = rawValue == null || Array.isArray(rawValue) ? "" : String(rawValue);
              if (field.type === "checkbox") {
                const options = field.options ?? [];
                if (options.length === 0) return <label key={field.id} className="block text-sm font-medium">{field.label}<textarea value={selectedValues.join(", ")} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) }))} placeholder="Enter values separated by commas" className="mt-1.5 min-h-20 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal"/></label>;
                return <fieldset key={field.id} className="rounded-xl border border-border/70 p-3">
                  <legend className="px-1 text-sm font-medium">{field.label}</legend>
                  <div className="grid gap-1 sm:grid-cols-2">{options.map((option) => <label key={option.value} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={selectedValues.includes(option.value)} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.checked ? [...selectedValues, option.value] : selectedValues.filter((value) => value !== option.value) }))} className="size-4 rounded border-border"/><span>{option.label}</span></label>)}</div>
                </fieldset>;
              }
              if (field.type === "wysiwyg") return <label key={field.id} className="block text-sm font-medium">{field.label}<textarea value={scalarValue} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.value }))} className="mt-1.5 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-normal"/></label>;
              if (field.type === "boolean") return <label key={field.id} className="block text-sm font-medium">{field.label}<select value={scalarValue} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.value === "true" }))} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"><option value="">Not supplied</option><option value="true">Yes</option><option value="false">No</option></select></label>;
              if (field.type === "media_ids" || field.type === "attachment_list") return <label key={field.id} className="block text-sm font-medium">{field.label}<input type="text" value={selectedValues.join(", ")} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.value.split(",").map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value > 0) }))} placeholder="Attachment IDs, separated by commas" className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>;
              return <label key={field.id} className="block text-sm font-medium">{field.label}<input type={field.type === "number" ? "number" : field.type === "url" ? "url" : "text"} value={scalarValue} onChange={(event) => setCategoryFields((current) => ({ ...current, [field.id]: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-normal"/></label>;
            })}
          </div>
        </fieldset>)}
        {!schema && <p className="mt-4 text-xs text-muted-foreground">Category choices will appear when the WordPress form schema is available.</p>}
          <fieldset className="rounded-xl border border-border/70 p-3 sm:col-span-2">
            <legend className="px-1 text-sm font-semibold">Opening hours</legend>
            <p className="mb-3 text-xs text-muted-foreground">Enter local business times in 24-hour format. Leave both times blank for days when hours are not supplied.</p>
            <div className="divide-y divide-border/70">
              {OPENING_HOURS.map(({ day, key }) => <div key={key} className="grid gap-3 py-4 sm:grid-cols-[minmax(120px,0.7fr)_2fr]">
                <div className="space-y-1">
                  <div className="rounded-md bg-neutral-800 px-3 py-1.5 text-center text-sm font-semibold text-white">{day}</div>
                  <button type="button" onClick={() => setOpeningHours((current) => ({ ...current, [key]: [{ open: "", close: "" }] }))} className="w-full rounded-md bg-muted px-2 py-1.5 text-xs hover:bg-muted/70">Clear Time</button>
                  <button type="button" onClick={() => setOpeningHours((current) => ({ ...current, [key]: [...(current[key] ?? [{ open: "", close: "" }]), { open: "", close: "" }] }))} className="w-full rounded-md bg-emerald-100 px-2 py-1.5 text-xs text-emerald-900 hover:bg-emerald-200">Add More</button>
                </div>
                <div className="space-y-2">
                  {(openingHours[key] ?? [{ open: "", close: "" }]).map((interval, index) => <div key={index} className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-muted-foreground">Opening Time<input type="time" value={interval.open} onChange={(event) => setOpeningHours((current) => ({ ...current, [key]: (current[key] ?? []).map((entry, i) => i === index ? { ...entry, open: event.target.value } : entry) }))} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"/><button type="button" onClick={() => copyTimeToAllDays("open", index, interval.open)} className="mt-1 rounded-md border border-border px-2 py-1 text-xs text-foreground hover:bg-muted">Copy to all days</button></label>
                    <label className="text-xs text-muted-foreground">Closing Time<input type="time" value={interval.close} onChange={(event) => setOpeningHours((current) => ({ ...current, [key]: (current[key] ?? []).map((entry, i) => i === index ? { ...entry, close: event.target.value } : entry) }))} className="mt-1 h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground"/><button type="button" onClick={() => copyTimeToAllDays("close", index, interval.close)} className="mt-1 rounded-md border border-border px-2 py-1 text-xs text-foreground hover:bg-muted">Copy to all days</button></label>
                  </div>)}
                </div>
              </div>)}
            </div>
          </fieldset>
                <section className="rounded-xl border border-border/70 p-4 sm:col-span-2 space-y-4">
          <div><h3 className="font-semibold">Photos</h3><p className="text-xs text-muted-foreground">Upload a cover photo and gallery images directly from your device. JPG, PNG, or WebP; max 8 MB each.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><label className="block text-sm font-medium">Featured image / screenshot</label>
              {featuredUpload ? <div className="flex items-center gap-3 rounded-lg border p-2"><img src={featuredUpload.url} alt={featuredUpload.name} className="h-16 w-16 rounded-md object-cover"/><div className="min-w-0 flex-1 text-sm">{featuredUpload.name}</div><button type="button" onClick={() => setFeaturedUpload(null)} className="text-sm text-red-600">Remove</button></div> : null}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingMedia} onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 8*1024*1024) { setFormError("Each image must be 8 MB or smaller."); event.currentTarget.value = ""; return; } setUploadingMedia(true); setFormError(""); try { const uploaded = await uploadOwnerListingImage({ data: { fileName: file.name, mimeType: file.type as "image/jpeg" | "image/png" | "image/webp", base64: await fileToBase64(file), ...ownerIdentity } }); setFeaturedUpload(uploaded as {id:number;url:string;name:string}); } catch (error) { setFormError(error instanceof Error ? error.message : "Image upload failed."); } finally { setUploadingMedia(false); event.currentTarget.value = ""; } }} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2"/>
            </div>
            <div className="space-y-2"><label className="block text-sm font-medium">Gallery images</label>
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploadingMedia || galleryUploads.length >= 30} onChange={async (event) => { const files = Array.from(event.target.files ?? []); if (galleryUploads.length + files.length > 30) { setFormError("You can upload up to 30 gallery images."); event.currentTarget.value = ""; return; } if (files.some((file) => file.size > 8*1024*1024)) { setFormError("Each image must be 8 MB or smaller."); event.currentTarget.value = ""; return; } setUploadingMedia(true); setFormError(""); try { const uploaded: Array<{id:number;url:string;name:string}> = []; for (const file of files) uploaded.push(await uploadOwnerListingImage({ data: { fileName: file.name, mimeType: file.type as "image/jpeg" | "image/png" | "image/webp", base64: await fileToBase64(file), ...ownerIdentity } }) as {id:number;url:string;name:string}); setGalleryUploads((current) => [...current, ...uploaded]); } catch (error) { setFormError(error instanceof Error ? error.message : "Gallery upload failed."); } finally { setUploadingMedia(false); event.currentTarget.value = ""; } }} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-2"/>
              {galleryUploads.length ? <div className="grid grid-cols-3 gap-2">{galleryUploads.map((item) => <div key={item.id} className="relative"><img src={item.url} alt={item.name} className="h-20 w-full rounded-md object-cover"/><button type="button" onClick={() => setGalleryUploads((current) => current.filter((entry) => entry.id !== item.id))} aria-label={"Remove "+item.name} className="absolute right-1 top-1 rounded-full bg-black/70 px-2 text-white">×</button></div>)}</div> : <p className="text-xs text-muted-foreground">No gallery photos uploaded yet.</p>}
            </div>
          </div>
          {uploadingMedia ? <p className="text-sm text-muted-foreground">Uploading image…</p> : null}
        </section>
        {!editing && <fieldset className="mt-5 rounded-xl border border-border/70 p-4 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold">Reservations</legend>
          <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={enableReservation} onChange={(event) => setEnableReservation(event.target.checked)} className="mt-1 size-4 rounded border-border"/><span><span className="font-medium">Enable reservation</span><span className="mt-1 block text-xs text-muted-foreground">After submitting this listing for review, continue to reservation setup to configure opening hours, slots, capacity, and booking rules.</span></span></label>
        </fieldset>}
        <p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground"><CheckCircle2 className="mr-1 inline size-4"/>New listings and proposed edits require administrator review.</p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving || !title.trim()}>{saving && <LoaderCircle className="mr-2 size-4 animate-spin"/>}{saving ? "Saving…" : enableReservation && !editing ? "Save and Setup Reservation" : "Save"}</Button></div>
      </form>
    </div>}
  </section>;
}
