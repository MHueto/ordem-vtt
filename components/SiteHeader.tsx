import Link from 'next/link';

const link = 'flex min-h-11 items-center rounded-md px-4 transition-all duration-200 ease-in-out hover:bg-raised hover:text-bone active:scale-95';

export default function SiteHeader() {
  return (
    <header className="flex items-center justify-between gap-4 border-b border-line py-4">
      <Link href="/" className="font-display text-2xl font-black">
        Ordem <span className="text-danger">VTT</span>
      </Link>
      <nav className="flex gap-1 text-sm text-mist">
        <Link href="/campaign/local" className={link}>
          Ficha
        </Link>
        <Link href="/login" className={link}>
          Entrar
        </Link>
      </nav>
    </header>
  );
}
