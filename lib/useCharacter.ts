'use client';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { useStoredState } from './useStoredState';

export type AttributeKey = 'AGI' | 'FOR' | 'INT' | 'PRE' | 'VIG';

export interface Character {
  id?: string;
  name: string;
  nex: number;
  photo_url?: string | null;
  attributes: Record<AttributeKey, number>;
}

const BLANK: Character = {
  name: '',
  nex: 5,
  attributes: { AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 },
};

/** Ficha da campanha no Supabase; sem ela, uma ficha salva no navegador. */
export function useCharacter(campaignId: string | undefined) {
  const [local, setLocal] = useStoredState<Character>(`ordem:char:${campaignId ?? 'local'}`, BLANK);
  const [remote, setRemote] = useState<Character | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase && campaignId));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase || !campaignId) return;
    let active = true;
    supabase
      .from('characters')
      .select('*')
      .eq('campaign_id', campaignId)
      .limit(1)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) setError('Não foi possível carregar a ficha da campanha.');
        setRemote(data as Character | null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [campaignId]);

  async function update(changes: Partial<Character>) {
    if (!remote || !supabase) {
      setLocal((prev) => ({ ...prev, ...changes }));
      return;
    }
    setRemote({ ...remote, ...changes });
    setError('');
    const { data, error: saveError } = await supabase.from('characters').update(changes).eq('id', remote.id).select();
    if (saveError || !data?.length) setError('A mudança não foi salva. Confira se esta ficha é sua.');
  }

  return { character: remote ?? local, isShared: Boolean(remote), loading, error, update };
}
