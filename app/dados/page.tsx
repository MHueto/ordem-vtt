import Link from 'next/link';
import DicePanel from '@/components/DicePanel';

export default function DicePage() {
  return (
    <main className="dashboard">
      <div className="page-heading">
        <div>
          <p className="eyebrow">SEM CONTA</p>
          <h1>Rolar dados</h1>
          <p className="muted">As rolagens ficam só neste navegador.</p>
        </div>
        <Link href="/login">Entrar no escudo do mestre</Link>
      </div>
      <DicePanel storageKey="avulso" />
    </main>
  );
}
