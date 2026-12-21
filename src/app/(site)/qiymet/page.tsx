import PricingCard from '@/components/PricingCard';

export const metadata = { title: 'Qiymət — studynotes.az' };

export default function Page() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14">
      <h1 className="text-center text-3xl sm:text-4xl">Bir dəfə ödə, həmişə istifadə et</h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
        Abunəlik yoxdur. Avtomatik yenilənmə yoxdur. Ödənişdən sonra hesabın daimi olur.
      </p>
      <div className="mt-10"><PricingCard /></div>
    </section>
  );
}
