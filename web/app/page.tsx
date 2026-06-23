'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Event {
  id: string;
  sourceId: string;
  receivedAt: string;
  delivery: {
    status: string;
    attempts: any[];
    lastError: string | null;
  };
}

export default function Home() {
  const [events, setEvents] = useState<Event[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [sources, setSources] = useState<{ id: string; name: string }[]>([]);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const fetchSources = async () => {
    try {
      const res = await fetch(`${API_URL}/api/sources`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setSources(data);
      } else {
        setSources([]);
      }
    } catch (error) {
      console.error('Ошибка загрузки источников:', error);
      setSources([]);
    }
  };

  const fetchEvents = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (sourceFilter) params.append('sourceId', sourceFilter);

      const url = `${API_URL}/api/events${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      setEvents(data.items || []);
    } catch (error) {
      console.error('Ошибка загрузки событий:', error);
      setEvents([]);
    }
  };

  const handleRetry = async (eventId: string) => {
    try {
      await fetch(`${API_URL}/api/events/${eventId}/retry`, { method: 'POST' });
      alert('Доставка повторена');
      fetchEvents();
    } catch (error) {
      console.error('Ошибка повторной доставки:', error);
    }
  };

  useEffect(() => {
    fetchSources();
    fetchEvents();
    const interval = setInterval(fetchEvents, 3000);
    return () => clearInterval(interval);
  }, [statusFilter, sourceFilter]);

  return (
    <div style={{ padding: '20px', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Webhook Hub</h1>

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <label htmlFor="status-filter">Статус: </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Все</option>
            <option value="received">Получено (в обработке)</option>
            <option value="delivered">Доставлено</option>
            <option value="failed">Ошибка</option>
          </select>
        </div>
        <div>
          <label htmlFor="source-filter">Источник: </label>
          <select
            id="source-filter"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="">Все</option>
            {Array.isArray(sources) && sources.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <button onClick={fetchEvents}>Обновить</button>
      </div>

      <table border={1} cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
        <tr style={{ background: '#f0f0f0' }}>
          <th>ID</th>
          <th>Источник</th>
          <th>Получено</th>
          <th>Статус</th>
          <th>Попытки</th>
          <th>Последняя ошибка</th>
          <th>Действия</th>
        </tr>
        </thead>
        <tbody>
        {Array.isArray(events) && events.map(event => (
          <tr key={event.id}>
            <td>{event.id.slice(0, 8)}...</td>
            <td>{event.sourceId.slice(0, 8)}...</td>
            <td>{new Date(event.receivedAt).toLocaleString()}</td>
            <td style={{
              color: event.delivery.status === 'delivered' ? 'green' :
                event.delivery.status === 'failed' ? 'red' : 'orange',
              fontWeight: 'bold'
            }}>
              {event.delivery.status === 'delivered' ? 'Доставлено' :
                event.delivery.status === 'failed' ? 'Ошибка' : 'В обработке'}
            </td>
            <td>{event.delivery.attempts.length}</td>
            <td style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {event.delivery.lastError || '-'}
            </td>
            <td>
              <Link href={`/events/${event.id}`}>
                <button style={{ marginRight: '5px' }}>Детали</button>
              </Link>
              <button onClick={() => handleRetry(event.id)}>Повторить</button>
            </td>
          </tr>
        ))}
        </tbody>
      </table>
    </div>
  );
}
