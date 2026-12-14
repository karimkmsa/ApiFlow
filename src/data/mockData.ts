import { ApiRequestItem, ApiResponseData, Workspace } from '@/types';

const PAYMENTS_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.stripe.com/v1';

const AUTH_BASE =
  process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || 'https://api.apiflow.dev/v1';

export const DEFAULT_TEST_URL =
  process.env.NEXT_PUBLIC_DEFAULT_TEST_URL || `${PAYMENTS_BASE}/payment_intents`;

export const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: 'ws-payments',
    name: 'Payments Core API',
    description: 'Stripe webhooks, checkout sessions, and refund endpoints.',
    requestCount: 12,
    updatedAt: 'Updated 2h ago',
  },
  {
    id: 'ws-auth',
    name: 'Auth & Identity Service',
    description: 'JWT login, registration, and session verification routes.',
    requestCount: 8,
    updatedAt: 'Updated 1d ago',
  },
  {
    id: 'ws-orders',
    name: 'Orders & Fulfillment',
    description: 'Order lifecycle, shipment tracking, and invoice generation.',
    requestCount: 15,
    updatedAt: 'Updated 3d ago',
  },
  {
    id: 'ws-inventory',
    name: 'Inventory Sync',
    description: 'Warehouse stock levels, SKU lookups, and batch updates.',
    requestCount: 6,
    updatedAt: 'Updated 5d ago',
  },
  {
    id: 'ws-notifications',
    name: 'Notifications Gateway',
    description: 'Transactional email, webhook dispatch, and delivery status.',
    requestCount: 4,
    updatedAt: 'Updated 1w ago',
  },
  {
    id: 'ws-catalog',
    name: 'Public Catalog API',
    description: 'Product listings, category filters, and search endpoints.',
    requestCount: 9,
    updatedAt: 'Updated 2w ago',
  },
];

export const INITIAL_SAVED_REQUESTS: ApiRequestItem[] = [
  {
    id: 'req-1',
    workspaceId: 'ws-payments',
    name: 'List Payment Intents',
    method: 'GET',
    url: `${PAYMENTS_BASE}/payment_intents`,
    params: [
      { id: 'p-1', key: 'limit', value: '10', enabled: true },
      { id: 'p-2', key: 'expand[]', value: 'data.customer', enabled: true },
    ],
    headers: [
      {
        id: 'h-1',
        key: 'Authorization',
        value: 'Bearer sk_test_51P0example',
        enabled: true,
      },
      { id: 'h-2', key: 'Accept', value: 'application/json', enabled: true },
    ],
    body: '',
    updatedAt: 'Updated 2h ago',
  },
  {
    id: 'req-2',
    workspaceId: 'ws-payments',
    name: 'Create Checkout Session',
    method: 'POST',
    url: `${PAYMENTS_BASE}/checkout/sessions`,
    params: [],
    headers: [
      { id: 'h-3', key: 'Content-Type', value: 'application/json', enabled: true },
    ],
    body: JSON.stringify(
      {
        mode: 'payment',
        currency: 'usd',
        success_url: 'https://apiflow.dev/success',
        cancel_url: 'https://apiflow.dev/cancel',
      },
      null,
      2
    ),
    updatedAt: 'Updated 4h ago',
  },
  {
    id: 'req-3',
    workspaceId: 'ws-payments',
    name: 'Update Webhook Endpoint',
    method: 'PUT',
    url: `${PAYMENTS_BASE}/webhook_endpoints/we_123`,
    params: [],
    headers: [
      { id: 'h-4', key: 'Content-Type', value: 'application/json', enabled: true },
    ],
    body: JSON.stringify(
      {
        enabled_events: ['payment_intent.succeeded', 'charge.refunded'],
        disabled: false,
      },
      null,
      2
    ),
    updatedAt: 'Updated 1d ago',
  },
  {
    id: 'req-4',
    workspaceId: 'ws-payments',
    name: 'Modify Refund Reason',
    method: 'PATCH',
    url: `${PAYMENTS_BASE}/refunds/re_987`,
    params: [],
    headers: [
      { id: 'h-5', key: 'Content-Type', value: 'application/json', enabled: true },
    ],
    body: JSON.stringify({ reason: 'requested_by_customer' }, null, 2),
    updatedAt: 'Updated 2d ago',
  },
  {
    id: 'req-5',
    workspaceId: 'ws-payments',
    name: 'Revoke API Token',
    method: 'DELETE',
    url: `${PAYMENTS_BASE}/tokens/tok_456`,
    params: [],
    headers: [],
    body: '',
    updatedAt: 'Updated 3d ago',
  },
  {
    id: 'req-6',
    workspaceId: 'ws-auth',
    name: 'Login User',
    method: 'POST',
    url: `${AUTH_BASE}/auth/login`,
    params: [],
    headers: [
      { id: 'h-6', key: 'Content-Type', value: 'application/json', enabled: true },
    ],
    body: JSON.stringify(
      { email: 'developer@apiflow.dev', password: '********' },
      null,
      2
    ),
    updatedAt: 'Updated 1d ago',
  },
];

export const INITIAL_EMPTY_RESPONSE: ApiResponseData | null = null;