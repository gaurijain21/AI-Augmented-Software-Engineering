import { formatDateTime, type EventItem } from '@/lib/types';
import { Calendar, MapPin, Users, Pencil, Trash2, ArrowLeft } from 'lucide-react';

interface Props {
  event: EventItem;
  onEdit?: () => void;
  onDelete?: () => void;
  onOpen?: () => void;
  onBack?: () => void;
}

export default function EventCard({ event, onEdit, onDelete, onOpen, onBack }: Props) {
  const full = event.yesCount >= event.capacity;
  const pct = Math.min(100, Math.round((event.yesCount / event.capacity) * 100));

  return (
    <article
      className="group bg-white rounded-2xl border border-stone-200 shadow-sm hover:shadow-md transition-shadow duration-200 p-6 flex flex-col gap-4"
      aria-label={event.title}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-stone-900 truncate">{event.title}</h3>
          {onBack ? (
            <p className="text-sm text-stone-500 mt-0.5">Event details</p>
          ) : null}
        </div>
        {full && (
          <span className="shrink-0 inline-flex items-center rounded-full bg-red-100 text-red-700 text-xs font-semibold px-2.5 py-1">
            Event full
          </span>
        )}
      </div>

      {event.description && (
        <p className="text-sm text-stone-600 leading-relaxed line-clamp-2">
          {event.description}
        </p>
      )}

      <dl className="text-sm text-stone-700 space-y-1.5">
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
            <dd className="truncate">{event.location}</dd>
          </span>
        </div>
      </dl>

      <div>
        <div className="flex items-center justify-between text-sm mb-1">
          <span className="inline-flex items-center gap-1.5 text-stone-600">
            <Users className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            Yes RSVPs
          </span>
          <span className="font-semibold text-stone-900">
            {event.yesCount} / {event.capacity}
          </span>
        </div>
        <div
          className="h-2 rounded-full bg-stone-200 overflow-hidden"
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

      <div className="flex items-center gap-2 pt-1">
        {onOpen && (
          <button
            onClick={onOpen}
            className="flex-1 inline-flex justify-center items-center gap-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium px-4 py-2 hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-colors"
          >
            {onBack ? <ArrowLeft className="w-4 h-4" /> : null}
            View & RSVP
          </button>
        )}
        {onEdit && (
          <button
            onClick={onEdit}
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 text-stone-700 p-2 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-colors"
            aria-label={`Edit ${event.title}`}
            title="Edit event"
          >
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        {onDelete && (
          <button
            onClick={onDelete}
            className="inline-flex items-center justify-center rounded-lg border border-stone-300 text-red-600 p-2 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 transition-colors"
            aria-label={`Delete ${event.title}`}
            title="Delete event"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
