'use client';
import { useRolls } from '@/lib/useRolls';
import DiceRoller from './DiceRoller';
import RollHistory from './RollHistory';

export default function DicePanel({ storageKey }: { storageKey: string }) {
  const { entries, last, roll, clear } = useRolls(storageKey);
  return (
    <div className="dice-layout">
      <DiceRoller last={last} onRoll={roll} />
      <RollHistory entries={entries} onRoll={roll} onClear={clear} />
    </div>
  );
}
