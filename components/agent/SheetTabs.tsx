'use client';
import { useState } from 'react';
import {
  RITUAL_COST, capacity, categoryCount, criticalDamage, level, overloaded, rank, ritualCost, skillBonus, spacesUsed,
  type Ability, type Agent, type Attack, type Item, type Ritual,
} from '@/lib/agent';
import { attributeTest } from '@/lib/dice';
import Collection, { type Homebrew, type HomebrewKind } from './Collection';
import { NumberField, TextField } from './Fields';
import type { SheetProps } from './SheetCore';

const TABS = ['Combate', 'Habilidades', 'Rituais', 'Inventário', 'Descrição', 'Anotações'] as const;
const CATEGORIES = ['0', 'I', 'II', 'III', 'IV'];

export interface TabsProps extends SheetProps {
  readOnly?: boolean;
  homebrew: Homebrew[];
  onSaveHomebrew?: (kind: HomebrewKind, item: { id: string; name: string }) => void;
}

export default function SheetTabs({ agent, change, roll, homebrew, onSaveHomebrew, readOnly = false }: TabsProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Combate');
  const [notice, setNotice] = useState('');
  const [critical, setCritical] = useState<string[]>([]);
  const set = (values: Partial<Agent>) => change((previous) => ({ ...previous, ...values }));
  const shared = { homebrew, onSaveHomebrew };

  function spend(cost: number, name: string) {
    const label = name || 'Sem nome';
    if (agent.pe.current + agent.pe.temp < cost) return setNotice(`PE insuficiente para ${label}.`);
    const fromTemp = Math.min(agent.pe.temp, cost);
    set({ pe: { ...agent.pe, temp: agent.pe.temp - fromTemp, current: agent.pe.current - (cost - fromTemp) } });
    setNotice(`${label}: ${cost} PE gastos.${cost > level(agent.nex) ? ` Atenção: passa do limite de ${level(agent.nex)} PE por turno.` : ''}`);
  }

  function attackTest(attack: Attack) {
    const skill = agent.skills.find((item) => item.name === attack.skill);
    const attribute = skill ? agent.attributes[skill.attribute] : 0;
    const expression = attributeTest(attribute, skillBonus(agent, attack.skill) + attack.bonus);
    const outcome = roll(expression, `Ataque: ${attack.name}`);
    if (!outcome) return;
    const natural = outcome.groups[0].dice.find((die) => die.kept)?.value ?? 0;
    const isCritical = natural >= attack.threshold;
    setCritical((previous) => [...previous.filter((item) => item !== attack.id), ...(isCritical ? [attack.id] : [])]);
    setNotice(`${attack.name}: ${outcome.total} no teste${isCritical ? ', acerto crítico!' : ''}`);
  }

  return (
    <section className="panel" aria-label="Detalhes da ficha">
      <nav className="sheet-tabs" aria-label="Seções da ficha">
        {TABS.map((item) => (
          <button type="button" key={item} aria-pressed={tab === item} onClick={() => { setTab(item); setNotice(''); }}>
            {item}
          </button>
        ))}
      </nav>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <fieldset className="plain" disabled={readOnly}>
      {tab === 'Combate' && (
        <Collection<Attack>
          kind="attacks" items={agent.attacks} empty="Nenhum ataque cadastrado." addLabel="Adicionar ataque" {...shared}
          onChange={(attacks) => set({ attacks })}
          create={() => ({ skill: 'Luta', bonus: 0, damage: '1d6', threshold: 20, multiplier: 2, range: '', notes: '' })}
          summary={(attack) => `${attack.skill} · ${attack.damage} · crítico ${attack.threshold}/x${attack.multiplier}${attack.range ? ` · ${attack.range}` : ''}`}
          actions={(attack) => (
            <>
              <button type="button" className="primary" onClick={() => attackTest(attack)}>Atacar</button>
              <button type="button" onClick={() => roll(critical.includes(attack.id) ? criticalDamage(attack.damage, attack.multiplier) : attack.damage, `Dano${critical.includes(attack.id) ? ' crítico' : ''}: ${attack.name}`)}>
                {critical.includes(attack.id) ? 'Dano crítico' : 'Dano'}
              </button>
            </>
          )}
        >
          {(attack, patch) => (
            <>
              <TextField label="Nome" value={attack.name} onChange={(name) => patch({ name })} />
              <div className="sheet-grid">
                <label>
                  Perícia
                  <select value={attack.skill} onChange={(event) => patch({ skill: event.target.value })}>
                    {agent.skills.map((skill) => <option key={skill.name}>{skill.name}</option>)}
                  </select>
                </label>
                <NumberField label="Bônus no ataque" value={attack.bonus} onChange={(bonus) => patch({ bonus })} />
                <TextField label="Dano (ex.: 1d8+2)" value={attack.damage} onChange={(damage) => patch({ damage })} />
                <NumberField label="Margem de crítico" value={attack.threshold} min={2} max={20} onChange={(threshold) => patch({ threshold })} />
                <NumberField label="Multiplicador" value={attack.multiplier} min={1} max={10} onChange={(multiplier) => patch({ multiplier })} />
                <TextField label="Alcance" value={attack.range} onChange={(range) => patch({ range })} />
              </div>
              <TextField area label="Observações" value={attack.notes} onChange={(notes) => patch({ notes })} />
            </>
          )}
        </Collection>
      )}

      {tab === 'Habilidades' && (
        <Collection<Ability>
          kind="abilities" items={agent.abilities} empty="Nenhuma habilidade ou poder." addLabel="Adicionar habilidade" {...shared}
          onChange={(abilities) => set({ abilities })}
          create={() => ({ source: '', cost: 0, description: '' })}
          summary={(ability) => [ability.source, ability.cost ? `${ability.cost} PE` : ''].filter(Boolean).join(' · ')}
          actions={(ability) => ability.cost > 0 && <button type="button" onClick={() => spend(ability.cost, ability.name)}>Usar · {ability.cost} PE</button>}
        >
          {(ability, patch) => (
            <>
              <div className="sheet-grid">
                <TextField label="Nome" value={ability.name} onChange={(name) => patch({ name })} />
                <TextField label="Origem, classe ou trilha" value={ability.source} onChange={(source) => patch({ source })} />
                <NumberField label="Custo em PE" value={ability.cost} min={0} onChange={(cost) => patch({ cost })} />
              </div>
              <TextField area label="Descrição" value={ability.description} onChange={(description) => patch({ description })} />
            </>
          )}
        </Collection>
      )}

      {tab === 'Rituais' && (
        <>
          <p className="hint">
            DT dos rituais: {10 + level(agent.nex) + agent.attributes.PRE} · custo por círculo: {RITUAL_COST.join(', ')} PE
          </p>
          <Collection<Ritual>
            kind="rituals" items={agent.rituals} empty="Nenhum ritual conhecido." addLabel="Adicionar ritual" {...shared}
            onChange={(rituals) => set({ rituals })}
            create={() => ({ element: 'Sangue', circle: 1, execution: 'Padrão', range: '', target: '', duration: '', resistance: '', description: '', extraCost: 0 })}
            summary={(ritual) => `${ritual.element} ${ritual.circle}º círculo · ${ritualCost(ritual)} PE`}
            actions={(ritual) => <button type="button" className="primary" onClick={() => spend(ritualCost(ritual), ritual.name)}>Conjurar</button>}
          >
            {(ritual, patch) => (
              <>
                <div className="sheet-grid">
                  <TextField label="Nome" value={ritual.name} onChange={(name) => patch({ name })} />
                  <label>
                    Elemento
                    <select value={ritual.element} onChange={(event) => patch({ element: event.target.value })}>
                      {['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'].map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <NumberField label="Círculo" value={ritual.circle} min={1} max={4} onChange={(circle) => patch({ circle })} />
                  <NumberField label="PE extra (aprimoramento)" value={ritual.extraCost} min={0} onChange={(extraCost) => patch({ extraCost })} />
                  <TextField label="Execução" value={ritual.execution} onChange={(execution) => patch({ execution })} />
                  <TextField label="Alcance" value={ritual.range} onChange={(range) => patch({ range })} />
                  <TextField label="Alvo ou área" value={ritual.target} onChange={(target) => patch({ target })} />
                  <TextField label="Duração" value={ritual.duration} onChange={(duration) => patch({ duration })} />
                  <TextField label="Resistência" value={ritual.resistance} onChange={(resistance) => patch({ resistance })} />
                </div>
                <TextField area label="Descrição" value={ritual.description} onChange={(description) => patch({ description })} />
              </>
            )}
          </Collection>
        </>
      )}

      {tab === 'Inventário' && (
        <>
          <div className="sheet-grid">
            <NumberField label="Pontos de prestígio" value={agent.prestige} min={0} onChange={(prestige) => set({ prestige })} />
            <label>Patente<output className="stat">{rank(agent.prestige).name}</output></label>
            <label>Limite de crédito<output className="stat">{rank(agent.prestige).credit}</output></label>
            <NumberField label="Bônus de carga" value={agent.loadBonus} onChange={(loadBonus) => set({ loadBonus })} />
          </div>
          <p className={overloaded(agent) ? 'error' : 'muted'}>
            Carga: {spacesUsed(agent.inventory)} de {capacity(agent)} espaços{overloaded(agent) ? ' — sobrecarregado (−5 em Defesa e perícias marcadas com +)' : ''}
          </p>
          <ul className="limits">
            {rank(agent.prestige).limits.map((limit, index) => {
              const used = categoryCount(agent.inventory, index + 1);
              return (
                <li key={index} className={used > limit ? 'over' : ''}>
                  Categoria {CATEGORIES[index + 1]}: {used}/{limit}
                </li>
              );
            })}
          </ul>
          <Collection<Item>
            kind="inventory" items={agent.inventory} empty="Inventário vazio." addLabel="Adicionar item" {...shared}
            onChange={(inventory) => set({ inventory })}
            create={() => ({ category: 0, spaces: 1, quantity: 1, equipped: false, defense: 0, description: '' })}
            summary={(item) => `Categoria ${CATEGORIES[item.category]} · ${item.quantity} × ${item.spaces} espaço(s)${item.equipped ? ' · equipado' : ''}`}
          >
            {(item, patch) => (
              <>
                <TextField label="Nome" value={item.name} onChange={(name) => patch({ name })} />
                <div className="sheet-grid">
                  <label>
                    Categoria
                    <select value={item.category} onChange={(event) => patch({ category: Number(event.target.value) })}>
                      {CATEGORIES.map((label, index) => <option key={label} value={index}>{label}</option>)}
                    </select>
                  </label>
                  <NumberField label="Espaços" value={item.spaces} min={0} step={0.5} onChange={(spaces) => patch({ spaces })} />
                  <NumberField label="Quantidade" value={item.quantity} min={0} onChange={(quantity) => patch({ quantity })} />
                  <NumberField label="Bônus de Defesa" value={item.defense} onChange={(defense) => patch({ defense })} />
                  <label className="sheet-check">
                    <input type="checkbox" checked={item.equipped} onChange={(event) => patch({ equipped: event.target.checked })} />
                    Equipado
                  </label>
                </div>
                <TextField area label="Descrição" value={item.description} onChange={(description) => patch({ description })} />
              </>
            )}
          </Collection>
        </>
      )}

      {tab === 'Descrição' && (
        <>
          <TextField area label="Aparência" value={agent.appearance} onChange={(appearance) => set({ appearance })} />
          <TextField area label="Personalidade" value={agent.personality} onChange={(personality) => set({ personality })} />
          <TextField area label="Histórico" value={agent.history} onChange={(history) => set({ history })} />
          <TextField area label="Objetivo" value={agent.goal} onChange={(goal) => set({ goal })} />
        </>
      )}

      {tab === 'Anotações' && <TextField area label="Anotações da missão" value={agent.notes} onChange={(notes) => set({ notes })} />}
      </fieldset>
    </section>
  );
}
