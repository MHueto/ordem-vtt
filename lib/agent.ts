export const ATTRIBUTES = ['AGI', 'FOR', 'INT', 'PRE', 'VIG'] as const;
export type Attribute = (typeof ATTRIBUTES)[number];
export const ATTRIBUTE_NAMES: Record<Attribute, string> = { AGI: 'Agilidade', FOR: 'Força', INT: 'Intelecto', PRE: 'Presença', VIG: 'Vigor' };

export const CLASSES = ['Mundano', 'Combatente', 'Especialista', 'Ocultista'] as const;
export type AgentClass = (typeof CLASSES)[number];

/** [nome, atributo, somente treinado, sofre penalidade de carga] */
const SKILLS: [string, Attribute, boolean?, boolean?][] = [
  ['Acrobacia', 'AGI', false, true], ['Adestramento', 'PRE', true], ['Artes', 'PRE', true], ['Atletismo', 'FOR'], ['Atualidades', 'INT'],
  ['Ciências', 'INT', true], ['Crime', 'AGI', true, true], ['Diplomacia', 'PRE'], ['Enganação', 'PRE'], ['Fortitude', 'VIG'],
  ['Furtividade', 'AGI', false, true], ['Iniciativa', 'AGI'], ['Intimidação', 'PRE'], ['Intuição', 'PRE'], ['Investigação', 'INT'],
  ['Luta', 'FOR'], ['Medicina', 'INT'], ['Ocultismo', 'INT', true], ['Percepção', 'PRE'], ['Pilotagem', 'AGI', true],
  ['Pontaria', 'AGI'], ['Profissão', 'INT', true], ['Reflexos', 'AGI'], ['Religião', 'PRE', true], ['Sobrevivência', 'INT'],
  ['Tática', 'INT', true], ['Tecnologia', 'INT', true], ['Vontade', 'PRE'],
];

export const TRAINING = [
  { value: 0, label: 'Destreinado' },
  { value: 5, label: 'Treinado' },
  { value: 10, label: 'Veterano' },
  { value: 15, label: 'Expert' },
];

export interface Skill { name: string; attribute: Attribute; training: number; other: number; trainedOnly: boolean; load: boolean }
export interface Attack { id: string; name: string; skill: string; bonus: number; damage: string; threshold: number; multiplier: number; range: string; notes: string }
export interface Ability { id: string; name: string; source: string; cost: number; description: string }
export interface Ritual { id: string; name: string; element: string; circle: number; execution: string; range: string; target: string; duration: string; resistance: string; description: string; extraCost: number }
export interface Item { id: string; name: string; category: number; spaces: number; quantity: number; equipped: boolean; defense: number; description: string }
export type ResourceKey = 'pv' | 'san' | 'pe';
export interface Resource { current: number; temp: number; bonus: number }

export interface Agent {
  version: 1;
  name: string; player: string; origin: string; className: AgentClass; trail: string; nex: number; photo: string;
  attributes: Record<Attribute, number>;
  pv: Resource; san: Resource; pe: Resource;
  movement: number; defenseEquip: number; defenseOther: number; loadBonus: number; prestige: number; affinity: string;
  resistances: string; proficiencies: string; conditions: string;
  skills: Skill[];
  attacks: Attack[]; abilities: Ability[]; rituals: Ritual[]; inventory: Item[];
  appearance: string; personality: string; history: string; goal: string; notes: string;
}

export function emptyAgent(name = 'Novo agente'): Agent {
  const resource = (): Resource => ({ current: 0, temp: 0, bonus: 0 });
  const agent: Agent = {
    version: 1, name, player: '', origin: '', className: 'Combatente', trail: '', nex: 5, photo: '',
    attributes: { AGI: 1, FOR: 1, INT: 1, PRE: 1, VIG: 1 },
    pv: resource(), san: resource(), pe: resource(),
    movement: 9, defenseEquip: 0, defenseOther: 0, loadBonus: 0, prestige: 0, affinity: '',
    resistances: '', proficiencies: '', conditions: '',
    skills: SKILLS.map(([skill, attribute, trainedOnly = false, load = false]) => ({ name: skill, attribute, training: 0, other: 0, trainedOnly, load })),
    attacks: [], abilities: [], rituals: [], inventory: [],
    appearance: '', personality: '', history: '', goal: '', notes: '',
  };
  const max = maximums(agent);
  agent.pv.current = max.pv;
  agent.san.current = max.san;
  agent.pe.current = max.pe;
  return agent;
}

/** NEX 5% é o 1º nível; 99% é o 20º. */
export const level = (nex: number) => Math.max(1, Math.min(20, nex >= 99 ? 20 : Math.floor(nex / 5)));

