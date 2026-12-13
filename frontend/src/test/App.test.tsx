import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

const mockUpcomingEvents = [
  {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Neon Synth Concert',
    venue: 'Starlight Arena',
    category: 'concert',
    dateTime: '2099-12-20T19:00:00.000Z',
    ticketPrice: 50,
    seatsAvailable: 12,
  },
  {
    id: 'evt-2',
    eventCode: 'SOLDOUT-1',
    name: 'Sold Out Tech Expo',
    venue: 'Civic Center',
    category: 'conference',
    dateTime: '2099-12-22T10:00:00.000Z',
    ticketPrice: 100,
    seatsAvailable: 0,
  },
  {
    id: 'evt-3',
    eventCode: 'PAST-1',
    name: 'Already Started Show',
    venue: 'Old Hall',
    category: 'theatre',
    dateTime: '2020-01-01T10:00:00.000Z',
    ticketPrice: 30,
    seatsAvailable: 25,
  },
];

describe('Event Ticket Booking SPA', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders login, registration toggle, and theme switcher for unauthenticated visitors', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /switch to dark mode/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });

  it('logs in, displays upcoming events, disables Book for sold-out/started events, and books tickets', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/login')) {
        return new Response(
          JSON.stringify({
            token: 'fake-jwt-token',
            user: { id: 'u1', name: 'Priyanshu', email: 'p@test.com', role: 'USER' },
          }),
          { status: 200 },
        );
      }
      if (url.includes('/events/search')) {
        return new Response(JSON.stringify([mockUpcomingEvents[0]]), { status: 200 });
      }
      if (url.endsWith('/events')) {
        return new Response(JSON.stringify(mockUpcomingEvents), { status: 200 });
      }
      if (url.endsWith('/events/evt-1/book') && init?.method === 'POST') {
        return new Response(
          JSON.stringify({
            id: 'bk-1',
            userId: 'u1',
            eventId: 'evt-1',
            tickets: 2,
            totalPrice: 100,
            bookedAt: '2026-12-13T12:00:00.000Z',
            status: 'confirmed',
            event: { ...mockUpcomingEvents[0], seatsAvailable: 10 },
          }),
          { status: 201 },
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/email/i), 'p@test.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getByText('Neon Synth Concert')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', { name: /book/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled(); // Sold out
    expect(bookButtons[2]).toBeDisabled(); // Already started

    // Book 2 tickets using tactile stepper button
    const increaseBtn = screen.getByRole('button', {
      name: /increase tickets for neon synth concert/i,
    });
    await user.click(increaseBtn);
    expect(screen.getByLabelText(/^tickets for neon synth concert$/i)).toHaveValue(2);
    await user.click(bookButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/booked 2 ticket/i)).toBeInTheDocument();
    });

    // Verify quick category filter chip triggers search endpoint
    await user.click(screen.getByRole('button', { name: /^concert$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?category=concert'),
        expect.anything(),
      );
    });

    // Verify search filter calls search endpoint
    await user.type(screen.getByPlaceholderText(/search by event name/i), 'Neon');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?name=Neon'),
        expect.anything(),
      );
    });
  });

  it('shows My Bookings page and enforces Cancel button state', async () => {
    localStorage.setItem('stagepass_token', 'fake-jwt-token');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'u1', name: 'Priyanshu', email: 'p@test.com', role: 'USER' }),
    );

    const bookingsState = [
      {
        id: 'bk-active',
        userId: 'u1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: 100,
        bookedAt: '2026-12-13T11:00:00.000Z',
        status: 'confirmed',
        event: mockUpcomingEvents[0],
      },
      {
        id: 'bk-cancelled',
        userId: 'u1',
        eventId: 'evt-2',
        tickets: 1,
        totalPrice: 100,
        bookedAt: '2026-12-13T10:00:00.000Z',
        status: 'cancelled',
        event: mockUpcomingEvents[1],
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/events')) {
          return new Response(JSON.stringify(mockUpcomingEvents), { status: 200 });
        }
        if (url.endsWith('/bookings/me')) {
          return new Response(JSON.stringify(bookingsState), { status: 200 });
        }
        if (url.endsWith('/bookings/bk-active/cancel') && init?.method === 'POST') {
          bookingsState[0] = { ...bookingsState[0], status: 'cancelled' };
          return new Response(JSON.stringify(bookingsState[0]), { status: 200 });
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }),
    );

    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /my bookings/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('link', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('Neon Synth Concert')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1); // Only active upcoming booking has Cancel button

    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });
  });

  it('shows Admin controls for ADMIN users to create events and add seats', async () => {
    localStorage.setItem('stagepass_token', 'admin-jwt');
    localStorage.setItem(
      'stagepass_user',
      JSON.stringify({ id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'ADMIN' }),
    );

    const events = [mockUpcomingEvents[0]];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('/events') && init?.method === 'POST' && url.endsWith('/events')) {
          const created = { id: 'evt-new', ...JSON.parse(String(init.body)) };
          events.push(created);
          return new Response(JSON.stringify(created), { status: 201 });
        }
        if (url.endsWith('/events/evt-1/add-seats') && init?.method === 'POST') {
          events[0] = { ...events[0], seatsAvailable: events[0].seatsAvailable + 25 };
          return new Response(JSON.stringify(events[0]), { status: 200 });
        }
        if (url.includes('/events')) {
          return new Response(JSON.stringify(events), { status: 200 });
        }
        return new Response(JSON.stringify([]), { status: 200 });
      }),
    );

    render(<App />);
    const user = userEvent.setup();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create event/i })).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add seats/i }));
    await user.clear(screen.getByLabelText(/additional seats/i));
    await user.type(screen.getByLabelText(/additional seats/i), '25');
    await user.click(screen.getByRole('button', { name: /confirm seats/i }));

    await waitFor(() => {
      expect(screen.getByText(/37 seats left/i)).toBeInTheDocument();
    });

    // Test Create Event modal submission
    await user.click(screen.getByRole('button', { name: /create event/i }));
    await user.type(screen.getByPlaceholderText('CON-2027-10'), 'NEW-2027');
    await user.type(screen.getByPlaceholderText('Indie Acoustic Night'), 'Acoustic Gala');
    await user.type(screen.getByPlaceholderText('Grand Arena, Pune'), 'City Opera');
    await user.click(screen.getAllByRole('button', { name: /^create event$/i })[1]);

    await waitFor(() => {
      expect(screen.getByText('Acoustic Gala')).toBeInTheDocument();
    });

    // Test Delete event
    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    await user.click(deleteButtons[0]);
    await waitFor(() => {
      expect(screen.queryByText('Neon Synth Concert')).not.toBeInTheDocument();
    });
  });
});
