const ASAAS_BASE_URL =
  process.env.ASAAS_ENVIRONMENT === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://sandbox.asaas.com/api/v3';

function getApiKey(): string {
  const key = process.env.ASAAS_API_KEY;
  if (!key) throw new Error('ASAAS_API_KEY not configured');
  return key;
}

async function asaasFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${ASAAS_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      access_token: getApiKey(),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      (body as { errors?: { description?: string }[] }).errors?.[0]?.description ??
        `Asaas error: ${res.status}`,
    );
  }
  return res.json();
}

/** Cria customer no Asaas (company vira customer). */
export async function createCustomer(params: {
  name: string;
  cpfCnpj: string;
  email?: string;
  phone?: string;
}) {
  return asaasFetch('/customers', { method: 'POST', body: JSON.stringify(params) });
}

/** Cria assinatura recorrente. */
export async function createSubscription(params: {
  customer: string;
  billingType: 'BOLETO' | 'CREDIT_CARD' | 'PIX';
  value: number;
  cycle: 'MONTHLY';
  description: string;
  nextDueDate: string; // YYYY-MM-DD
}) {
  return asaasFetch('/subscriptions', { method: 'POST', body: JSON.stringify(params) });
}

/** Busca assinatura por ID. */
export async function getSubscription(id: string) {
  return asaasFetch(`/subscriptions/${id}`);
}

/** Lista pagamentos de uma assinatura. */
export async function listPayments(subscriptionId: string) {
  return asaasFetch(`/subscriptions/${subscriptionId}/payments`);
}

/** Busca pagamento por ID. */
export async function getPayment(id: string) {
  return asaasFetch(`/payments/${id}`);
}

/** Obtém QR Code PIX de um pagamento. */
export async function getPixQrCode(paymentId: string) {
  return asaasFetch(`/payments/${paymentId}/pixQrCode`);
}
