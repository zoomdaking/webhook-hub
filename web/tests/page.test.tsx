import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Home from '../app/page';

const mockFetch = vi.fn();

beforeEach(() => {
  global.fetch = mockFetch;
  mockFetch.mockClear();
});

describe('Web панель тесты', () => {
  it('отображение списка событий', async () => {
    const mockSources = [
      { id: 'source-1', name: 'Source 1' },
      { id: 'source-2', name: 'Source 2' },
    ];

    const mockEvents = {
      items: [
        {
          id: 'test-1',
          sourceId: 'source-1',
          receivedAt: new Date().toISOString(),
          delivery: {
            status: 'delivered',
            attempts: [],
            lastError: null,
          },
        },
        {
          id: 'test-2',
          sourceId: 'source-2',
          receivedAt: new Date().toISOString(),
          delivery: {
            status: 'failed',
            attempts: [{ at: new Date().toISOString(), statusCode: 500, error: 'Error' }],
            lastError: 'Error',
          },
        },
      ],
      total: 2,
    };

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockSources,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Webhook Hub')).toBeDefined();
      expect(screen.getByText('Доставлено')).toBeDefined();
      expect(screen.getByText('Ошибка')).toBeDefined();
    });
  });

  it('фильтр по статусу', async () => {
    const mockSources = [
      { id: 'source-1', name: 'Source 1' },
    ];

    const mockEvents = {
      items: [
        {
          id: 'test-1',
          sourceId: 'source-1',
          receivedAt: new Date().toISOString(),
          delivery: {
            status: 'delivered',
            attempts: [],
            lastError: null,
          },
        },
      ],
      total: 1,
    };

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockSources,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Webhook Hub')).toBeDefined();
    });

    const select = screen.getByLabelText('Статус:');
    expect(select).toBeDefined();
  });

  it('обработка ошибки при загрузке источников', async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ error: 'Something went wrong' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: [], total: 0 }),
      });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Webhook Hub')).toBeDefined();
    });

    const sourceSelect = screen.getByLabelText('Источник:');
    expect(sourceSelect).toBeDefined();
  });

  it('отображение пустого списка событий', async () => {
    const mockSources = [
      { id: 'source-1', name: 'Source 1' },
    ];

    const mockEvents = {
      items: [],
      total: 0,
    };

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockSources,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

    render(<Home />);

    await waitFor(() => {
      expect(screen.getByText('Webhook Hub')).toBeDefined();
    });

    const rows = document.querySelectorAll('tbody tr');
    expect(rows.length).toBe(0);
  });
});
