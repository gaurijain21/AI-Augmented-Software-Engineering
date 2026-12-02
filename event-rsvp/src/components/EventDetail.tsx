import { useEffect, useState } from 'react';
import { getEvent, listRsvps, submitRsvp } from '@/lib/api';
import { formatDateTime, type EventItem, type Rsvp } from '@/lib/types';
import { Calendar, MapPin, Users, ArrowLeft, Check, XCircle, PartyPopper } from 'lucide-react';

interface Props {
  eventId: string;
  onBack: () => void;
}

export default function EventDetail({ eventId, onBack }: Props) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [rsvps, setRsvps] = useState<Rsvp[]>([]);
  const [form, setForm] = useState({ name: '', email: '', status: 'yes' as 'yes' | 'no' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getEvent(eventId)
      .then((e) => {
        if (alive) setEvent(e);
      })
      .catch(() => {
        if (alive) setNotFound(true);
      });
    listRsvps(eventId)
      .then((r) => {
        if (alive) setRsvps(r);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [eventId]);

  if (notFound) {
    return (
      <div className="text-center py-20">
        <p className="text-stone-700 mb-4">This event could not be found.</p>
        <button
          onClick={onBack}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
        >
          Back to events
        </button>
      </div>
    );
  }

  if (!event) {
    return <p className="text-center text-stone-500 py-20">Loading event…</p>;
  }

  const full = event.yesCount >= event.capacity;
  const pct = Math.min(100, Math.round((event.yesCount / event.capacity) * 100));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setNotice(null);
    try {
      await submitRsvp(event.id, form);
      const [fresh, freshRsvps] = await Promise.all([getEvent(event.id), listRsvps(event.id)]);
      setEvent(fresh);
      setRsvps(freshRsvps);
      setNotice({
        kind: 'ok',
        text:
          form.status === 'yes'
            ? "You're on the list! Your RSVP has been saved."
            : 'Your response has been saved.',
      });
      setForm({ name: '', email: '', status: 'yes' });
    } catch (err) {
      const error = err as { message?: string; fieldErrors?: Record<string, string> };
      if (error.fieldErrors) setErrors(error.fieldErrors);
      setNotice({
        kind: 'error',
        text:
          error.message === 'Event full'
            ? 'Event full — all spots are taken. You can still RSVP "No" or check back later.'
            : error.message || 'Something went wrong. Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const fieldClass = (hasError: boolean) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 bg-white focus:outline-none focus:ring-2 transition-colors ${
      hasError
        ? 'border-red-400 focus:ring-red-500'
        : 'border-stone-300 focus:ring-emerald-600 focus:border-emerald-600'
    }`;

  return (
    <div className="max-w-2xl mx-auto">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 mb-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 rounded"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        All events
      </button>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 className="text-2xl font-bold text-stone-900">{event.title}</h2>
          {full && (
            <span className="shrink-0 inline-flex items-center rounded-full bg-red-100 text-red-700 text-xs font-semibold px-2.5 py-1">
              Event full
            </span>
          )}
        </div>

        {event.description && (
          <p className="text-stone-600 leading-relaxed mb-5">{event.description}</p>
        )}

        <dl className="text-sm text-stone-700 space-y-2 mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>
              <dt className="sr-only">Date and time</dt>
              <dd>{formatDateTime(event.date)}</dd>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span>
              <dt className="sr-only">Location</dt>
              <dd>{event.location}</dd>
            </span>
          </div>
        </dl>

        <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 mb-6">
          <div className="flex items-center justify-between text-sm mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-stone-600 font-medium">
              <Users className="w-4 h-4 text-emerald-600" aria-hidden="true" />
              Yes RSVPs
            </span>
            <span className="font-semibold text-stone-900">
              {event.yesCount} of {event.capacity} spots taken
            </span>
          </div>
          <div
            className="h-2.5 rounded-full bg-stone-200 overflow-hidden"
            role="progressbar"
            aria-valuenow={event.yesCount}
            aria-valuemin={0}
            aria-valuemax={event.capacity}
            aria-label={`${event.yesCount} of ${event.capacity} spots taken`}
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ${full ? 'bg-red-500' : 'bg-emerald-500'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <h3 className="text-lg font-semibold text-stone-900 mb-3">RSVP to this event</h3>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rsvp-name" className="block text-sm font-medium text-stone-700 mb-1">
                Name <span className="text-red-600">*</span>
              </label>
              <input
                id="rsvp-name"
                className={fieldClass(!!errors.name)}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Jane Doe"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'rsvp-name-err' : undefined}
              />
              {errors.name && (
                <p id="rsvp-name-err" className="mt-1 text-sm text-red-600">
                  {errors.name}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="rsvp-email" className="block text-sm font-medium text-stone-700 mb-1">
                Email <span className="text-red-600">*</span>
              </label>
              <input
                id="rsvp-email"
                type="email"
                className={fieldClass(!!errors.email)}
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="jane@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'rsvp-email-err' : undefined}
              />
              {errors.email && (
                <p id="rsvp-email-err" className="mt-1 text-sm text-red-600">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <fieldset>
            <legend className="block text-sm font-medium text-stone-700 mb-2">
              Will you attend? <span className="text-red-600">*</span>
            </legend>
            <div className="flex gap-3">
              <label
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                  form.status === 'yes'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <input
                  type="radio"
                  name="rsvp-status"
                  value="yes"
                  checked={form.status === 'yes'}
                  onChange={() => setForm((f) => ({ ...f, status: 'yes' }))}
                  className="sr-only"
                />
                <Check className="w-4 h-4" aria-hidden="true" />
                Yes, count me in
              </label>
              <label
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                  form.status === 'no'
                    ? 'border-stone-700 bg-stone-100 text-stone-900'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                <input
                  type="radio"
                  name="rsvp-status"
                  value="no"
                  checked={form.status === 'no'}
                  onChange={() => setForm((f) => ({ ...f, status: 'no' }))}
                  className="sr-only"
                />
                <XCircle className="w-4 h-4" aria-hidden="true" />
                No, can't make it
              </label>
            </div>
            {errors.status && (
              <p className="mt-1 text-sm text-red-600">{errors.status}</p>
            )}
          </fieldset>

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-lg px-4 py-3 text-sm flex items-start gap-2 ${
                notice.kind === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {notice.kind === 'ok' ? (
                <PartyPopper className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              ) : null}
              {notice.text}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-colors"
          >
            {busy ? 'Saving…' : 'Send RSVP'}
          </button>
        </form>
      </div>

      {rsvps.length > 0 && (
        <section className="mt-8" aria-label="Attendee responses">
          <h3 className="text-lg font-semibold text-stone-900 mb-3">
            Responses ({rsvps.length})
          </h3>
          <ul className="space-y-2">
            {rsvps.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-900 truncate">{r.name}</p>
                  <p className="text-xs text-stone-500 truncate">{r.email}</p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center rounded-full text-xs font-semibold px-2.5 py-1 ${
                    r.status === 'yes'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {r.status === 'yes' ? 'Going' : 'Not going'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
