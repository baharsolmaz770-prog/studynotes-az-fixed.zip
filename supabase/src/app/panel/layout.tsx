import Link from 'next/link';
import Logo from '@/components/Logo';
import LogoutButton from '@/components/LogoutButton';
import { requireStudent } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NAV = [
  { href: '/panel', label: 'İcmal' },
  { href: '/panel/sinaqlar', label: 'Sınaqlar' },
  { href: '/panel/statistikam', label: 'Statistikam' },
  { href: '/panel/neticelerim', label: 'Nəticələrim' },
  { href: '/panel/sehvler', label: '📕 Səhv dəftəri' },
  { href: '/panel/vaxt', label: '⏱️ Vaxt rentgeni' },
  { href: '/panel/yol', label: '🚀 Yol xəritəsi' },
  { href: '/panel/profilim', label: 'Profilim' },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStudent();
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo href="/panel" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:block">{me.first_name} {me.last_name}</span>
            <LogoutButton />
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm font-medium">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-slate-600 hover:bg-ice-100 hover:text-navy-800">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
