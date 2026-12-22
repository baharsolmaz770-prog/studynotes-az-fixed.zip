import Link from 'next/link';
import Logo from '@/components/Logo';
import LogoutButton from '@/components/LogoutButton';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const NAV = [
  { href: '/admin', label: 'İcmal' },
  { href: '/admin/shagirdler', label: 'Şagirdlər' },
  { href: '/admin/sinaqlar', label: 'Sınaqlar' },
  { href: '/admin/fenler', label: 'Fənn və mövzular' },
  { href: '/admin/odenisler', label: 'Ödənişlər' },
  { href: '/admin/yoxlama', label: 'Yoxlama' },
  { href: '/admin/neticeler', label: 'Nəticələr' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-screen">
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3"><Logo href="/admin" light /><span className="badge bg-white/10 text-sky-200">Admin</span></div>
          <LogoutButton className="btn border border-white/30 text-white hover:bg-white/10" />
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 text-sm font-medium">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-slate-200 hover:bg-white/10">{n.label}</Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
