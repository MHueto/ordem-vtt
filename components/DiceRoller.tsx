'use client';
import { useState, type FormEvent } from 'react';
import type { RollEntry } from '@/lib/useRolls';
import DieShape from './DieShape';
import RollResult from './RollResult';

const DICE = [4, 6, 8, 10, 12, 20, 100];

interface DiceRollerProps {
  last: RollEntry | null;
  onRoll: (expression: string, label?: string) => string | null;
}

export default function DiceRoller({ last, onRoll }: DiceRollerProps) {
  const [count, setCount] = useState('1');
  const [modifier, setModifier] = useState('0');
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  function quickRoll(sides: number) {
    const amount = Math.trunc(Number(count)) || 1;
    const extra = Math.trunc(Number(modifier)) || 0;
    setError(onRoll(`${amount}d${sides}${extra > 0 ? `+${extra}` : extra < 0 ? extra : ''}`) ?? '');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(onRoll(input) ?? '');
  }

  return (
    <section className="panel" aria-label="Rolar dados">
      <h2>Rolar dados</h2>
      <RollResult entry={last} empty="Toque em um dado. O resultado aparece aqui." />
      <div className="form-grid">
        <label>
          Quantos dados
          <input type="number" inputMode="numeric" min={1} max={100} value={count} onChange={(event) => setCount(event.target.value)} />
        </label>
        <label>
          Somar ou subtrair
          <input type="number" min={-99} max={99} value={modifier} onChange={(event) => setModifier(event.target.value)} />
        </label>
      </div>
      <div className="dice-buttons">
        {DICE.map((sides) => (
          <button key={sides} type="button" onClick={() => quickRoll(sides)}>
            <DieShape sides={sides} label="" className="die-icon" />d{sides}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="dice-form">
        <label>
          Ou escreva a rolagem
          <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="2d6+1d8+3" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={Boolean(error)} />
        </label>
        <button type="submit" className="primary">
          Rolar
        </button>
      </form>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : (
        <p className="hint">3d20kh1 fica com o maior; 2d20kl1 fica com o menor.</p>
      )}
    </section>
  );
}
