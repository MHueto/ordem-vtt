import { Suspense } from 'react';
import CampaignView from '@/components/CampaignView';
import SiteHeader from '@/components/SiteHeader';

export default function CampaignPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12">
      <SiteHeader />
      <Suspense fallback={<p className="py-16 text-center text-mist">Carregando ficha…</p>}>
        <CampaignView />
      </Suspense>
    </div>
  );
}
