import { PaymentNotConfiguredError, type PaymentProvider } from '../types';

/**
 * REAL PROVAYDER ÜÇÜN ŞABLON.
 *
 * Provayderin (məs. Epoint, Kapital Bank, PayRiff və s.) rəsmi sənədlərinə əsasən
 * aşağıdakı 3 funksiyanı doldur, sonra:
 *   1) bu faylı kopyala (məs. providers/epoint.ts) və adını dəyiş,
 *   2) src/lib/payments/index.ts-dəki REGISTRY-yə əlavə et,
 *   3) .env-də PAYMENT_PROVIDER=<ad> və açarları yaz,
 *   4) provayderin kabinetində webhook URL-ni  https://studynotes.az/api/payment/webhook  təyin et.
 *
 * Qaydalar (sistem bunlara güvənir):
 *   - parseWebhook imzanı (HMAC və ya provayderin mexanizmi) YOXLAMALI və etibarsızdırsa xəta atmalıdır.
 *   - parseWebhook qaytardığı amountAzn real ödənilən məbləğ olmalıdır — server onu bazadakı qiymətlə müqayisə edir.
 *   - createCheckout-un qaytardığı providerRef provayderin ödəniş/sifariş ID-sidir və webhook-da eynisi gəlməlidir.
 */
export const templateProvider: PaymentProvider = {
  name: 'template',
  isConfigured: () => false, // həqiqi implementasiyadan sonra: !!process.env.PAYMENT_API_KEY && ...

  async createCheckout(_input) {
    // TODO: provayderin API-sinə sorğu göndər, ödəniş səhifəsinin URL-ni və sifariş ID-sini qaytar.
    // return { providerRef: '<provayder sifariş ID>', redirectUrl: '<ödəniş səhifəsi URL>' };
    throw new PaymentNotConfiguredError();
  },

  async parseWebhook(_rawBody, _headers) {
    // TODO: 1) imzanı yoxla  2) JSON-u parse et  3) aşağıdakı formada qaytar:
    // return { eventId, providerRef, status: 'paid' | 'failed' | 'cancelled', amountAzn, currency, raw };
    throw new PaymentNotConfiguredError();
  },

  // İstəyə bağlı, lakin tövsiyə olunur:
  // async fetchStatus(providerRef) { ... return 'paid' | 'failed' | 'cancelled' | 'pending'; },
};