const CLASS_VALUES: Record<AgentClass, { pv: number; pvUp: number; pe: number; san: number; sanUp: number }> = {
  Mundano: { pv: 8, pvUp: 0, pe: 1, san: 8, sanUp: 0 },
  Combatente: { pv: 20, pvUp: 4, pe: 2, san: 12, sanUp: 3 },
  Especialista: { pv: 16, pvUp: 3, pe: 3, san: 16, sanUp: 4 },
  Ocultista: { pv: 12, pvUp: 2, pe: 4, san: 20, sanUp: 5 },
};

/** Máximos calculados pela classe e NEX; `bonus` guarda ajustes de poderes e origem. */
export function maximums(agent: Agent): Record<ResourceKey, number> {
  const values = CLASS_VALUES[agent.className];
  const ups = agent.className === 'Mundano' ? 0 : level(agent.nex) - 1;
  const { VIG, PRE } = agent.attributes;
  return {
    pv: Math.max(1, values.pv + VIG + ups * (values.pvUp + VIG) + agent.pv.bonus),
    san: Math.max(0, values.san + ups * values.sanUp + agent.san.bonus),
    pe: Math.max(0, values.pe + PRE + ups * (values.pe + PRE) + agent.pe.bonus),
  };
}

export const spacesUsed = (items: Item[]) => Math.round(items.reduce((sum, item) => sum + item.spaces * item.quantity, 0) * 100) / 100;
export const capacity = (agent: Agent) => (agent.attributes.FOR > 0 ? agent.attributes.FOR * 5 : 2) + agent.loadBonus;
export const overloaded = (agent: Agent) => spacesUsed(agent.inventory) > capacity(agent);

export function defense(agent: Agent) {
  const items = agent.inventory.reduce((sum, item) => sum + (item.equipped ? item.defense : 0), 0);
  return 10 + agent.attributes.AGI + items + agent.defenseEquip + agent.defenseOther - (overloaded(agent) ? 5 : 0);
}

export function skillBonus(agent: Agent, name: string) {
  const skill = agent.skills.find((item) => item.name === name);
  if (!skill) return 0;
  return skill.training + skill.other - (skill.load && overloaded(agent) ? 5 : 0);
}
export const dodge = (agent: Agent) => defense(agent) + skillBonus(agent, 'Reflexos');
export const block = (agent: Agent) => Math.max(0, skillBonus(agent, 'Fortitude'));

export const RITUAL_COST = [1, 3, 6, 10];
export const ritualCost = (ritual: Ritual) => (RITUAL_COST[ritual.circle - 1] ?? 1) + ritual.extraCost;

/** Limites por categoria (I a IV) conforme os pontos de prestígio. */
const RANKS = [
  { min: 0, name: 'Recruta', credit: 'Baixo', limits: [2, 0, 0, 0] },
  { min: 20, name: 'Operador', credit: 'Médio', limits: [3, 1, 0, 0] },
  { min: 50, name: 'Agente especial', credit: 'Médio', limits: [3, 2, 1, 0] },
  { min: 100, name: 'Oficial de operações', credit: 'Alto', limits: [3, 3, 2, 1] },
  { min: 200, name: 'Agente de elite', credit: 'Ilimitado', limits: [3, 3, 3, 2] },
];
export const rank = (prestige: number) => [...RANKS].reverse().find((item) => prestige >= item.min) ?? RANKS[0];
export const categoryCount = (items: Item[], category: number) => items.filter((item) => item.category === category).reduce((sum, item) => sum + item.quantity, 0);

/** Quando o máximo muda (NEX, classe, atributo), o valor atual sobe ou desce junto. */
export function keepResources(previous: Agent, next: Agent): Agent {
  const before = maximums(previous);
  const after = maximums(next);
  const result = { ...next };
  for (const key of ['pv', 'san', 'pe'] as const) {
    const delta = after[key] - before[key];
    if (delta) result[key] = { ...next[key], current: Math.max(0, Math.min(after[key], next[key].current + delta)) };
  }
  return result;
}

/** Multiplica a quantidade de dados de um dano num acerto crítico: 1d8+2 vira 2d8+2. */
export const criticalDamage = (damage: string, multiplier: number) =>
  damage.replace(/(\d*)d(\d+)/gi, (_, count, sides) => `${(Number(count) || 1) * multiplier}d${sides}`);

/** Completa fichas antigas ou parciais com os campos que faltarem. */
export function normalizeAgent(data: Partial<Agent>): Agent {
  const base = emptyAgent();
  return {
    ...base, ...data,
    attributes: { ...base.attributes, ...data.attributes },
    pv: { ...base.pv, ...data.pv }, san: { ...base.san, ...data.san }, pe: { ...base.pe, ...data.pe },
    skills: data.skills?.length ? data.skills : base.skills,
  };
}
