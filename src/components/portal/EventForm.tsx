"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { toISTClock, toISTDate } from "@/lib/format";

export interface EventFormValues {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  categorySlug: string;
  venueId: string;
  startsAt: string; // ISO
  endsAt: string; // ISO
  imageUrl: string;
  imageAlt: string;
  isFeatured: boolean;
  status: string;
  tickets: Array<{ name: string; description: string; priceRupees: string }>;
}

export interface EventFormProps {
  mode: "admin" | "organizer";
  initial?: EventFormValues;
  categories: Array<{ slug: string; name: string }>;
  venues: Array<{ id: string; name: string; cityName: string }>;
  imageOptions: string[];
}

function isoToInput(iso: string): string {
  return `${toISTDate(iso)}T${toISTClock(iso)}`;
}

function inputToIso(value: string): string {
  // datetime-local value is treated as IST wall-clock time
  return `${value.slice(0, 16)}:00+05:30`;
}

const EMPTY: EventFormValues = {
  title: "",
  subtitle: "",
  description: "",
  categorySlug: "music",
  venueId: "",
  startsAt: "",
  endsAt: "",
  imageUrl: "/images/event-arena-night.jpg",
  imageAlt: "",
  isFeatured: false,
  status: "SUBMITTED",
  tickets: [
    { name: "General", description: "Standard entry", priceRupees: "999" },
    { name: "VIP", description: "Premium access", priceRupees: "2499" },
  ],
};

