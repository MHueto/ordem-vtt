import { Suspense } from 'react';
import AgentView from '@/components/agent/AgentView';
import { GmSession, Loading } from '@/components/GmSession';

export default function AgentPage() {
  return <Suspense fallback={<Loading />}><GmSession><AgentView /></GmSession></Suspense>;
}
