import { PaymentNotConfiguredError, type PaymentProvider } from '../types';

/** Real provayder seçilməyibsə istifadə olunur. Heç vaxt uğurlu ödəniş uydurmur. */
export const unconfiguredProvider: PaymentProvider = {
  name: 'unconfigured',
  isConfigured: () => false,
  async createCheckout() {
    throw new PaymentNotConfiguredError();
  },
  async parseWebhook() {
    throw new PaymentNotConfiguredError();
  },
};
