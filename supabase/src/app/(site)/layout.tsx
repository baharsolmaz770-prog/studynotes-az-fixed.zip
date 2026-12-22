import Link from 'next/link';
import Logo from '@/components/Logo';
import { getSessionProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NAV = [
  { href: '/', label: 'Ana səhifə' },
  { href: '/sinaqlar', label: 'Sınaqlar' },
  { href: '/nece-isleyir', label: 'Necə işləyir?' },
  { href: '/qiymet', label: 'Qiymət' },
];

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const me = await getSessionProfile();
  const home = me?.role === 'admin' ? '/admin' : '/panel';
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
          <Logo />
          <nav className="order-3 flex w-full gap-1 overflow-x-auto text-sm font-medium text-slate-600 sm:order-none sm:w-auto">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 hover:bg-ice-100 hover:text-navy-800">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {me ? (
              <Link href={home} className="btn-primary">Kabinet</Link>
            ) : (
              <>
                <Link href="/daxil-ol" className="btn-outline">Daxil ol</Link>
                <Link href="/qeydiyyat" className="btn-primary">Qeydiyyat</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="mt-20 bg-navy-950 py-10 text-sm text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
          <Logo light />
          <p>© {new Date().getFullYear()} studynotes.az — Azərbaycan məktəbliləri üçün onlayn sınaqlar</p>
        </div>
      </footer>
    </>
  );
}
