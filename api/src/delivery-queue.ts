import { Event, Source, DeliveryAttempt } from './types.js';
import { updateEvent } from './storage.js';

interface QueuedEvent {
  event: Event;
  source: Source;
  attemptNumber: number;
}

const delays = [1000, 3000, 9000]; // 1с, 3с, 9с
let queue: QueuedEvent[] = [];
let isProcessing = false;

async function deliver(event: Event, source: Source): Promise<{ success: boolean; statusCode?: number; error?: string }> {
  const payload = {
    eventId: event.id,
    sourceId: event.sourceId,
    payload: event.body,
    receivedAt: event.receivedAt,
  };

  const subscriberUrl = source.subscriberUrl;

  try {
    const response = await fetch(subscriberUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const success = response.ok;
    return {
      success,
      statusCode: response.status,
      error: success ? undefined : `HTTP ${response.status}`
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Network error'
    };
  }
}

async function processEvent(queued: QueuedEvent) {
  const { event, source, attemptNumber } = queued;
  const attemptIndex = event.delivery.attempts.length;

  console.log(`[Delivery] Event ${event.id}, attempt ${attemptNumber + 1}/${delays.length}`);

  const result = await deliver(event, source);

  const attempt: DeliveryAttempt = {
    at: new Date().toISOString(),
    ...(result.statusCode && { statusCode: result.statusCode }),
    ...(result.error && { error: result.error })
  };

  await updateEvent(event.id, (e) => {
    e.delivery.attempts.push(attempt);
    if (result.success) {
      e.delivery.status = 'delivered';
      e.delivery.lastError = null;
    } else {
      e.delivery.lastError = result.error || 'Unknown error';
      if (attemptNumber + 1 >= delays.length) {
        e.delivery.status = 'failed';
      } else {
        e.delivery.status = 'pending';
      }
    }
    return e;
  });

  if (!result.success && attemptNumber + 1 < delays.length) {
    setTimeout(() => {
      queue.push({ event, source, attemptNumber: attemptNumber + 1 });
      processQueue();
    }, delays[attemptNumber]);
  }
}

async function processQueue() {
  if (isProcessing || queue.length === 0) return;
  isProcessing = true;

  const item = queue.shift();
  if (item) {
    await processEvent(item);
  }

  isProcessing = false;
  if (queue.length > 0) {
    processQueue();
  }
}

export function enqueueDelivery(event: Event, source: Source) {
  queue.push({ event, source, attemptNumber: 0 });
  processQueue();
}

export async function retryEvent(event: Event, source: Source) {
  await updateEvent(event.id, (e) => {
    e.delivery.status = 'pending';
    e.delivery.attempts = [];
    e.delivery.lastError = null;
    return e;
  });

  const updated = await updateEvent(event.id, e => e);
  if (updated) {
    enqueueDelivery(updated, source);
  }
}
