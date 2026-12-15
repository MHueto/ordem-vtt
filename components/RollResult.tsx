import type { RollEntry } from '@/lib/useRolls';
import DieShape from './DieShape';

export default function RollResult({ entry }: { entry: RollEntry | null }) {
  const outcome = entry?.outcome;
  const critical = outcome?.groups.some((group) => group.sides === 20 && group.dice.some((die) => die.kept && die.value === 20));

  return (
    <div aria-live="polite" className="flex min-h-56 flex-col justify-center">
      {!entry || !outcome ? (
        <p className="text-center text-mist">Toque em um dado ou faça um teste. O resultado aparece aqui.</p>
      ) : (
        <div key={entry.id} className="roll-in">
          <p className="text-sm text-mist">
            {entry.label} <span className="font-mono">({entry.expression})</span>
          </p>
          <p className={`font-display text-9xl font-black leading-none tabular-nums ${critical ? 'text-gold' : 'text-bone'}`}>{entry.total}</p>
          {critical && <p className="font-semibold text-gold">20 natural: acerto crítico</p>}
          <ul className="mt-4 flex flex-wrap items-center gap-2">
            {outcome.groups.flatMap((group, groupIndex) =>
              group.dice.map((die, index) => (
                <li key={`${groupIndex}-${index}`} className={die.kept ? 'text-bone' : 'text-mist opacity-40'}>
                  <DieShape sides={group.sides} label={die.value} />
                  <span className="sr-only">
                    d{group.sides}: {die.value}
                    {die.kept ? '' : ' (descartado)'}
                  </span>
                </li>
              )),
            )}
            {outcome.modifier !== 0 && (
              <li className="font-mono text-xl text-mist">
                {outcome.modifier > 0 ? '+' : '−'}
                {Math.abs(outcome.modifier)}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
