'use client';
import { useParams } from 'next/navigation';
import { calculatePatente } from '@/lib/dice';
import { supabase } from '@/lib/supabase';
import { useCharacter } from '@/lib/useCharacter';
import { useRolls } from '@/lib/useRolls';
import AttributeGrid from './AttributeGrid';
import DiceRoller from './DiceRoller';
import ResultBar from './ResultBar';
import RollHistory from './RollHistory';
import Stepper from './Stepper';
import { field, panel } from './ui';

export default function CampaignView() {
  const { id } = useParams<{ id: string }>();
  const campaignId = id === 'local' ? undefined : id;
  const { character, isShared, loading, error, update } = useCharacter(campaignId);
  const rolls = useRolls(campaignId);
  const problem = error || rolls.error;

  if (loading) return <p className="py-16 text-center text-mist">Carregando ficha…</p>;

  let notice = '';
  if (!campaignId) notice = 'Ficha avulsa, salva neste navegador.';
  else if (!supabase) notice = 'O servidor não está configurado: ficha e rolagens ficam só neste navegador.';
  else if (!isShared) notice = 'Nenhum personagem encontrado nesta campanha. Esta ficha fica só neste navegador.';

  return (
    <main className="pt-4 lg:pt-8">
      <div className={`${panel} flex flex-col gap-4 sm:flex-row sm:items-end`}>
        {character.photo_url && (
          // eslint-disable-next-line @next/next/no-img-element -- endereço externo definido pelo jogador
          <img src={character.photo_url} alt="" className="size-20 rounded-lg object-cover" />
        )}
        <div className="min-w-0 flex-1">
          {isShared ? (
            <h1 className="truncate font-display text-5xl font-black">{character.name}</h1>
          ) : (
            <>
              <label htmlFor="nome" className="mb-1 block text-sm text-mist">
                Nome do personagem
              </label>
              <input id="nome" value={character.name} onChange={(event) => update({ name: event.target.value })} placeholder="Nome do agente" autoComplete="off" className={`${field} font-display text-3xl font-black`} />
            </>
          )}
        </div>
        <div className="sm:w-48">
          <p className="mb-1 text-sm text-mist">
            NEX, patente <span className="text-bone">{calculatePatente(character.nex)}</span>
          </p>
          <Stepper label="NEX" value={character.nex} min={0} max={99} step={5} format={(value) => `${value}%`} onChange={(nex) => update({ nex })} />
        </div>
      </div>

      {notice && <p className="mt-2 text-sm text-mist">{notice}</p>}
      {problem && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {problem}
        </p>
      )}

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AttributeGrid values={character.attributes} onUpdate={(key, value) => update({ attributes: { ...character.attributes, [key]: value } })} onRoll={rolls.roll} />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <DiceRoller last={rolls.last} onRoll={rolls.roll} />
          <RollHistory entries={rolls.entries} shared={rolls.shared} onRoll={rolls.roll} onClear={rolls.clear} />
        </div>
      </div>

      {rolls.last && <ResultBar entry={rolls.last} />}
    </main>
  );
}
