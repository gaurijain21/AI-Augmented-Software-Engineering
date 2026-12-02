export interface EventItem {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  capacity: number;
  yesCount: number;
  createdAt?: string;
}

export interface Rsvp {
  id: string;
  eventId: string;
  name: string;
  email: string;
  status: 'yes' | 'no';
  createdAt: string;
}

export interface EventInput {
  title: string;
  description: string;
  location: string;
  date: string;
  capacity: number | string;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
