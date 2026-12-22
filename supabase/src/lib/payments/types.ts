export interface CheckoutInput {
  paymentId: string;
  amountAzn: number;
  currency: string;
  /** İstifadəçi ödənişdən sonra bura qayıdır (yalnız UI üçün — ödəniş bununla TƏSDİQLƏNMİR). */
  returnUrl: string;
  /** Provayderin serverdən-servera bildiriş göndərdiyi URL. */
  webhookUrl: string;
  description: string;
}

export interface CheckoutResult {
  providerRef: string;
  redirectUrl: string;
}

export type ProviderStatus = 'paid' | 'failed' | 'cancelled';

export interface WebhookEvent {
  /** Provayderin unikal hadisə ID-si (audit üçün). */
  eventId: string;
  providerRef: string;
  status: ProviderStatus;
  amountAzn: number;
  currency: string;
  raw: unknown;
}

export interface PaymentProvider {
  name: string;
  /** false olduqda ödəniş başladıla bilməz. */
  isConfigured(): boolean;
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** İmzanı MÜTLƏQ yoxla; etibarsızdırsa xəta at. */
  parseWebhook(rawBody: string, headers: Headers): Promise<WebhookEvent>;
  /** Mümkündürsə provayderdən birbaşa status soruş (qayıdış səhifəsində ikinci yoxlama). */
  fetchStatus?(providerRef: string): Promise<ProviderStatus | 'pending'>;
}

export class PaymentNotConfiguredError extends Error {
  constructor() {
    super('Ödəniş provayderi qoşulmayıb');
  }
}
