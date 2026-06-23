'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

interface DeliveryAttempt {
  at: string;
  statusCode?: number;
  error?: string | null;
}

interface Event {
  id: string;
  sourceId: string;
  receivedAt: string;
  delivery: {
    status: string;
    attempts: DeliveryAttempt[];
    lastError: string | null;
  };
  headers: {
    'content-type'?: string;
    'user-agent'?: string;
    'x-webhook-secret'?: string;
  };
  body: any;
}

export default function EventDetails() {
  const params = useParams();
  const router = useRouter();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  const fetchEvent = async () => {
    try {
      const res = await fetch(`${API_URL}/api/events/${params.id}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError('Событие не найдено');
        } else {
          setError('Ошибка загрузки события');
        }
        setLoading(false);
        return;
      }
      const data = await res.json();
      setEvent(data);
      setLoading(false);
    } catch (error) {
      setError('Ошибка загрузки события');
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!event) return;
    try {
      await fetch(`${API_URL}/api/events/${event.id}/retry`, { method: 'POST' });
      alert('Доставка повторена');
      fetchEvent();
    } catch (error) {
      console.error('Ошибка повторной доставки:', error);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [params.id]);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <h2>Загрузка...</h2>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <h2 style={{ color: 'red' }}>{error || 'Событие не найдено'}</h2>
        <button onClick={() => router.push('/')}>Вернуться к списку</button>
      </div>
    );
  }

  return (
    <div style={{ padding: '30px', fontFamily: 'system-ui, sans-serif', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>Детали события</h1>
        <button onClick={() => router.push('/')} style={{ fontSize: '16px', cursor: 'pointer' }}>
          Назад к списку
        </button>
      </div>

      <div style={{ marginBottom: '20px', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
        <h3>Информация о событии</h3>
        <table cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
          <tr>
            <td><strong>ID:</strong></td>
            <td>{event.id}</td>
          </tr>
          <tr>
            <td><strong>ID источника:</strong></td>
            <td>{event.sourceId}</td>
          </tr>
          <tr>
            <td><strong>Время получения:</strong></td>
            <td>{new Date(event.receivedAt).toLocaleString()}</td>
          </tr>
          <tr>
            <td><strong>Статус:</strong></td>
            <td style={{
              color: event.delivery.status === 'delivered' ? 'green' :
                event.delivery.status === 'failed' ? 'red' : 'orange',
              fontWeight: 'bold'
            }}>
              {event.delivery.status === 'delivered' ? 'Доставлено' :
                event.delivery.status === 'failed' ? 'Ошибка' : 'В обработке'}
            </td>
          </tr>
          <tr>
            <td><strong>Последняя ошибка:</strong></td>
            <td style={{ color: event.delivery.lastError ? 'red' : 'green' }}>
              {event.delivery.lastError || 'Нет ошибок'}
            </td>
          </tr>
          </tbody>
        </table>
      </div>

      <div style={{ marginBottom: '20px', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
        <h3>Заголовки запроса</h3>
        <pre style={{ background: 'white', padding: '15px', borderRadius: '4px', overflow: 'auto' }}>
          {JSON.stringify(event.headers, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '20px', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
        <h3>Тело запроса</h3>
        <pre style={{ background: 'white', padding: '15px', borderRadius: '4px', overflow: 'auto' }}>
          {JSON.stringify(event.body, null, 2)}
        </pre>
      </div>

      <div style={{ marginBottom: '30px', padding: '20px', background: '#f8f9fa', borderRadius: '8px' }}>
        <h3>Попытки доставки ({event.delivery.attempts.length})</h3>
        {event.delivery.attempts.length === 0 ? (
          <p style={{ color: '#666' }}>Попыток ещё не было</p>
        ) : (
          <table border={1} cellPadding="8" style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
            <thead>
            <tr style={{ background: '#e9ecef' }}>
              <th>Попытка</th>
              <th>Время</th>
              <th>Код ответа</th>
              <th>Ошибка</th>
            </tr>
            </thead>
            <tbody>
            {event.delivery.attempts.map((attempt, index) => (
              <tr key={index}>
                <td>{index + 1}</td>
                <td>{new Date(attempt.at).toLocaleString()}</td>
                <td>{attempt.statusCode || '-'}</td>
                <td style={{ color: attempt.error ? 'red' : 'green' }}>
                  {attempt.error || 'Успешно'}
                </td>
              </tr>
            ))}
            </tbody>
          </table>
        )}
      </div>

      <button
        onClick={handleRetry}
        style={{
          padding: '12px 24px',
          background: '#0070f3',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
      >
        Повторить доставку
      </button>
    </div>
  );
}
