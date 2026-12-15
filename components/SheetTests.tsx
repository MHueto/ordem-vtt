'use client';
import { useState } from 'react';
import { attributeTest } from '@/lib/dice';
import { attributes, type NpcSheet } from '@/lib/npc-sheet';
import { useRolls } from '@/lib/useRolls';
import RollResult from './RollResult';

/** Testes de atributo com os valores do rascunho da ficha; o bônus vem da perícia escolhida. */
export default function SheetTests({ sheet, name, storageKey }: { sheet: NpcSheet; name: string; storageKey: string }) {
  const [skillIndex, setSkillIndex] = useState(-1);
  const { last, roll } = useRolls(storageKey);
  const [error, setError] = useState('');
  const skill = sheet.skills[skillIndex];
  const bonus = skill ? skill.training + skill.bonus : 0;

  return (
    <div className="sheet-card">
      <h3>Testar atributo</h3>
      <label>
        Somar perícia
        <select value={skill ? skillIndex : -1} onChange={(event) => setSkillIndex(Number(event.target.value))}>
          <option value={-1}>Nenhuma</option>
          {sheet.skills.map((item, index) => (
            <option key={index} value={index}>
              {item.name} ({item.training + item.bonus >= 0 ? '+' : ''}
              {item.training + item.bonus})
            </option>
          ))}
        </select>
      </label>
      <div className="test-buttons">
        {attributes.map((attribute) => (
          <button
            key={attribute}
            type="button"
            onClick={() => setError(roll(attributeTest(sheet.attributes[attribute], bonus), `${name}: ${attribute}${skill ? ` (${skill.name})` : ''}`) ?? '')}
          >
            {attribute} <span className="muted">{sheet.attributes[attribute]}</span>
          </button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <RollResult entry={last} empty="Toque em um atributo para rolar. Atributo 0 rola 2d20 e fica com o menor." />
    </div>
  );
}
