import { useCallback, useEffect, useState } from 'react';
import { createEvent, deleteEvent, listEvents, updateEvent } from '@/lib/api';
import type { EventInput, EventItem } from '@/lib/types';
import EventCard from '@/components/EventCard';
import EventFormModal from '@/components/EventFormModal';
import EventDetail from '@/components/EventDetail';
import { CalendarPlus, Sparkles } from 'lucide-react';

type ModalState =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'confirm-delete'; event: EventItem };

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ kind: 'closed' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [openEventId, setOpenEventId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await listEvents();
      setEvents(data);
      setLoadError(null);
    } catch {
      setLoadError('Could not load events. Is the API server running?');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleSubmit = async (input: EventInput) => {
    if (modal.kind !== 'create' && modal.kind !== 'edit') return;
    setBusy(true);
    setFieldErrors({});
    try {
      if (modal.kind === 'create') {
        await createEvent(input);
      } else {
        await updateEvent(modal.event.id, input);
      }
      setModal({ kind: 'closed' });
      await refresh();
    } catch (err) {
      const error = err as { fieldErrors?: Record<string, string>; message?: string };
      if (error.fieldErrors) setFieldErrors(error.fieldErrors);
      else setFieldErrors({ title: error.message || 'Something went wrong.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (modal.kind !== 'confirm-delete') return;
    setBusy(true);
    try {
      await deleteEvent(modal.event.id);
      setModal({ kind: 'closed' });
      await refresh();
    } catch {
      setModal({ kind: 'closed' });
    } finally {
      setBusy(false);
    }
  };

  if (openEventId) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <EventDetail eventId={openEventId} onBack={() => setOpenEventId(null)} />
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <header className="mb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1 mb-3">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Event manager
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              Events
            </h1>
            <p className="mt-2 text-stone-600 max-w-xl">
              Create events, share them, and collect RSVPs. Capacity fills up in real time as
              people say yes.
            </p>
          </div>
          <button
            onClick={() => {
              setFieldErrors({});
              setModal({ kind: 'create' });
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-all"
          >
            <CalendarPlus className="w-5 h-5" aria-hidden="true" />
            New event
          </button>
        </div>
      </header>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm mb-6"
        >
          {loadError}
        </div>
      )}

      {events === null && !loadError && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-2xl bg-white border border-stone-200 animate-pulse"
            />
          ))}
        </div>
      )}

      {events !== null && events.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-stone-300">
          <CalendarPlus className="w-10 h-10 mx-auto text-stone-400 mb-3" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-stone-900">No events yet</h2>
          <p className="text-stone-600 mt-1 mb-5">Create your first event to start collecting RSVPs.</p>
          <button
            onClick={() => {
              setFieldErrors({});
              setModal({ kind: 'create' });
            }}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
          >
            Create event
          </button>
        </div>
      )}

      {events !== null && events.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard
              key={ev.id}
              event={ev}
              onOpen={() => setOpenEventId(ev.id)}
              onEdit={() => {
                setFieldErrors({});
                setModal({ kind: 'edit', event: ev });
              }}
              onDelete={() => setModal({ kind: 'confirm-delete', event: ev })}
            />
          ))}
        </div>
      )}

      {(modal.kind === 'create' || modal.kind === 'edit') && (
        <EventFormModal
          open
          title={modal.kind === 'create' ? 'Create event' : 'Edit event'}
          initial={
            modal.kind === 'edit'
              ? {
                  title: modal.event.title,
                  description: modal.event.description,
                  location: modal.event.location,
                  date: modal.event.date.slice(0, 16),
                  capacity: modal.event.capacity,
                }
              : { title: '', description: '', location: '', date: '', capacity: '' }
          }
          fieldErrors={fieldErrors}
          submitLabel={modal.kind === 'create' ? 'Create event' : 'Save changes'}
          busy={busy}
          onSubmit={handleSubmit}
          onClose={() => setModal({ kind: 'closed' })}
        />
      )}

      {modal.kind === 'confirm-delete' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Delete event"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal({ kind: 'closed' });
          }}
        >
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl p-6">
            <h2 className="text-lg font-semibold text-stone-900 mb-2">Delete event?</h2>
            <p className="text-sm text-stone-600 mb-6">
              This will permanently remove “{modal.event.title}” and all of its RSVPs. This
              cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setModal({ kind: 'closed' })}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={busy}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 transition-colors"
              >
                {busy ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
