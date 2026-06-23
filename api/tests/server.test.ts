import { describe, it, expect } from 'vitest';

const API_URL = 'http://localhost:4002';

describe('API тесты', () => {
  let sourceId: string;
  let eventId: string;

  it('создание источника', async () => {
    const response = await fetch(`${API_URL}/api/sources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'test',
        secret: 'secret123',
        subscriberUrl: 'http://localhost:5001/deliver',
      }),
    });

    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.id).toBeDefined();
    expect(data.name).toBe('test');
    expect(data.hasSecret).toBe(true);
    sourceId = data.id;
  });

  it('отправка webhook с правильным секретом', async () => {
    const response = await fetch(`${API_URL}/webhooks/${sourceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': 'secret123',
      },
      body: JSON.stringify({ orderId: 42, amount: 100 }),
    });

    expect(response.status).toBe(202);
    const data = await response.json();
    expect(data.eventId).toBeDefined();
    expect(data.status).toBe('received');
    eventId = data.eventId;
  });

  it('отправка webhook с неверным секретом (401)', async () => {
    const response = await fetch(`${API_URL}/webhooks/${sourceId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': 'wrong-key',
      },
      body: JSON.stringify({ test: 'data' }),
    });

    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data.code).toBe('UNAUTHORIZED');
  });

  it('несуществующий источник (404)', async () => {
    const response = await fetch(`${API_URL}/webhooks/non-existent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' }),
    });

    expect(response.status).toBe(404);
    const data = await response.json();
    expect(data.code).toBe('NOT_FOUND');
  });

  it('получение списка событий', async () => {
    const response = await fetch(`${API_URL}/api/events`);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.items).toBeDefined();
    expect(data.total).toBeDefined();
  });

  it('получение деталей события', async () => {
    const response = await fetch(`${API_URL}/api/events/${eventId}`);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.id).toBe(eventId);
    expect(data.body).toBeDefined();
  });

  it('несуществующее событие (404)', async () => {
    const response = await fetch(`${API_URL}/api/events/non-existent`);
    expect(response.status).toBe(404);
  });

  it('повторная доставка события', async () => {
    const response = await fetch(`${API_URL}/api/events/${eventId}/retry`, {
      method: 'POST',
    });
    expect(response.status).toBe(202);
  });

  it('повторная доставка несуществующего события (404)', async () => {
    const response = await fetch(`${API_URL}/api/events/non-existent/retry`, {
      method: 'POST',
    });
    expect(response.status).toBe(404);
  });
});
