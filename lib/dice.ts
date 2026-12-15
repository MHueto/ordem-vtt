export interface Die {
  value: number;
  kept: boolean;
}

export interface DiceGroup {
  sides: number;
  sign: 1 | -1;
  dice: Die[];
}

export interface RollOutcome {
  expression: string;
  total: number;
  modifier: number;
  groups: DiceGroup[];
}

const MAX_DICE = 100;
const MAX_SIDES = 1000;
const TERM = /([+-])(?:(\d*)d(\d+)(?:(kh|kl)(\d+))?|(\d+))/y;

/** Aceita somas como "2d6+1d8+3" e manter maior/menor: "3d20kh1+5", "2d20kl1". */
export function rollDice(input: string, random: () => number = Math.random): RollOutcome {
  const expression = input.replace(/\s+/g, '').toLowerCase();
  if (!expression) throw new Error('Digite uma rolagem, por exemplo 1d20+5.');

  const source = /^[+-]/.test(expression) ? expression : `+${expression}`;
  const groups: DiceGroup[] = [];
  let modifier = 0;
  let total = 0;
  let diceCount = 0;

  TERM.lastIndex = 0;
  while (TERM.lastIndex < source.length) {
    const match = TERM.exec(source);
    if (!match) throw new Error(`Não entendi "${input.trim()}". Use algo como 2d6+3.`);

    const [, operator, count, sidesText, keep, keepCount, flat] = match;
    const sign = operator === '-' ? -1 : 1;

    if (flat !== undefined) {
      modifier += sign * Number(flat);
      total += sign * Number(flat);
      continue;
    }

    const amount = count ? Number(count) : 1;
    const sides = Number(sidesText);
    diceCount += amount;
    if (amount < 1 || diceCount > MAX_DICE) throw new Error(`Role entre 1 e ${MAX_DICE} dados por vez.`);
    if (sides < 2 || sides > MAX_SIDES) throw new Error(`O dado precisa ter de 2 a ${MAX_SIDES} lados.`);

    const dice: Die[] = Array.from({ length: amount }, () => ({
      value: Math.floor(random() * sides) + 1,
      kept: true,
    }));

    if (keep) {
      const kept = Number(keepCount);
      if (kept < 1 || kept > amount) throw new Error('Não dá para manter mais dados do que foram rolados.');
      [...dice]
        .sort((a, b) => (keep === 'kh' ? b.value - a.value : a.value - b.value))
        .slice(kept)
        .forEach((die) => (die.kept = false));
    }

    total += sign * dice.reduce((sum, die) => sum + (die.kept ? die.value : 0), 0);
    groups.push({ sides, sign, dice });
  }

  return { expression, total, modifier, groups };
}

/** Teste de Ordem Paranormal: N d20 e fica o maior. Com atributo 0, 2d20 e fica o menor. */
export function attributeTest(attribute: number, bonus: number): string {
  const dice = attribute > 0 ? `${attribute}d20kh1` : '2d20kl1';
  return bonus ? `${dice}${bonus > 0 ? '+' : ''}${bonus}` : dice;
}

export function calculatePatente(nex: number): string {
  if (nex <= 5) return 'Recruta';
  if (nex <= 20) return 'Operador';
  if (nex <= 50) return 'Agente';
  if (nex <= 80) return 'Especialista';
  return 'Veterano';
}
