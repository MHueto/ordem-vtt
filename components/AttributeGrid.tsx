'use client';
import { useState } from 'react';
import { attributeTest } from '@/lib/dice';
import type { AttributeKey, Character } from '@/lib/useCharacter';
import Stepper from './Stepper';
import { panel } from './ui';

const ATTRIBUTES: { key: AttributeKey; label: string; accent: string }[] = [
  { key: 'AGI', label: 'Agilidade', accent: 'border-l-emerald-400' },
  { key: 'FOR', label: 'Força', accent: 'border-l-rose-400' },
  { key: 'INT', label: 'Intelecto', accent: 'border-l-sky-400' },
  { key: 'PRE', label: 'Presença', accent: 'border-l-amber-300' },
  { key: 'VIG', label: 'Vigor', accent: 'border-l-orange-400' },
];

const TRAINING = [
  { label: 'Destreinado', bonus: 0 },
  { label: 'Treinado', bonus: 5 },
  { label: 'Veterano', bonus: 10 },
  { label: 'Expert', bonus: 15 },
];

interface AttributeGridProps {
  values: Character['attributes'];
  onUpdate: (key: AttributeKey, value: number) => void;
  onRoll: (expression: string, label: string) => void;
}

export default function AttributeGrid({ values, onUpdate, onRoll }: AttributeGridProps) {
  const [bonus, setBonus] = useState(0);

  return (
    <section aria-label="Testes de atributo" className={panel}>
      <h2 className="font-display text-2xl font-extrabold">Testes de atributo</h2>
      <p className="mt-1 text-sm text-mist">Escolha o treinamento e toque no atributo para rolar. Atributo 0 rola 2d20 e fica com o menor.</p>

      <fieldset className="mt-4">
        <legend className="sr-only">Grau de treinamento</legend>
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-ink p-1 sm:grid-cols-4">
          {TRAINING.map((level) => (
            <label
              key={level.bonus}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-md text-sm text-mist transition-all duration-200 ease-in-out hover:text-bone has-checked:bg-bone has-checked:font-semibold has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-bone"
            >
              <input type="radio" name="treinamento" className="sr-only" checked={bonus === level.bonus} onChange={() => setBonus(level.bonus)} />
              {level.label}
              {level.bonus > 0 && <span className="font-mono">+{level.bonus}</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <ul className="mt-4 space-y-2">
        {ATTRIBUTES.map(({ key, label, accent }) => {
          const value = values[key] ?? 0;
          const expression = attributeTest(value, bonus);
          return (
            <li key={key} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRoll(expression, `Teste de ${label}`)}
                className={`flex min-h-20 min-w-0 flex-1 items-center gap-2 rounded-lg sm:gap-4 border border-l-4 border-line bg-raised px-2 text-left sm:px-4 transition-all duration-200 ease-in-out hover:border-y-mist hover:border-r-mist active:scale-[0.98] ${accent}`}
              >
                <span className="w-8 font-display text-5xl font-black tabular-nums">{value}</span>
                <span className="min-w-0 flex-1 truncate font-semibold sm:text-lg">{label}</span>
                <span className="hidden font-mono text-sm text-mist sm:block">{expression}</span>
              </button>
              <div className="w-32 shrink-0 sm:w-36">
                <Stepper label={label} value={value} min={0} max={10} onChange={(next) => onUpdate(key, next)} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
