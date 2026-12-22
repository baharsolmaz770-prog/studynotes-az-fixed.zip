import Link from 'next/link';

export default function Logo({ href = '/', light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-navy-900'}`}>
      studynotes<span className="text-sky-500">.az</span>
    </Link>
  );
}
