'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { keepResources, normalizeAgent, type Agent } from './agent';
import { database, errorMessage } from './workspace';

export interface AgentRow { id: string; owner_id: string; data: Agent; updated_at: string }
export type SaveState = 'salvo' | 'salvando' | 'erro';

/** Carrega a ficha, salva sozinho e recebe mudanças feitas em outra tela (mestre ou jogador). */
export function useAgent(id: string) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [ownerId, setOwnerId] = useState('');
  const [state, setState] = useState<SaveState>('salvo');
  const [error, setError] = useState('');
  const version = useRef('');
  const pending = useRef<Agent | null>(null);
  const saving = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const apply = useCallback((row: AgentRow) => {
    version.current = row.updated_at;
    setOwnerId(row.owner_id);
    setAgent(normalizeAgent(row.data));
  }, []);

  const load = useCallback(async () => {
    const { data, error: loadError } = await database().from('agents').select('*').eq('id', id).maybeSingle();
    if (loadError) setError(errorMessage(loadError));
    else if (!data) setError('Ficha não encontrada ou sem acesso para esta conta.');
    else apply(data as AgentRow);
  }, [id, apply]);

  const flush = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    while (pending.current) {
      const data = pending.current;
      pending.current = null;
      const result = await database().from('agents').update({ data }).eq('id', id).eq('updated_at', version.current).select().maybeSingle();
      if (result.error) {
        pending.current ??= data;
        setState('erro');
        setError(errorMessage(result.error));
        break;
      }
      if (!result.data) {
        pending.current = null;
        setError('A ficha foi alterada em outra tela. Carreguei a versão mais nova; refaça sua última mudança.');
        await load();
        setState('salvo');
        break;
      }
      version.current = (result.data as AgentRow).updated_at;
      setState('salvo');
      setError('');
    }
    saving.current = false;
  }, [id, load]);

  useEffect(() => {
    void Promise.resolve().then(load);
    const db = database();
    const channel = db
      .channel(`agent_${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'agents', filter: `id=eq.${id}` }, (payload) => {
        const row = payload.new as AgentRow;
        if (!saving.current && !pending.current && row.updated_at > version.current) apply(row);
      })
      .subscribe();
    return () => {
      clearTimeout(timer.current);
      void flush();
      db.removeChannel(channel);
    };
  }, [id, load, apply, flush]);

  useEffect(() => {
    if (state === 'salvo') return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);

  const change = useCallback(
    (update: (previous: Agent) => Agent) => {
      setAgent((previous) => {
        if (!previous) return previous;
        const next = keepResources(previous, update(previous));
        pending.current = next;
        return next;
      });
      setState('salvando');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 600);
    },
    [flush],
  );

  return { agent, ownerId, change, state, error, retry: flush };
}
