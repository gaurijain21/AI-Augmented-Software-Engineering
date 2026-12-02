import type { EventInput, EventItem, Rsvp } from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong.') as Error & {
      status?: number;
      fieldErrors?: Record<string, string>;
    };
    err.status = res.status;
    err.fieldErrors = data.errors;
    throw err;
  }
  return data as T;
}

export async function listEvents(): Promise<EventItem[]> {
  const data = await request<{ events: EventItem[] }>('/api/events');
  return data.events;
}

export async function getEvent(id: string): Promise<EventItem> {
  const data = await request<{ event: EventItem }>(`/api/events/${id}`);
  return data.event;
}

export async function createEvent(input: EventInput): Promise<EventItem> {
  const data = await request<{ event: EventItem }>('/api/events', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.event;
}

export async function updateEvent(
  id: string,
  input: EventInput,
): Promise<EventItem> {
  const data = await request<{ event: EventItem }>(`/api/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return data.event;
}

export async function deleteEvent(id: string): Promise<void> {
  await request<void>(`/api/events/${id}`, { method: 'DELETE' });
}

export async function submitRsvp(
  eventId: string,
  input: { name: string; email: string; status: 'yes' | 'no' },
): Promise<void> {
  await request(`/api/events/${eventId}/rsvps`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function listRsvps(eventId: string): Promise<Rsvp[]> {
  const data = await request<{ rsvps: Rsvp[] }>(`/api/events/${eventId}/rsvps`);
  return data.rsvps;
}
