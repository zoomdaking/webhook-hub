import { describe, it, expect } from 'vitest';

const SUBSCRIBER_URL = 'http://localhost:5001';

describe('Mock-подписчик тесты', () => {
  it('успешная доставка (200)', async () => {
    const response = await fetch(`${SUBSCRIBER_URL}/deliver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' }),
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.status).toBe('ok');
  });

  it('ошибка с параметром fail=1 (500)', async () => {
    const response = await fetch(`${SUBSCRIBER_URL}/deliver?fail=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' }),
    });

    expect(response.status).toBe(500);
    const data = await response.json();
    expect(data.error).toBe('Симуляция ошибки');
  });

  it('неизвестный путь (404)', async () => {
    const response = await fetch(`${SUBSCRIBER_URL}/unknown`, {
      method: 'POST',
    });

    expect(response.status).toBe(404);
  });
});
