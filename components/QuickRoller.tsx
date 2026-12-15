'use client';
import { useRolls } from '@/lib/useRolls';
import DiceRoller from './DiceRoller';
import RollHistory from './RollHistory';

export default function QuickRoller() {
  const { entries, last, roll, clear, shared } = useRolls();

  return (
    <div className="space-y-4">
      <DiceRoller last={last} onRoll={roll} />
      <RollHistory entries={entries} shared={shared} onRoll={roll} onClear={clear} />
    </div>
  );
}
