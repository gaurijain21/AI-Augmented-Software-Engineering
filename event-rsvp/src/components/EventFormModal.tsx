import { useEffect, useState } from 'react';
import type { EventInput } from '@/lib/types';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  title: string;
  initial: EventInput;
  fieldErrors?: Record<string, string>;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (input: EventInput) => void;
  onClose: () => void;
}

const EMPTY: EventInput = { title: '', description: '', location: '', date: '', capacity: '' };

export default function EventFormModal({
  open,
  title,
  initial,
  fieldErrors,
  submitLabel,
  busy,
  onSubmit,
  onClose,
}: Props) {
  const [form, setForm] = useState<EventInput>(initial || EMPTY);

  useEffect(() => {
    if (open) setForm(initial || EMPTY);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const set = (key: keyof EventInput) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const fieldClass = (hasError: boolean) =>
    `w-full rounded-lg border px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 transition-colors bg-white ${
      hasError
        ? 'border-red-400 focus:ring-red-500'
        : 'border-stone-300 focus:ring-emerald-600 focus:border-emerald-600'
    }`;

  const err = (k: string) => fieldErrors?.[k];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-stone-900">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
          <div>
            <label htmlFor="ev-title" className="block text-sm font-medium text-stone-700 mb-1">
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="ev-title"
              className={fieldClass(!!err('title'))}
              value={form.title}
              onChange={set('title')}
              placeholder="Team offsite"
              aria-invalid={!!err('title')}
              aria-describedby={err('title') ? 'ev-title-err' : undefined}
            />
            {err('title') && (
              <p id="ev-title-err" className="mt-1 text-sm text-red-600">
                {err('title')}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-sm font-medium text-stone-700 mb-1">
              Description
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              className={fieldClass(false)}
              value={form.description}
              onChange={set('description')}
              placeholder="What should attendees know?"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-date" className="block text-sm font-medium text-stone-700 mb-1">
                Date &amp; time <span className="text-red-600">*</span>
              </label>
              <input
                id="ev-date"
                type="datetime-local"
                className={fieldClass(!!err('date'))}
                value={form.date}
                onChange={set('date')}
                aria-invalid={!!err('date')}
                aria-describedby={err('date') ? 'ev-date-err' : undefined}
              />
              {err('date') && (
                <p id="ev-date-err" className="mt-1 text-sm text-red-600">
                  {err('date')}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="ev-cap" className="block text-sm font-medium text-stone-700 mb-1">
                Capacity <span className="text-red-600">*</span>
              </label>
              <input
                id="ev-cap"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                className={fieldClass(!!err('capacity'))}
                value={form.capacity}
                onChange={set('capacity')}
                placeholder="20"
                aria-invalid={!!err('capacity')}
                aria-describedby={err('capacity') ? 'ev-cap-err' : undefined}
              />
              {err('capacity') && (
                <p id="ev-cap-err" className="mt-1 text-sm text-red-600">
                  {err('capacity')}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ev-loc" className="block text-sm font-medium text-stone-700 mb-1">
              Location <span className="text-red-600">*</span>
            </label>
            <input
              id="ev-loc"
              className={fieldClass(!!err('location'))}
              value={form.location}
              onChange={set('location')}
              placeholder="123 Main St, Springfield"
              aria-invalid={!!err('location')}
              aria-describedby={err('location') ? 'ev-loc-err' : undefined}
            />
            {err('location') && (
              <p id="ev-loc-err" className="mt-1 text-sm text-red-600">
                {err('location')}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 transition-colors"
            >
              {busy ? 'Saving…' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
