'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { defense, maximums, normalizeAgent } from '@/lib/agent';
import type { AgentRow } from '@/lib/useAgent';
import { database, errorMessage } from '@/lib/workspace';

interface RollRow { id: string; label: string; expression: string; total: number; created_at: string }

/** Escudo do mestre: convite, fichas da mesa e rolagens dos jogadores. */
export default function CampaignPlayers({ campaignId }: { campaignId: string }) {
  const [code, setCode] = useState('');
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [rolls, setRolls] = useState<RollRow[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const db = database();
    const [invite, members, history, privacy] = await Promise.all([
      db.from('gm_invites').select('code').eq('campaign_id', campaignId).maybeSingle(),
      db.from('campaign_agents').select('agents(*)').eq('campaign_id', campaignId).order('joined_at'),
      db.from('campaign_rolls').select('*').eq('campaign_id', campaignId).order('created_at', { ascending: false }).limit(40),
      db.from('gm_private_agents').select('agent_id').eq('campaign_id', campaignId),
    ]);
    const failure = invite.error ?? members.error ?? history.error ?? privacy.error;
    if (failure) return setError(errorMessage(failure));
    setHidden((privacy.data ?? []).map((row) => row.agent_id as string));
    setCode(invite.data?.code ?? '');
    setAgents((members.data ?? []).map((row) => row.agents as unknown as AgentRow).filter(Boolean));
    setRolls((history.data as RollRow[] | null) ?? []);
  }, [campaignId]);

  useEffect(() => {
    void Promise.resolve().then(load);
    const db = database();
    const channel = db
      .channel(`shield_${campaignId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'campaign_rolls', filter: `campaign_id=eq.${campaignId}` }, (payload) =>
        setRolls((previous) => [payload.new as RollRow, ...previous].slice(0, 40)),
      )
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'agents' }, (payload) => {
        const row = payload.new as AgentRow;
        setAgents((previous) => previous.map((item) => (item.id === row.id ? row : item)));
      })
      .subscribe();
    return () => {
      db.removeChannel(channel);
    };
  }, [campaignId, load]);

  async function newCode() {
    if (code && !confirm('Gerar outro código? O atual deixa de funcionar.')) return;
    const value = crypto.randomUUID().replace(/-/g, '').slice(0, 10).toUpperCase();
    const { error: saveError } = await database().from('gm_invites').upsert({ campaign_id: campaignId, code: value });
    if (saveError) setError(errorMessage(saveError));
    else setCode(value);
  }

  async function togglePrivate(row: AgentRow) {
    const table = database().from('gm_private_agents');
    const isPrivate = hidden.includes(row.id);
    const { error: saveError } = isPrivate
      ? await table.delete().eq('campaign_id', campaignId).eq('agent_id', row.id)
      : await table.insert({ campaign_id: campaignId, agent_id: row.id });
    if (saveError) return setError(errorMessage(saveError));
    setError('');
    setHidden((previous) => (isPrivate ? previous.filter((id) => id !== row.id) : [...previous, row.id]));
  }

  async function remove(row: AgentRow) {
    if (!confirm(`Remover "${row.data.name}" da campanha? A ficha continua com o jogador.`)) return;
    const { error: removeError } = await database().from('campaign_agents').delete().eq('campaign_id', campaignId).eq('agent_id', row.id);
    if (removeError) setError(errorMessage(removeError));
    else await load();
  }

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Convite</h2>
            <p className="muted">Os jogadores não veem NPCs, locais nem anotações. Eles consultam as fichas uns dos outros, menos as privadas.</p>
          </div>
          <button type="button" onClick={newCode}>
            {code ? 'Trocar código' : 'Gerar código'}
          </button>
        </div>
        {code && (
          <p className="invite-code">
            <output>{code}</output>
            <button type="button" onClick={() => navigator.clipboard.writeText(code)}>
              Copiar
            </button>
          </p>
        )}
      </section>

      <div className="campaign-grid">
        {agents.map((row) => {
          const agent = normalizeAgent(row.data);
          const max = maximums(agent);
          return (
            <article key={row.id} className="panel agent-card">
              <h2>{agent.name}</h2>
              <p className="muted">
                {agent.player || 'Jogador'} · {agent.className} · NEX {agent.nex}%
              </p>
              <dl className="stats-line">
                <div><dt>Vida</dt><dd>{agent.pv.current}/{max.pv}</dd></div>
                <div><dt>Sanidade</dt><dd>{agent.san.current}/{max.san}</dd></div>
                <div><dt>Esforço</dt><dd>{agent.pe.current}/{max.pe}</dd></div>
                <div><dt>Defesa</dt><dd>{defense(agent)}</dd></div>
              </dl>
              {agent.conditions && <p>Condições: {agent.conditions}</p>}
              <p className="muted">{hidden.includes(row.id) ? 'Privada: só o dono e você veem.' : 'Visível para a mesa.'}</p>
              <div className="actions">
                <Link className="open-sheet" href={`/agentes/${row.id}`}>
                  Abrir ficha
                </Link>
                <button type="button" aria-pressed={hidden.includes(row.id)} onClick={() => togglePrivate(row)}>
                  {hidden.includes(row.id) ? 'Liberar para a mesa' : 'Tornar privada'}
                </button>
                <button type="button" onClick={() => remove(row)}>
                  Remover
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!agents.length && <p className="muted">Nenhum agente entrou ainda.</p>}

      <section className="panel rolls-panel">
        <h2>Rolagens da mesa</h2>
        {!rolls.length && <p className="muted">Nenhuma rolagem ainda.</p>}
        <ul className="roll-history">
          {rolls.map((row) => (
            <li key={row.id}>
              <strong>{row.total}</strong>
              <span>
                {row.label}
                <small>
                  {row.expression} · {new Date(row.created_at).toLocaleTimeString('pt-BR')}
                </small>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
