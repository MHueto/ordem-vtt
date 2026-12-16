'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { normalizeAgent, skillBonus } from '@/lib/agent';
import { attributeTest, rollDice } from '@/lib/dice';
import type { AgentRow } from '@/lib/useAgent';
import { database, errorMessage } from '@/lib/workspace';

interface Combatant { id: string; name: string; initiative: number; expression: string; pv: number; isThreat: boolean }
interface CombatState { round: number; turn: number; list: Combatant[] }

const EMPTY: CombatState = { round: 1, turn: 0, list: [] };

/** Ordem de iniciativa, visível só para o mestre. */
export default function Combat({ campaignId }: { campaignId: string }) {
  const [combat, setCombat] = useState<CombatState | null>(null);
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const db = database();
    Promise.all([
      db.from('gm_combats').select('data').eq('campaign_id', campaignId).maybeSingle(),
      db.from('campaign_agents').select('agents(*)').eq('campaign_id', campaignId),
    ]).then(([saved, members]) => {
      if (!active) return;
      const failure = saved.error ?? members.error;
      if (failure) setError(errorMessage(failure));
      setCombat((saved.data?.data as CombatState | undefined) ?? EMPTY);
      setAgents((members.data ?? []).map((row) => row.agents as unknown as AgentRow).filter(Boolean));
    });
    return () => {
      active = false;
    };
  }, [campaignId]);

  function save(next: CombatState) {
    setCombat(next);
    void database().from('gm_combats').upsert({ campaign_id: campaignId, data: next }).then(({ error: saveError }) => setError(saveError ? errorMessage(saveError) : ''));
  }

  if (!combat) return <p role="status">Carregando combate…</p>;
  const state = combat;

  function addAgents() {
    const added = agents
      .filter((row) => !state.list.some((item) => item.id === row.id))
      .map((row) => {
        const agent = normalizeAgent(row.data);
        const expression = attributeTest(agent.attributes.AGI, skillBonus(agent, 'Iniciativa'));
        return { id: row.id, name: agent.name, expression, initiative: rollDice(expression).total, pv: 0, isThreat: false };
      });
    save({ ...state, turn: 0, list: [...state.list, ...added].sort((a, b) => b.initiative - a.initiative) });
  }

  function addThreat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const expression = String(values.get('expression')).trim() || '1d20';
    try {
      const entry = { id: crypto.randomUUID(), name: String(values.get('name')).trim(), expression, initiative: rollDice(expression).total, pv: Number(values.get('pv')) || 0, isThreat: true };
      save({ ...state, turn: 0, list: [...state.list, entry].sort((a, b) => b.initiative - a.initiative) });
      form.reset();
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  const patch = (id: string, values: Partial<Combatant>) => save({ ...state, list: state.list.map((item) => (item.id === id ? { ...item, ...values } : item)) });

  function nextTurn() {
    const turn = state.turn + 1;
    if (turn >= state.list.length) save({ ...state, turn: 0, round: state.round + 1 });
    else save({ ...state, turn });
  }

  return (
    <section className="panel">
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="section-heading">
        <h2>Rodada {state.round}</h2>
        <div className="actions">
          <button type="button" className="primary" disabled={!state.list.length} onClick={nextTurn}>
            Próximo turno
          </button>
          <button type="button" disabled={!agents.length} onClick={addAgents}>
            Adicionar agentes da mesa
          </button>
          <button type="button" onClick={() => confirm('Encerrar o combate?') && save(EMPTY)}>
            Encerrar
          </button>
        </div>
      </div>
      {!state.list.length && <p className="muted">Adicione os agentes e as ameaças para rolar a iniciativa.</p>}
      <ol className="initiative">
        {state.list.map((item, index) => (
          <li key={item.id} aria-current={index === state.turn ? 'step' : undefined}>
            <input type="number" aria-label={`Iniciativa de ${item.name}`} value={item.initiative} onChange={(event) => patch(item.id, { initiative: Number(event.target.value) || 0 })} />
            <strong>{item.name}</strong>
            {item.isThreat && (
              <label className="threat-pv">
                PV
                <input type="number" value={item.pv} onChange={(event) => patch(item.id, { pv: Number(event.target.value) || 0 })} />
              </label>
            )}
            <button type="button" aria-label={`Tirar ${item.name} do combate`} onClick={() => save({ ...state, turn: 0, list: state.list.filter((other) => other.id !== item.id) })}>
              ×
            </button>
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="button" disabled={!state.list.length} onClick={() => save({ ...state, turn: 0, list: [...state.list].sort((a, b) => b.initiative - a.initiative) })}>
          Reordenar por iniciativa
        </button>
      </div>
      <form onSubmit={addThreat} className="sheet-grid threat-form">
        <label>Ameaça<input name="name" required maxLength={80} /></label>
        <label>Iniciativa (ex.: 2d20kh1+5)<input name="expression" maxLength={40} /></label>
        <label>Pontos de vida<input name="pv" type="number" min={0} /></label>
        <button type="submit">Adicionar ameaça</button>
      </form>
    </section>
  );
}