export function EventForm({ mode, initial, categories, venues, imageOptions }: EventFormProps) {
  const router = useRouter();
  const isEdit = !!initial?.id;
  const [values, setValues] = useState<EventFormValues>(
    initial ?? {
      ...EMPTY,
      venueId: venues[0]?.id ?? "",
      categorySlug: categories[0]?.slug ?? "music",
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  function updateTicket(index: number, patch: Partial<EventFormValues["tickets"][number]>) {
    setValues((v) => ({
      ...v,
      tickets: v.tickets.map((t, i) => (i === index ? { ...t, ...patch } : t)),
    }));
  }

  function addTicket() {
    setValues((v) => ({
      ...v,
      tickets: [...v.tickets, { name: "", description: "", priceRupees: "" }],
    }));
  }

  function removeTicket(index: number) {
    setValues((v) => ({ ...v, tickets: v.tickets.filter((_, i) => i !== index) }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      if (!values.startsAt || !values.endsAt) {
        setError("Enter the start and end date/time.");
        return;
      }
      const tickets = values.tickets.map((t) => ({
        name: t.name.trim(),
        description: t.description.trim(),
        priceRupees: Number(t.priceRupees),
      }));
      if (tickets.some((t) => !t.name || !Number.isFinite(t.priceRupees) || t.priceRupees < 0)) {
        setError("Each ticket needs a name and a valid price (₹0 or more).");
        return;
      }
      const payload = {
        title: values.title,
        subtitle: values.subtitle.trim() || null,
        description: values.description,
        categorySlug: values.categorySlug,
        venueId: values.venueId,
        startsAt: inputToIso(values.startsAt),
        endsAt: inputToIso(values.endsAt),
        imageUrl: values.imageUrl,
        imageAlt: values.imageAlt.trim() || null,
        isFeatured: mode === "admin" ? values.isFeatured : undefined,
        publish: mode === "admin" ? values.status === "PUBLISHED" : undefined,
        tickets,
      };
      const res = await fetch(isEdit ? `/api/v1/events/${initial!.id}` : "/api/v1/events", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the event.");
        return;
      }
      setSuccess(
        mode === "organizer" && isEdit
          ? "Saved. Your changes were sent back to moderation."
          : "Saved.",
      );
      router.push(mode === "admin" ? "/admin/events" : "/organizer");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6" noValidate>
      {error ? (
        <div role="alert" className="border border-err/40 bg-err/5 px-4 py-3 text-sm text-err">
          {error}
        </div>
      ) : null}
      {success ? <div role="status" className="border border-ok/50 bg-ok/5 px-4 py-3 text-sm text-ok">{success}</div> : null}

      <fieldset className="border border-ink/15 p-5">
        <legend className="eyebrow px-1 text-ink-60">Basics</legend>
        <div className="grid gap-4">
          <div>
            <label htmlFor="ef-title" className="label">
              Title
            </label>
            <input id="ef-title" className="input" value={values.title} onChange={(e) => set("title", e.target.value)} required minLength={3} maxLength={140} />
          </div>
          <div>
            <label htmlFor="ef-subtitle" className="label">
              Subtitle (optional)
            </label>
            <input id="ef-subtitle" className="input" value={values.subtitle} onChange={(e) => set("subtitle", e.target.value)} maxLength={160} />
          </div>
          <div>
            <label htmlFor="ef-desc" className="label">
              Description
            </label>
            <textarea
              id="ef-desc"
              className="input min-h-[130px] py-2.5"
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
              required
              minLength={20}
              maxLength={5000}
            />
            <p className="field-hint">Minimum 20 characters. Gates, timings and age limits are useful here.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ef-cat" className="label">
                Category
              </label>
              <select id="ef-cat" className="select" value={values.categorySlug} onChange={(e) => set("categorySlug", e.target.value)}>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ef-venue" className="label">
                Venue
              </label>
              <select id="ef-venue" className="select" value={values.venueId} onChange={(e) => set("venueId", e.target.value)} required>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} — {v.cityName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset className="border border-ink/15 p-5">
        <legend className="eyebrow px-1 text-ink-60">Dates and image</legend>
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ef-start" className="label">
                Starts (IST)
              </label>
              <input
                id="ef-start"
                type="datetime-local"
                className="input tnum"
                value={values.startsAt ? isoToInput(values.startsAt) : ""}
                onChange={(e) => set("startsAt", e.target.value ? inputToIso(e.target.value) : "")}
                required
              />
            </div>
            <div>
              <label htmlFor="ef-end" className="label">
                Ends (IST)
              </label>
              <input
                id="ef-end"
                type="datetime-local"
                className="input tnum"
                value={values.endsAt ? isoToInput(values.endsAt) : ""}
                onChange={(e) => set("endsAt", e.target.value ? inputToIso(e.target.value) : "")}
                required
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ef-image" className="label">
                Image path or URL
              </label>
              <input
                id="ef-image"
                list="ef-image-options"
                className="input"
                value={values.imageUrl}
                onChange={(e) => set("imageUrl", e.target.value)}
                required
              />
              <datalist id="ef-image-options">
                {imageOptions.map((src) => (
                  <option key={src} value={src} />
                ))}
              </datalist>
              <p className="field-hint">Use /images/... or an https:// image URL you are licensed to use.</p>
            </div>
            <div>
              <label htmlFor="ef-alt" className="label">
                Image alt text (optional)
              </label>
              <input id="ef-alt" className="input" value={values.imageAlt} onChange={(e) => set("imageAlt", e.target.value)} maxLength={200} />
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset className="border border-ink/15 p-5">
        <legend className="eyebrow px-1 text-ink-60">Ticket types</legend>
        <div className="space-y-3">
          {values.tickets.map((t, i) => (
            <div key={i} className="grid gap-2 border-b border-ink/10 pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[1fr_1.2fr_130px_auto]">
              <div>
                <label htmlFor={`tk-name-${i}`} className="label">
                  Name
                </label>
                <input id={`tk-name-${i}`} className="input" value={t.name} onChange={(e) => updateTicket(i, { name: e.target.value })} placeholder="e.g. General" required />
              </div>
              <div>
                <label htmlFor={`tk-desc-${i}`} className="label">
                  Description
                </label>
                <input id={`tk-desc-${i}`} className="input" value={t.description} onChange={(e) => updateTicket(i, { description: e.target.value })} placeholder="What it includes" />
              </div>
              <div>
                <label htmlFor={`tk-price-${i}`} className="label">
                  Price (₹)
                </label>
                <input
                  id={`tk-price-${i}`}
                  inputMode="numeric"
                  className="input tnum"
                  value={t.priceRupees}
                  onChange={(e) => updateTicket(i, { priceRupees: e.target.value.replace(/[^0-9.]/g, "") })}
                  required
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => removeTicket(i)}
                  disabled={values.tickets.length <= 1}
                  className="btn btn-ghost btn-sm px-2 text-err hover:text-err"
                  aria-label={`Remove ticket ${i + 1}`}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addTicket} disabled={values.tickets.length >= 6} className="btn btn-outline btn-sm mt-4">
          + Add ticket type
        </button>
      </fieldset>

      {mode === "admin" ? (
        <fieldset className="border border-ink/15 p-5">
          <legend className="eyebrow px-1 text-ink-60">Publishing</legend>
          <div className="grid gap-3">
            <label className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" checked={values.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="h-4 w-4 accent-[#E54832]" />
              Feature on the homepage
            </label>
            <label className="flex items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={values.status === "PUBLISHED"}
                onChange={(e) => set("status", e.target.checked ? "PUBLISHED" : "SUBMITTED")}
                className="h-4 w-4 accent-[#E54832]"
              />
              Publish immediately on save (otherwise it stays submitted for review)
            </label>
          </div>
        </fieldset>
      ) : (
        <p className="text-xs leading-relaxed text-ink-60">
          Organizer submissions go to the platform moderation queue before they appear in the public directory. You can
          still edit an event after it is published — edits are sent back for review.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className="btn btn-primary btn-lg">
          {saving ? "Saving…" : isEdit ? "Save changes" : mode === "admin" ? "Create event" : "Submit for review"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn btn-ghost btn-md">
          Cancel
        </button>
      </div>
    </form>
  );
}
