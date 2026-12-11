import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '../pages/Home.jsx';
import { eventService } from '../services/eventService.js';

vi.mock('../services/eventService.js', () => ({
  eventService: {
    listUpcoming: vi.fn(),
    searchEvents: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('Home events dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads upcoming events and triggers server-side search when filters change', async () => {
    const user = userEvent.setup();
    eventService.listUpcoming.mockResolvedValue([
      {
        id: 'e1',
        eventCode: 'EVT-1',
        name: 'Bengaluru Jazz Night',
        venue: 'Indiranagar Club',
        category: 'Music',
        dateTime: futureIso,
        ticketPrice: 799,
        seatsAvailable: 25,
      },
    ]);

    eventService.searchEvents.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Bengaluru Jazz Night')).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/Event Name/i), 'NonExistentEvent');

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'NonExistentEvent' })
      );
      expect(screen.getByText(/No matching events found/i)).toBeInTheDocument();
    });
  });
});
