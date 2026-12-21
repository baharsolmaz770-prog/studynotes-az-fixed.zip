import Link from 'next/link';

const FEATURES = [
  ['Birdəfəlik ödəniş', 'Bir dəfə ödə, hesabın ömürlük aktiv qalsın. Aylıq ödəniş yoxdur.'],
  ['Real imtahan mühiti', 'Taymer, sual naviqasiyası, işarələmə və avtomatik yadda saxlama.'],
  ['Mövzu üzrə analiz', 'Hər sınaqdan sonra hansı mövzuda güclü, hansında zəif olduğunu dəqiq gör.'],
  ['İnkişaf qrafiki', 'Bütün nəticələrin saxlanır, zamanla irəliləyişini izləyirsən.'],
];

export default function Home() {
  return (
    <>
      <section className="bg-gradient-to-b from-navy-900 to-navy-800 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
          <p className="badge bg-white/10 text-sky-200">Azərbaycan məktəbliləri üçün</p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl !text-white sm:text-5xl">Sınağa hazırlaş. Səhvlərindən öyrən. Nəticəni artır.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-200">
            Buraxılış və fərdi fənn sınaqları, ətraflı mövzu analizi və şəxsi inkişaf paneli — hamısı bir yerdə.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/odenis" className="btn bg-sky-400 text-navy-950 hover:bg-sky-300">Başla</Link>
            <Link href="/sinaqlar" className="btn border border-white/30 text-white hover:bg-white/10">Sınaqlara bax</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card">
            <h2 className="text-xl">Buraxılış sınaqları</h2>
            <p className="mt-2 text-sm text-slate-600">Azərbaycan dili, Riyaziyyat və İngilis dili — hər biri 100 bal, ümumi 300 bal.</p>
          </div>
          <div className="card">
            <h2 className="text-xl">Fərdi fənn sınaqları</h2>
            <p className="mt-2 text-sm text-slate-600">İstədiyin fənni seç və yalnız ona fokuslan — hər fənn 100 bal.</p>
          </div>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="card">
              <h3 className="text-base">{t}</h3>
              <p className="mt-2 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
