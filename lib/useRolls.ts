'use client';
import { useCallback, useEffect, useState } from 'react';
import { rollDice, type RollOutcome } from './dice';
import { supabase } from './supabase';
import { useStoredState } from './useStoredState';

export interface RollEntry {
  id: string;
  label: string;
  expression: string;
  total: number;
  outcome?: RollOutcome;
}

interface DiceLogRow {
  id: string | number;
  roll_expression: string;
  result: number;
}

const LIMIT = 20;
const EMPTY: RollEntry[] = [];

const fromRow = (row: DiceLogRow): RollEntry => ({
  id: String(row.id),
  label: 'Rolagem da mesa',
  expression: row.roll_expression,
  total: row.result,
});

/** Histórico de rolagens. Com `campaignId` e Supabase, a mesa toda vê em tempo real. */
export function useRolls(campaignId?: string) {
  const shared = Boolean(supabase && campaignId);
  const [local, setLocal] = useStoredState<RollEntry[]>(`ordem:rolls:${campaignId ?? 'avulso'}`, EMPTY);
  const [remote, setRemote] = useState<RollEntry[]>([]);
  const [last, setLast] = useState<RollEntry | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase || !campaignId) return;
    const client = supabase;
    let active = true;

    client
      .from('dice_logs')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .limit(LIMIT)
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) setError('Não foi possível carregar o histórico da mesa.');
        else setRemote((data as DiceLogRow[]).map(fromRow));
      });

    const channel = client
      .channel(`campaign_${campaignId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'dice_logs', filter: `campaign_id=eq.${campaignId}` },
        (payload) => {
          const entry = fromRow(payload.new as DiceLogRow);
          setRemote((prev) => (prev.some((item) => item.id === entry.id) ? prev : [entry, ...prev].slice(0, LIMIT)));
        },
      )
      .subscribe();

    return () => {
      active = false;
      client.removeChannel(channel);
    };
  }, [campaignId]);

  /** Rola e registra. Devolve a mensagem de erro quando a expressão é inválida. */
  const roll = useCallback(
    (expression: string, label = 'Rolagem livre'): string | null => {
      let outcome: RollOutcome;
      try {
        outcome = rollDice(expression);
      } catch (cause) {
        return cause instanceof Error ? cause.message : 'Rolagem inválida.';
      }

      const entry: RollEntry = {
        id: `local-${Date.now()}-${Math.random()}`,
        label,
        expression: outcome.expression,
        total: outcome.total,
        outcome,
      };
      setLast(entry);
      setError('');

      if (!supabase || !campaignId) {
        setLocal((prev) => [entry, ...prev].slice(0, LIMIT));
        return null;
      }

      const client = supabase;
      setRemote((prev) => [entry, ...prev].slice(0, LIMIT));
      void (async () => {
        const { data: auth } = await client.auth.getUser();
        const { data, error: saveError } = await client
          .from('dice_logs')
          .insert({ campaign_id: campaignId, user_id: auth.user?.id, roll_expression: outcome.expression, result: outcome.total })
          .select()
          .single();

        if (saveError) {
          setError('A rolagem não chegou à mesa. Confira se você entrou na sua conta.');
          return;
        }
        const id = String((data as DiceLogRow).id);
        setRemote((prev) => prev.filter((item) => item.id !== id).map((item) => (item.id === entry.id ? { ...item, id } : item)));
      })();
      return null;
    },
    [campaignId, setLocal],
  );

  const clear = useCallback(() => {
    setLocal(() => []);
    setLast(null);
  }, [setLocal]);

  return { entries: shared ? remote : local, last, roll, clear, shared, error };
}
