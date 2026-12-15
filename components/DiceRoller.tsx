'use client';
import { useState, type FormEvent } from 'react';
import type { RollEntry } from '@/lib/useRolls';
import DieShape from './DieShape';
import RollResult from './RollResult';
import Stepper from './Stepper';
import { button, field, panel } from './ui';

const DICE = [4, 6, 8, 10, 12, 20, 100];
const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

interface DiceRollerProps {
  last: RollEntry | null;
  onRoll: (expression: string, label?: string) => string | null;
}

export default function DiceRoller({ last, onRoll }: DiceRollerProps) {
  const [count, setCount] = useState(1);
  const [modifier, setModifier] = useState(0);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(onRoll(input) ?? '');
  }

  return (
    <section id="dados" aria-label="Rolar dados" className={`${panel} scroll-mt-4`}>
      <h2 className="font-display text-2xl font-extrabold">Rolar dados</h2>
      <RollResult entry={last} />

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="mb-1 text-sm text-mist">Quantos dados</p>
          <Stepper label="quantidade de dados" value={count} min={1} max={20} onChange={setCount} />
        </div>
        <div>
          <p className="mb-1 text-sm text-mist">Somar ou subtrair</p>
          <Stepper label="modificador" value={modifier} min={-30} max={30} format={signed} onChange={setModifier} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {DICE.map((sides) => (
          <button
            key={sides}
            type="button"
            aria-label={`Rolar ${count}d${sides}`}
            className={`${button.ghost} flex-col py-2 ${sides === 20 ? 'col-span-2' : ''}`}
            onClick={() => {
              setError('');
              onRoll(`${count}d${sides}${modifier ? signed(modifier) : ''}`);
            }}
          >
            <DieShape sides={sides} label="" className="size-8 text-mist" />
            <span className="font-mono text-sm">d{sides}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4">
        <label htmlFor="expressao" className="mb-1 block text-sm text-mist">
          Ou escreva a rolagem
        </label>
        <div className="flex gap-2">
          <input
            id="expressao"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="2d6+1d8+3"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            aria-describedby="expressao-ajuda"
            className={`${field} font-mono`}
          />
          <button type="submit" className={button.primary}>
            Rolar
          </button>
        </div>
        <p id="expressao-ajuda" role="status" className={`mt-2 text-sm ${error ? 'text-danger' : 'text-mist'}`}>
          {error || '3d20kh1 fica com o maior; 2d20kl1 fica com o menor.'}
        </p>
      </form>
    </section>
  );
}
