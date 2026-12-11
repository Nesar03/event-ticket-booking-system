import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MyBookings from '../pages/MyBookings.jsx';
import AdminDashboard from '../pages/AdminDashboard.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { bookingService } from '../services/bookingService.js';
import { eventService } from '../services/eventService.js';

vi.mock('../services/bookingService.js', () => ({
  bookingService: {
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

vi.mock('../services/eventService.js', () => ({
  eventService: {
    listUpcoming: vi.fn(),
    addSeats: vi.fn(),
    deleteEvent: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

describe('MyBookings & AdminDashboard pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays confirmed and cancelled bookings and allows cancelling a confirmed future booking', async () => {
    const user = userEvent.setup();
    bookingService.getMyBookings.mockResolvedValue([
      {
        id: 'bk1000000000000000000001',
        tickets: 2,
        unitPriceAtBooking: 500,
        totalPrice: 1000,
        bookedAt: new Date().toISOString(),
        status: 'CONFIRMED',
        event: {
          id: 'ev1',
          eventCode: 'EVT-1',
          name: 'Craft Summit',
          venue: 'Bengaluru',
          dateTime: futureIso,
        },
      },
      {
        id: 'bk2000000000000000000002',
        tickets: 1,
        unitPriceAtBooking: 300,
        totalPrice: 300,
        bookedAt: new Date().toISOString(),
        status: 'CANCELLED',
        event: {
          id: 'ev2',
          eventCode: 'EVT-2',
          name: 'Indie Night',
          venue: 'Pune',
          dateTime: futureIso,
        },
      },
    ]);

    bookingService.cancelBooking.mockResolvedValue({
      booking: {
        id: 'bk1000000000000000000001',
        tickets: 2,
        unitPriceAtBooking: 500,
        totalPrice: 1000,
        bookedAt: new Date().toISOString(),
        status: 'CANCELLED',
        event: {
          id: 'ev1',
          eventCode: 'EVT-1',
          name: 'Craft Summit',
          venue: 'Bengaluru',
          dateTime: futureIso,
        },
      },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <MyBookings />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Craft Summit')).toBeInTheDocument();
      expect(screen.getByText('Indie Night')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Cancel Booking/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Yes, Cancel Booking/i }));

    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bk1000000000000000000001');
      expect(screen.queryByRole('button', { name: /Cancel Booking/i })).not.toBeInTheDocument();
    });
  });

  it('renders admin inventory stats and supports adding seats via modal', async () => {
    const user = userEvent.setup();
    eventService.listUpcoming.mockResolvedValue([
      {
        id: 'ev1',
        eventCode: 'ADM-01',
        name: 'Cloud Workshop',
        venue: 'Hyderabad',
        category: 'Technology',
        dateTime: futureIso,
        ticketPrice: 750,
        seatsAvailable: 20,
      },
    ]);

    eventService.addSeats.mockResolvedValue({
      id: 'ev1',
      eventCode: 'ADM-01',
      name: 'Cloud Workshop',
      venue: 'Hyderabad',
      category: 'Technology',
      dateTime: futureIso,
      ticketPrice: 750,
      seatsAvailable: 30,
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AdminDashboard />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Cloud Workshop')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Add Seats/i }));
    const modal = screen.getByRole('dialog');
    expect(modal).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: /Add Seats/i }).pop());

    await waitFor(() => {
      expect(eventService.addSeats).toHaveBeenCalledWith('ev1', 10);
      expect(screen.getAllByText('30').length).toBeGreaterThanOrEqual(2);
    });
  });
});
