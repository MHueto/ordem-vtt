import type { RollEntry } from '@/lib/useRolls';
import DieShape from './DieShape';

export default function RollResult({ entry, empty }: { entry: RollEntry | null; empty: string }) {
  const outcome = entry?.outcome;
  const critical = outcome?.groups.some((group) => group.sides === 20 && group.dice.some((die) => die.kept && die.value === 20));

  return (
    <div className="roll-result" aria-live="polite">
      {!entry || !outcome ? (
        <p className="muted">{empty}</p>
      ) : (
        <div key={entry.id} className="roll-in">
          <p className="muted">
            {entry.label} ({entry.expression})
          </p>
          <p className={`roll-total ${critical ? 'critical' : ''}`}>{entry.total}</p>
          {critical && <p className="critical">20 natural: acerto crítico</p>}
          <ul className="roll-dice">
            {outcome.groups.flatMap((group, groupIndex) =>
              group.dice.map((die, index) => (
                <li key={`${groupIndex}-${index}`} className={die.kept ? '' : 'discarded'}>
                  <DieShape sides={group.sides} label={die.value} />
                  <span className="sr-only">
                    d{group.sides}: {die.value}
                    {die.kept ? '' : ' (descartado)'}
                  </span>
                </li>
              )),
            )}
            {outcome.modifier !== 0 && <li className="muted">{outcome.modifier > 0 ? `+${outcome.modifier}` : outcome.modifier}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
