export interface Source {
  id: string;
  name: string;
  secret: string | null;
  subscriberUrl: string;
  createdAt: string;
}

export interface DeliveryAttempt {
  at: string;
  statusCode?: number;
  error?: string | null;
}

export interface Delivery {
  status: 'pending' | 'delivered' | 'failed';
  attempts: DeliveryAttempt[];
  lastError: string | null;
}

export interface Event {
  id: string;
  sourceId: string;
  headers: {
    'content-type'?: string;
    'user-agent'?: string;
    'x-webhook-secret'?: string;
  };
  body: any;
  receivedAt: string;
  delivery: Delivery;
}

export interface CreateSourceBody {
  name: string;
  secret?: string;
  subscriberUrl?: string;
}
