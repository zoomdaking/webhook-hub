import Fastify from 'fastify';
import cors from '@fastify/cors';
import { v4 as uuidv4 } from 'uuid';
import { getSource, saveSource, getEvent, getEvents, saveEvent } from './storage.js';
import { enqueueDelivery, retryEvent, constantTimeCompare } from './delivery-queue.js';
import { CreateSourceBody, Event } from './types.js';

const fastify = Fastify({ logger: true });

await fastify.register(cors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

fastify.get('/api/sources', async (_, reply) => {
  const { getSources } = await import('./storage.js');
  const sources = await getSources();
  return reply.send(Object.values(sources));
});

fastify.post('/api/sources', async (request, reply) => {
  const body = request.body as CreateSourceBody;

  if (!body.name || body.name.length < 1 || body.name.length > 64) {
    return reply.status(400).send({ error: 'Имя обязательно (1-64 символа)' });
  }

  const id = uuidv4();
  const source = {
    id,
    name: body.name,
    secret: body.secret || null,
    subscriberUrl: body.subscriberUrl || process.env.SUBSCRIBER_URL!,
    createdAt: new Date().toISOString(),
  };

  await saveSource(source);

  return reply.status(201).send({
    id: source.id,
    name: source.name,
    ingestUrl: `http://localhost:${process.env.API_PORT || 4002}/webhooks/${source.id}`,
    hasSecret: !!source.secret,
  });
});

fastify.post('/webhooks/:sourceId', async (request, reply) => {
  const { sourceId } = request.params as { sourceId: string };
  const source = await getSource(sourceId);

  if (!source) {
    return reply.status(404).send({ error: 'Источник не найден', code: 'NOT_FOUND' });
  }

  if (source.secret) {
    const secretHeader = request.headers['x-webhook-secret'];
    if (typeof secretHeader !== 'string' || !constantTimeCompare(secretHeader, source.secret)) {
      return reply.status(401).send({ error: 'Неверный секрет', code: 'UNAUTHORIZED' });
    }
  }

  const headers = {
    'content-type': request.headers['content-type'] as string | undefined,
    'user-agent': request.headers['user-agent'] as string | undefined,
    'x-webhook-secret': source.secret ? '***' : undefined,
  };

  const event: Event = {
    id: uuidv4(),
    sourceId: source.id,
    headers,
    body: request.body,
    receivedAt: new Date().toISOString(),
    delivery: {
      status: 'pending',
      attempts: [],
      lastError: null,
    },
  };

  await saveEvent(event);

  enqueueDelivery(event, source);

  return reply.status(202).send({ eventId: event.id, status: 'received' });
});

fastify.get('/api/events', async (request, reply) => {
  const query = request.query as {
    sourceId?: string;
    status?: string;
    page?: string;
    limit?: string;
  };

  let events = await getEvents();

  if (query.sourceId) {
    events = events.filter(e => e.sourceId === query.sourceId);
  }

  if (query.status) {
    if (query.status === 'received') {
      events = events.filter(e => e.delivery.status === 'pending' && e.delivery.attempts.length === 0);
    } else {
      events = events.filter(e => e.delivery.status === query.status);
    }
  }

  const page = Math.max(1, parseInt(query.page || '1'));
  const limit = Math.min(100, parseInt(query.limit || '20'));
  const start = (page - 1) * limit;
  const items = events.slice(start, start + limit);

  return reply.send({
    items,
    page,
    limit,
    total: events.length,
  });
});

fastify.get('/api/events/:id', async (request, reply) => {
  const { id } = request.params as { id: string };
  const event = await getEvent(id);

  if (!event) {
    return reply.status(404).send({ error: 'Событие не найдено' });
  }

  return reply.send(event);
});

fastify.post('/api/events/:id/retry', async (request, reply) => {
  const { id } = request.params as { id: string };
  const event = await getEvent(id);

  if (!event) {
    return reply.status(404).send({ error: 'Событие не найдено' });
  }

  const source = await getSource(event.sourceId);
  if (!source) {
    return reply.status(404).send({ error: 'Источник не найден' });
  }

  await retryEvent(event, source);

  return reply.status(202).send({ status: 'Доставка повторена' });
});

const start = async () => {
  const port = parseInt(process.env.API_PORT || '4002');
  await fastify.listen({ port, host: '0.0.0.0' });
  console.log(`API сервер запущен на http://localhost:${port}`);
};

start();
