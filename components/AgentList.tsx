'use client';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { emptyAgent, normalizeAgent, type Agent } from '@/lib/agent';
import type { AgentRow } from '@/lib/useAgent';
import { database, errorMessage } from '@/lib/workspace';
import { Shell, useOwner } from './GmSession';

interface Membership { campaign_id: string; campaign_name: string; agent_id: string }
interface Peer { campaign_id: string; agents: AgentRow }

export default function AgentList() {
  const owner = useOwner();
  const router = useRouter();
  const [agents, setAgents] = useState<AgentRow[] | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const db = database();
    const [list, campaigns, table] = await Promise.all([
      // O mestre enxerga fichas dos jogadores, por isso o filtro pelo dono.
      db.from('agents').select('*').eq('owner_id', owner).order('updated_at', { ascending: false }),
      db.rpc('my_campaigns'),
      // O banco só devolve as fichas que o mestre não privou.
      db.from('campaign_agents').select('campaign_id, agents(*)'),
    ]);
    const failure = list.error ?? campaigns.error ?? table.error;
    if (failure) setError(errorMessage(failure));
    else setError('');
    setAgents((list.data as AgentRow[] | null) ?? []);
    setMemberships((campaigns.data as Membership[] | null) ?? []);
    const rows = (table.data ?? []) as unknown as Peer[];
    setPeers(rows.filter((row) => row.agents && row.agents.owner_id !== owner));
  }, [owner]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function create(data: Agent, open: boolean) {
    setBusy(true);
    const result = await database().from('agents').insert({ data }).select().single();
    setBusy(false);
    if (result.error) return setError(errorMessage(result.error));
    if (open) router.push(`/agentes/${result.data.id}`);
    else await load();
  }

  async function remove(row: AgentRow) {
    if (!confirm(`Excluir "${row.data.name}" para sempre? Não dá para desfazer.`)) return;
    const result = await database().from('agents').delete().eq('id', row.id);
    if (result.error) setError(errorMessage(result.error));
    else await load();
  }

  async function leave(membership: Membership) {
    if (!confirm(`Sair da campanha "${membership.campaign_name}"?`)) return;
    const result = await database().from('campaign_agents').delete().eq('campaign_id', membership.campaign_id).eq('agent_id', membership.agent_id);
    if (result.error) setError(errorMessage(result.error));
    else await load();
  }

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setNotice('');
    const result = await database().rpc('join_campaign', { invite: String(values.get('code')), agent: String(values.get('agent')) });
    setBusy(false);
    if (result.error) return setError(errorMessage(result.error));
    form.reset();
    setNotice('Agente adicionado à campanha.');
    await load();
  }

  function exportAgent(row: AgentRow) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(row.data, null, 2)], { type: 'application/json' }));
    link.download = `${row.data.name || 'agente'}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function importAgent(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data?.version !== 1 || typeof data.name !== 'string') throw new Error();
      await create(normalizeAgent(data), false);
    } catch {
      setError('Esse arquivo não é uma ficha exportada daqui.');
    }
  }

  return (
    <Shell>
      <main id="main" className="dashboard">
        <div className="page-heading">
          <div>
            <p className="eyebrow">SUAS FICHAS</p>
            <h1>Meus agentes</h1>
          </div>
          <div className="actions">
            <label className="import">
              Importar ficha
              <input type="file" accept="application/json" className="sr-only" onChange={importAgent} />
            </label>
            <button type="button" className="primary" disabled={busy} onClick={() => create(emptyAgent(), true)}>
              Criar agente
            </button>
          </div>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="success" role="status">
            {notice}
          </p>
        )}

        {agents === null ? (
          <p role="status">Carregando agentes…</p>
        ) : agents.length === 0 ? (
          <section className="empty">
            <h2>Nenhum agente ainda</h2>
            <p>Crie sua ficha e depois entre na campanha com o código que o mestre enviar.</p>
          </section>
        ) : (
          <>
            <div className="campaign-grid">
              {agents.map((row) => {
                const agent = normalizeAgent(row.data);
                return (
                  <article key={row.id} className="panel agent-card">
                    <div className="agent-card-head">
                      <span className="portrait small-portrait">
                        {/* eslint-disable-next-line @next/next/no-img-element -- imagem embutida na ficha */}
                        {agent.photo ? <img src={agent.photo} alt="" /> : agent.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <h2>{agent.name || 'Sem nome'}</h2>
                        <p className="muted">
                          {agent.className} · NEX {agent.nex}%
                        </p>
                      </div>
                    </div>
                    {memberships
                      .filter((item) => item.agent_id === row.id)
                      .map((item) => (
                        <p key={item.campaign_id} className="member-line">
                          <span>Em {item.campaign_name}</span>
                          <button type="button" className="text-button" onClick={() => leave(item)}>
                            Sair
                          </button>
                        </p>
                      ))}
                    <div className="actions">
                      <Link className="open-sheet" href={`/agentes/${row.id}`}>
                        Acessar ficha
                      </Link>
                      <button type="button" disabled={busy} onClick={() => create({ ...agent, name: `${agent.name} (cópia)` }, false)}>
                        Duplicar
                      </button>
                      <button type="button" onClick={() => exportAgent(row)}>
                        Exportar
                      </button>
                      <button type="button" onClick={() => remove(row)}>
                        Excluir
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {[...new Map(memberships.map((item) => [item.campaign_id, item.campaign_name]))].map(([campaignId, campaignName]) => {
              const others = peers.filter((peer) => peer.campaign_id === campaignId);
              return (
                <section key={campaignId} className="panel rolls-panel">
                  <h2>Mesa: {campaignName}</h2>
                  {!others.length && <p className="muted">Nenhuma ficha de colega disponível.</p>}
                  <ul className="peers">
                    {others.map((peer) => {
                      const agent = normalizeAgent(peer.agents.data);
                      return (
                        <li key={peer.agents.id}>
                          <span>
                            <strong>{agent.name || 'Sem nome'}</strong>
                            <small className="muted">
                              {agent.player || 'Jogador'} · {agent.className} · NEX {agent.nex}%
                            </small>
                          </span>
                          <Link className="open-sheet" href={`/agentes/${peer.agents.id}`}>
                            Consultar ficha
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}

            <section className="panel create-panel join-panel">
              <h2>Entrar em uma campanha</h2>
              <form onSubmit={join} className="form-grid">
                <label>
                  Código de convite
                  <input name="code" required maxLength={20} autoComplete="off" autoCapitalize="characters" />
                </label>
                <label>
                  Com qual agente
                  <select name="agent" required>
                    {agents.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.data.name || 'Sem nome'}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="primary" disabled={busy}>
                  Entrar
                </button>
              </form>
            </section>
          </>
        )}
      </main>
    </Shell>
  );
}
