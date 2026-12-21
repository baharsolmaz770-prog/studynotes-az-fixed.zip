import { getPriceAzn, getProvider } from '@/lib/payments';
import PayButton from '@/components/PayButton';

const PERKS = [
  'Birdəfəlik ödəniş — aylıq və ya illik ödəniş yoxdur',
  'Hesabın müddəti bitmir, ömürlük giriş',
  'İstədiyin qədər sınaq həll et',
  'Hər sınaqdan sonra ətraflı mövzu analizi',
  'Bütün nəticələr və inkişaf qrafiki həmişə hesabında qalır',
];

export default async function PricingCard() {
  const price = await getPriceAzn();
  const ready = getProvider().isConfigured() && price > 0;
  return (
    <div className="card mx-auto max-w-md border-navy-800/20 text-center">
      <p className="badge bg-ice-100 text-navy-800">Birdəfəlik giriş paketi</p>
      <p className="mt-4 text-5xl font-extrabold text-navy-900">
        {price > 0 ? price.toFixed(2) : '—'} <span className="text-2xl font-bold text-slate-500">₼</span>
      </p>
      <p className="mt-1 text-sm text-slate-500">yalnız bir dəfə</p>
      <ul className="my-6 space-y-2 text-left text-sm">
        {PERKS.map((p) => (
          <li key={p} className="flex gap-2"><span className="font-bold text-sky-600">✓</span>{p}</li>
        ))}
      </ul>
      <PayButton disabled={!ready} />
      {!ready && <p className="mt-3 text-xs text-slate-500">Ödəniş tezliklə aktiv olacaq.</p>}
      <p className="mt-4 text-xs text-slate-500">Ödənişdən sonra qeydiyyat səhifəsinə yönləndiriləcəksən.</p>
    </div>
  );
}
