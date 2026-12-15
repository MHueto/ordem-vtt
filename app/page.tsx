import Link from 'next/link';
import CampaignForm from '@/components/CampaignForm';
import QuickRoller from '@/components/QuickRoller';
import SiteHeader from '@/components/SiteHeader';
import { button } from '@/components/ui';

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <SiteHeader />
      <main className="grid items-start gap-8 pt-8 lg:grid-cols-12 lg:pt-16">
        <div className="space-y-8 lg:col-span-7">
          <h1 className="font-display text-6xl font-black uppercase leading-[0.9] sm:text-9xl">
            O Outro Lado pede <span className="text-danger">um teste.</span>
          </h1>
          <p className="max-w-md text-lg text-mist">Role os dados da sua mesa de Ordem Paranormal e acompanhe sua ficha no mesmo lugar. Não precisa de conta para começar.</p>
          <Link href="/campaign/local" className={`${button.primary} w-full sm:w-auto`}>
            Abrir minha ficha
          </Link>
          <div className="max-w-md border-t border-line pt-8">
            <CampaignForm />
          </div>
        </div>
        <div className="lg:col-span-5">
          <QuickRoller />
        </div>
      </main>
    </div>
  );
}
