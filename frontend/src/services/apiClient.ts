import {
  AuthResponse,
  BookingItem,
  EventFormInput,
  EventItem,
  EventSearchParams,
} from '../types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      response.status,
      (data as { error?: string }).error ?? 'Request failed',
    );
  }

  return data as T;
}

export const apiClient = {
  register(name: string, email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  },

  login(email: string, password: string): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getEvents(token: string, includePast = false): Promise<EventItem[]> {
    const query = includePast ? '?includePast=true' : '';
    return request<EventItem[]>(`/events${query}`, {}, token);
  },

  searchEvents(token: string, params: EventSearchParams): Promise<EventItem[]> {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== false) {
        search.set(key, String(value));
      }
    });
    const qs = search.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  createEvent(token: string, payload: EventFormInput): Promise<EventItem> {
    return request<EventItem>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },

  updateEvent(
    token: string,
    eventId: string,
    payload: Partial<EventFormInput>,
  ): Promise<EventItem> {
    return request<EventItem>(
      `/events/${eventId}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    );
  },

  deleteEvent(token: string, eventId: string): Promise<{ message: string }> {
    return request<{ message: string }>(
      `/events/${eventId}`,
      { method: 'DELETE' },
      token,
    );
  },

  addSeats(token: string, eventId: string, seats: number): Promise<EventItem> {
    return request<EventItem>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token,
    );
  },

  bookTickets(token: string, eventId: string, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token,
    );
  },

  getMyBookings(token: string): Promise<BookingItem[]> {
    return request<BookingItem[]>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: string): Promise<BookingItem> {
    return request<BookingItem>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    );
  },
};
