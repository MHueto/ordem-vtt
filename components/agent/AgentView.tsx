'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import type { RollOutcome } from '@/lib/dice';
import { useAgent } from '@/lib/useAgent';
import { useRolls } from '@/lib/useRolls';
import { database, errorMessage } from '@/lib/workspace';
import { Shell, useOwner } from '../GmSession';
import RollResult from '../RollResult';
import type { Homebrew, HomebrewKind } from './Collection';
import { Identity, Skills, Vitals } from './SheetCore';
import SheetTabs from './SheetTabs';

export default function AgentView() {
  const { id } = useParams<{ id: string }>();
  const user = useOwner();
  const { agent, ownerId, change, state, error, retry } = useAgent(id);
  const { last, perform } = useRolls(`agente-${id}`);
  const [campaigns, setCampaigns] = useState<string[]>([]);
  const [homebrew, setHomebrew] = useState<Homebrew[]>([]);
  const [rollError, setRollError] = useState('');
  const [visible, setVisible] = useState(false);
  const [isGm, setIsGm] = useState(false);

  useEffect(() => {
    let active = true;
    const db = database();
    db.from('campaign_agents').select('campaign_id').eq('agent_id', id).then(({ data }) => {
      if (active && data) setCampaigns(data.map((row) => row.campaign_id as string));
    });
    db.rpc('is_agent_gm', { target: id }).then(({ data }) => {
      if (active) setIsGm(data === true);
    });
    db.from('homebrew').select('*').then(({ data }) => {
      if (active && data) setHomebrew(data as Homebrew[]);
    });
    return () => {
      active = false;
    };
  }, [id]);

  const roll = useCallback(
    (expression: string, label: string): RollOutcome | null => {
      try {
        const entry = perform(expression, label);
        setRollError('');
        setVisible(true);
        const rows = campaigns.map((campaign_id) => ({
          campaign_id,
          label: `${agent?.name ?? 'Agente'}: ${label}`.slice(0, 200),
          expression: entry.expression.slice(0, 100),
          total: entry.total,
        }));
        if (rows.length) {
          void database().from('campaign_rolls').insert(rows).then(({ error: sendError }) => {
            if (sendError) setRollError('A rolagem não chegou ao mestre. Confira a conexão.');
          });
        }
        return entry.outcome;
      } catch (cause) {
        setRollError(errorMessage(cause));
        return null;
      }
    },
    [perform, campaigns, agent?.name],
  );

  async function saveHomebrew(kind: HomebrewKind, item: { id: string; name: string }) {
    const { data, error: saveError } = await database().from('homebrew').insert({ kind, data: item }).select().single();
    if (saveError) setRollError(errorMessage(saveError));
    else setHomebrew((previous) => [...previous, data as Homebrew]);
  }

  // Só o dono e o mestre editam; o banco também recusa gravação de outra pessoa.
  const readOnly = ownerId !== user && !isGm;
  const back = isGm && ownerId !== user ? { href: campaigns[0] ? `/campaign/${campaigns[0]}` : '/campaign/dashboard', label: 'Voltar à campanha' } : { href: '/agentes', label: 'Meus agentes' };

  return (
    <Shell>
      <main id="main" className="agent-page">
        <div className="section-heading">
          <Link href={back.href}>← {back.label}</Link>
          <span role="status" className="muted">
            {state === 'salvando' ? 'Salvando…' : state === 'erro' ? 'Não salvo' : agent ? 'Salvo' : ''}
          </span>
        </div>
        {error && (
          <div className="error" role="alert">
            {error} {state === 'erro' && <button type="button" onClick={() => void retry()}>Tentar novamente</button>}
          </div>
        )}
        {rollError && (
          <p className="error" role="alert">
            {rollError}
          </p>
        )}
        {!agent ? (
          !error && <p role="status">Carregando ficha…</p>
        ) : (
          <>
            {readOnly && <p className="notice">Consulta: só o dono e o mestre podem alterar esta ficha.</p>}
            <fieldset className="plain" disabled={readOnly}>
              <Identity agent={agent} change={change} roll={roll} />
            </fieldset>
            <div className="agent-columns">
              <fieldset className="plain" disabled={readOnly}>
                <Vitals agent={agent} change={change} roll={roll} />
              </fieldset>
              <fieldset className="plain" disabled={readOnly}>
                <Skills agent={agent} change={change} roll={roll} />
              </fieldset>
              <SheetTabs agent={agent} change={change} roll={roll} readOnly={readOnly} homebrew={homebrew} onSaveHomebrew={readOnly ? undefined : (kind, item) => void saveHomebrew(kind, item)} />
            </div>
          </>
        )}
        {visible && last && (
          <aside className="roll-toast" aria-label="Última rolagem">
            <button type="button" aria-label="Fechar resultado" onClick={() => setVisible(false)}>
              ×
            </button>
            <RollResult entry={last} empty="" />
          </aside>
        )}
      </main>
    </Shell>
  );
}
