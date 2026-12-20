import { useState } from "react";
import { LoaderCircle, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateEventModerators } from "@/lib/events-api";

export function EventModeratorsManager({ eventId, email, identityToken, initialEmails = [] }: {
  eventId: number; email: string; identityToken?: string; initialEmails?: string[];
}) {
  const [emails, setEmails] = useState<string[]>(initialEmails);
  const [newEmail, setNewEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function save(next: string[]) {
    setSaving(true); setError(""); setSuccess("");
    try {
      const result = await updateEventModerators({ data: { id: eventId, email, identityToken, moderatorEmails: next } });
      setEmails(result.moderator_emails ?? next);
      setSuccess("Event Moderators updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update Event Moderators.");
    } finally { setSaving(false); }
  }

  function add() {
    const value = newEmail.trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value)) { setError("Enter a valid moderator email address."); return; }
    if (emails.includes(value)) { setError("This email is already assigned."); return; }
    if (emails.length >= 10) { setError("You can assign up to 10 Event Moderators."); return; }
    void save([...emails, value]); setNewEmail("");
  }

  return <section className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-5">
    <div><h2 className="font-semibold">Event Moderators</h2><p className="mt-1 text-sm text-muted-foreground">Assign people who can edit event details and submit changes for approval. They cannot change organiser ownership, ticket prices, payment settings or booking links.</p></div>
    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
      <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="moderator@example.com" maxLength={254} className="min-h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm" />
      <Button type="button" disabled={saving || !newEmail.trim()} onClick={add}><Plus className="mr-2 size-4"/>Add moderator</Button>
    </div>
    {emails.length > 0 ? <ul className="mt-3 divide-y divide-border rounded-lg border border-border">{emails.map((item) => <li key={item} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"><span className="min-w-0 break-all">{item}</span><Button type="button" size="sm" variant="ghost" disabled={saving} aria-label={`Remove ${item}`} onClick={() => void save(emails.filter((entry) => entry !== item))}><X className="size-4"/></Button></li>)}</ul> : <p className="mt-3 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">No Event Moderators assigned.</p>}
    {saving && <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><LoaderCircle className="size-3.5 animate-spin"/>Saving moderator access…</p>}
    {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    {success && <p role="status" className="mt-2 text-sm text-emerald-700">{success}</p>}
  </section>;
}
