import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import EventDetails from '../pages/EventDetails.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { eventService } from '../services/eventService.js';
import { bookingService } from '../services/bookingService.js';

vi.mock('../services/eventService.js', () => ({
  eventService: {
    getEventById: vi.fn(),
  },
}));

vi.mock('../services/bookingService.js', () => ({
  bookingService: {
    bookTickets: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

function renderDetails(id = 'evt1') {
  return render(
    <MemoryRouter initialEntries={[`/events/${id}`]}>
      <ToastProvider>
        <Routes>
          <Route path="/events/:id" element={<EventDetails />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('EventDetails page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates calculated total price and renders booking confirmation on submit', async () => {
    const user = userEvent.setup();
    eventService.getEventById.mockResolvedValue({
      id: 'evt1',
      eventCode: 'TECH-01',
      name: 'Incubyte Tech Conf',
      venue: 'Bengaluru',
      category: 'Technology',
      dateTime: futureIso,
      ticketPrice: 500,
      seatsAvailable: 10,
    });

    bookingService.bookTickets.mockResolvedValue({
      booking: {
        id: '65f000000000000000001234',
        tickets: 2,
        unitPriceAtBooking: 500,
        totalPrice: 1000,
        status: 'CONFIRMED',
      },
      event: {
        id: 'evt1',
        eventCode: 'TECH-01',
        name: 'Incubyte Tech Conf',
        venue: 'Bengaluru',
        category: 'Technology',
        dateTime: futureIso,
        ticketPrice: 500,
        seatsAvailable: 8,
      },
    });

    renderDetails();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Incubyte Tech Conf/i })).toBeInTheDocument();
    });

    expect(screen.getByTestId('total-price')).toHaveTextContent('₹500');

    await user.click(screen.getByRole('button', { name: /Increase tickets/i }));
    expect(screen.getByTestId('total-price')).toHaveTextContent('₹1,000');

    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith('evt1', 2);
      expect(screen.getByText(/Booking Confirmed!/i)).toBeInTheDocument();
      expect(screen.getByText(/8 seats available/i)).toBeInTheDocument();
    });
  });

  it('disables booking when event is sold out or already started', async () => {
    eventService.getEventById.mockResolvedValueOnce({
      id: 'evt2',
      eventCode: 'SOLD-01',
      name: 'Sold Out Show',
      venue: 'Mumbai',
      category: 'Music',
      dateTime: futureIso,
      ticketPrice: 800,
      seatsAvailable: 0,
    });

    renderDetails('evt2');
    await waitFor(() => {
      expect(screen.getByText(/This event is currently sold out/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Confirm Booking/i })).not.toBeInTheDocument();

    eventService.getEventById.mockResolvedValueOnce({
      id: 'evt3',
      eventCode: 'PAST-01',
      name: 'Past Show',
      venue: 'Pune',
      category: 'Comedy',
      dateTime: pastIso,
      ticketPrice: 400,
      seatsAvailable: 12,
    });

    renderDetails('evt3');
    await waitFor(() => {
      expect(screen.getByText(/This event has already started/i)).toBeInTheDocument();
    });
  });
});
