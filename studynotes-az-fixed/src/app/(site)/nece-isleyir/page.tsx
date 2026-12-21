import Link from 'next/link';

export const metadata = { title: 'Necə işləyir? — studynotes.az' };

const STEPS = [
  ['Ödəniş et', 'Giriş paketini bir dəfə kartla ödəyirsən.'],
  ['Qeydiyyatdan keç', 'Ödəniş təsdiqləndikdən sonra ad, telefon, e-mail, sinif və şifrə ilə hesabını yaradırsan.'],
  ['Sınaq seç və həll et', 'Buraxılış və ya fənn sınağını seçib istədiyin vaxt həll edirsən.'],
  ['Analizi gör', 'Bal, düzgün/səhv sayı, mövzular üzrə faiz və tövsiyələr dərhal göstərilir.'],
  ['İnkişafını izlə', 'Bütün sınaqların "Statistikam" bölməsində toplanır və heç vaxt silinmir.'],
];

export default function Page() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl">Necə işləyir?</h1>
      <ol className="mt-8 space-y-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="card flex gap-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-800 font-bold text-white">{i + 1}</span>
            <div><h2 className="text-base">{t}</h2><p className="mt-1 text-sm text-slate-600">{d}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-8 text-center"><Link href="/odenis" className="btn-primary">Başla</Link></div>
    </section>
  );
}
