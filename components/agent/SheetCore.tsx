'use client';
import { useState, type ChangeEvent } from 'react';
import {
  ATTRIBUTES, ATTRIBUTE_NAMES, CLASSES, TRAINING, block, defense, dodge, level, maximums, skillBonus,
  type Agent, type AgentClass, type Attribute, type ResourceKey,
} from '@/lib/agent';
import { attributeTest, type RollOutcome } from '@/lib/dice';
import { NumberField, TextField } from './Fields';

export interface SheetProps {
  agent: Agent;
  change: (update: (previous: Agent) => Agent) => void;
  roll: (expression: string, label: string) => RollOutcome | null;
}

const RESOURCES: { key: ResourceKey; label: string }[] = [
  { key: 'pv', label: 'Vida' },
  { key: 'san', label: 'Sanidade' },
  { key: 'pe', label: 'Esforço' },
];

const NEX_STEPS = [...Array.from({ length: 19 }, (_, index) => (index + 1) * 5), 99];

/** Reduz a foto para caber dentro da própria ficha, sem precisar de armazenamento de arquivos. */
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  canvas.getContext('2d')?.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 192, 192);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export function Identity({ agent, change }: SheetProps) {
  const [error, setError] = useState('');
  const set = (values: Partial<Agent>) => change((previous) => ({ ...previous, ...values }));

  async function photo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      set({ photo: await shrink(file) });
      setError('');
    } catch {
      setError('Não consegui ler essa imagem. Use um arquivo JPG ou PNG.');
    }
  }

  return (
    <section className="panel identity" aria-label="Identidade">
      <label className="portrait">
        {/* eslint-disable-next-line @next/next/no-img-element -- imagem embutida na ficha */}
        {agent.photo ? <img src={agent.photo} alt={`Retrato de ${agent.name}`} /> : <span>Adicionar foto</span>}
        <input type="file" accept="image/*" className="sr-only" onChange={photo} />
      </label>
      <div className="sheet-grid">
        <TextField label="Personagem" value={agent.name} onChange={(name) => set({ name })} />
        <TextField label="Jogador" value={agent.player} onChange={(player) => set({ player })} />
        <TextField label="Origem" value={agent.origin} onChange={(origin) => set({ origin })} />
        <label>
          Classe
          <select value={agent.className} onChange={(event) => set({ className: event.target.value as AgentClass })}>
            {CLASSES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <TextField label="Trilha" value={agent.trail} onChange={(trail) => set({ trail })} />
        <label>
          Afinidade
          <select value={agent.affinity} onChange={(event) => set({ affinity: event.target.value })}>
            {['', 'Sangue', 'Morte', 'Conhecimento', 'Energia'].map((item) => (
              <option key={item} value={item}>
                {item || 'Nenhuma'}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export function Vitals({ agent, change, roll }: SheetProps) {
  const max = maximums(agent);
  const set = (values: Partial<Agent>) => change((previous) => ({ ...previous, ...values }));
  const adjust = (key: ResourceKey, delta: number) =>
    change((previous) => {
      const resource = previous[key];
      const limit = maximums(previous)[key];
      // Dano consome primeiro os pontos temporários.
      const fromTemp = delta < 0 ? Math.min(resource.temp, -delta) : 0;
      const current = Math.max(0, Math.min(limit, resource.current + delta + fromTemp));
      return { ...previous, [key]: { ...resource, temp: resource.temp - fromTemp, current } };
    });

  return (
    <section className="panel" aria-label="Atributos e recursos">
      <div className="attributes">
        {ATTRIBUTES.map((key) => (
          <div key={key} className={`attribute attribute-${key}`}>
            <button type="button" aria-label={`Testar ${ATTRIBUTE_NAMES[key]}`} onClick={() => roll(attributeTest(agent.attributes[key], 0), `Teste de ${ATTRIBUTE_NAMES[key]}`)}>
              {key}
            </button>
            <input
              type="number"
              min={0}
              max={20}
              aria-label={ATTRIBUTE_NAMES[key]}
              value={agent.attributes[key]}
              onChange={(event) => set({ attributes: { ...agent.attributes, [key]: Math.max(0, Math.min(20, Math.trunc(Number(event.target.value)) || 0)) } })}
            />
            <span>{ATTRIBUTE_NAMES[key]}</span>
          </div>
        ))}
      </div>

      <div className="sheet-grid">
        <label>
          NEX
          <select value={agent.nex} onChange={(event) => set({ nex: Number(event.target.value) })}>
            {NEX_STEPS.map((nex) => (
              <option key={nex} value={nex}>
                {nex}%
              </option>
            ))}
          </select>
        </label>
        <label>
          PE por turno
          <output className="stat">{level(agent.nex)}</output>
        </label>
        <NumberField label="Deslocamento (m)" value={agent.movement} min={0} step={1.5} onChange={(movement) => set({ movement })} />
      </div>

      {RESOURCES.map(({ key, label }) => (
        <div key={key} className={`bar bar-${key}`}>
          <span className="bar-label">{label}</span>
          <div className="bar-row">
            <button type="button" aria-label={`${label}: menos 5`} onClick={() => adjust(key, -5)}>
              «
            </button>
            <button type="button" aria-label={`${label}: menos 1`} onClick={() => adjust(key, -1)}>
              ‹
            </button>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${max[key] ? Math.min(100, (agent[key].current / max[key]) * 100) : 0}%` }} />
              <strong>
                {agent[key].current} / {max[key]}
                {agent[key].temp > 0 && ` (+${agent[key].temp})`}
              </strong>
            </div>
            <button type="button" aria-label={`${label}: mais 1`} onClick={() => adjust(key, 1)}>
              ›
            </button>
            <button type="button" aria-label={`${label}: mais 5`} onClick={() => adjust(key, 5)}>
              »
            </button>
          </div>
          <details>
            <summary>Temporários e ajuste do máximo</summary>
            <div className="form-grid">
              <NumberField label={`${label} temporária`} value={agent[key].temp} min={0} onChange={(temp) => set({ [key]: { ...agent[key], temp } })} />
              <NumberField label="Ajuste no máximo" value={agent[key].bonus} onChange={(bonus) => set({ [key]: { ...agent[key], bonus } })} />
            </div>
          </details>
        </div>
      ))}

      <div className="defense">
        <div>
          <span>Defesa</span>
          <strong>{defense(agent)}</strong>
        </div>
        <div>
          <span>Esquiva</span>
          <strong>{dodge(agent)}</strong>
        </div>
        <div>
          <span>Bloqueio (RD)</span>
          <strong>{block(agent)}</strong>
        </div>
      </div>
      <div className="form-grid">
        <NumberField label="Defesa: equipamento extra" value={agent.defenseEquip} onChange={(defenseEquip) => set({ defenseEquip })} />
        <NumberField label="Defesa: outros" value={agent.defenseOther} onChange={(defenseOther) => set({ defenseOther })} />
      </div>
      <TextField label="Resistências" value={agent.resistances} onChange={(resistances) => set({ resistances })} />
      <TextField label="Proficiências" value={agent.proficiencies} onChange={(proficiencies) => set({ proficiencies })} />
      <TextField label="Condições ativas" value={agent.conditions} onChange={(conditions) => set({ conditions })} />
    </section>
  );
}

export function Skills({ agent, change, roll }: SheetProps) {
  const patch = (index: number, values: Partial<Agent['skills'][number]>) =>
    change((previous) => ({ ...previous, skills: previous.skills.map((skill, i) => (i === index ? { ...skill, ...values } : skill)) }));

  return (
    <section className="panel" aria-label="Perícias">
      <h2>Perícias</h2>
      <p className="hint">* só treinado · + sofre penalidade de carga</p>
      <div className="skills">
        {agent.skills.map((skill, index) => {
          const bonus = skillBonus(agent, skill.name);
          return (
            <div key={skill.name} className={`skill ${skill.training ? 'trained' : ''}`}>
              <button type="button" onClick={() => roll(attributeTest(agent.attributes[skill.attribute], bonus), skill.name)}>
                {skill.name}
                {skill.trainedOnly && '*'}
                {skill.load && '+'}
              </button>
              <select aria-label={`Atributo de ${skill.name}`} value={skill.attribute} onChange={(event) => patch(index, { attribute: event.target.value as Attribute })}>
                {ATTRIBUTES.map((key) => (
                  <option key={key}>{key}</option>
                ))}
              </select>
              <select aria-label={`Treinamento em ${skill.name}`} value={skill.training} onChange={(event) => patch(index, { training: Number(event.target.value) })}>
                {TRAINING.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <input type="number" aria-label={`Outros bônus em ${skill.name}`} value={skill.other} onChange={(event) => patch(index, { other: Math.trunc(Number(event.target.value)) || 0 })} />
              <output>{bonus >= 0 ? `+${bonus}` : bonus}</output>
            </div>
          );
        })}
      </div>
    </section>
  );
}
