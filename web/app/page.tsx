'use client';

import { useEffect, useState } from 'react';

interface Event {
  id: string;
  sourceId: string;
  receivedAt: string;
  delivery: {
    status: string;
    attempts: any[];
  };
  body: any;
}

export default function Home() {
  const [events, setEvents] = useState<Event[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const fetchEvents = async () => {
    const url = `${API_URL}/api/events${statusFilter ? `?status=${statusFilter}` : ''}`;
    const res = await fetch(url);
    const data = await res.json();
    setEvents(data.items || []);
  };

  const handleRetry = async (eventId: string) => {
    await fetch(`${API_URL}/api/events/${eventId}/retry`, { method: 'POST' });
    alert('Доставка повторена');
    fetchEvents();
  };

  const viewDetails = async (eventId: string) => {
    const res = await fetch(`${API_URL}/api/events/${eventId}`);
    const data = await res.json();
    setSelectedEvent(data);
  };

  useEffect(() => {
    fetchEvents();
    const interval = setInterval(fetchEvents, 3000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  return (
    <div style={{ padding: '20px', fontFamily: 'monospace' }}>
      <h1>Webhook Hub</h1>

      <div style={{ marginBottom: '20px' }}>
        <label>Фильтрация статусов: </label>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Все</option>
          <option value="received">Received (pending)</option>
          <option value="delivered">Delivered</option>
          <option value="failed">Failed</option>
        </select>
        <button onClick={fetchEvents} style={{ marginLeft: '10px' }}>Обновить</button>
      </div>

      <table border={1} cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
        <tr>
          <th>ID</th>
          <th>Source</th>
          <th>Received</th>
          <th>Status</th>
          <th>Attempts</th>
          <th>Actions</th>
        </tr>
        </thead>
        <tbody>
        {events.map(event => (
          <tr key={event.id}>
            <td>{event.id.slice(0, 8)}...</td>
            <td>{event.sourceId.slice(0, 8)}...</td>
            <td>{new Date(event.receivedAt).toLocaleTimeString()}</td>
            <td style={{
              color: event.delivery.status === 'delivered' ? 'green' :
                event.delivery.status === 'failed' ? 'red' : 'orange'
            }}>
              {event.delivery.status}
            </td>
            <td>{event.delivery.attempts.length}</td>
            <td>
              <button onClick={() => viewDetails(event.id)}>Детали</button>
              {' '}
              <button onClick={() => handleRetry(event.id)}>Повторить доставку</button>
            </td>
          </tr>
        ))}
        </tbody>
      </table>

      {selectedEvent && (
        <div style={{
          position: 'fixed', top: '10%', left: '10%', right: '10%',
          background: 'white', border: '2px solid black', padding: '20px',
          maxHeight: '70%', overflow: 'auto'
        }}>
          <h2>Event Details</h2>
          <pre>{JSON.stringify(selectedEvent, null, 2)}</pre>
          <button onClick={() => setSelectedEvent(null)}>Закрыть</button>
        </div>
      )}
    </div>
  );
}
