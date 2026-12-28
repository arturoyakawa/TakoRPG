type AttributeKey = "AGI" | "FOR" | "INT" | "PRE" | "VIG";
type CharacterClass = "Combatente" | "Especialista" | "Ocultista" | "Mundano";
type RitualElement = "Sangue" | "Morte" | "Conhecimento" | "Energia" | "Medo";
type TrainingBonus = 0 | 5 | 10 | 15;
type ResourceKey = "pv" | "san" | "pe";

console.log("sxcript is running!!!")

interface ResourceStat {
  current: number;
  max: number;
}

interface Skill {
  name: string;
  attr: AttributeKey;
  training: TrainingBonus;
  other: number;
}

interface Attack {
  id: string;
  name: string;
  attr: AttributeKey;
  bonus: number;
  damage: string;
}

interface Ritual {
  id: string;
  name: string;
  element: RitualElement;
  cost: number;
  description: string;
}

interface InventoryItem {
  id: string;
  name: string;
  spaces: number;
  description: string;
}

interface Character {
  name: string;
  charClass: CharacterClass;
  origin: string;
  nex: number;
  defense: number;
  resources: Record<ResourceKey, ResourceStat>;
  attributes: Record<AttributeKey, number>;
  skills: Skill[];
  attacks: Attack[];
  rituals: Ritual[];
  inventory: InventoryItem[];
  notes: string;
}

interface InitiativeEntry {
  id: string;
  name: string;
  value: number;
}

interface RollEntry {
  label: string;
  total: number;
  detail: string;
  highlight?: "crit" | "fumble";
  timestamp: string;
}

const STORAGE_CHAR_KEY = "nexus_rpg_character_v1";
const STORAGE_INIT_KEY = "nexus_rpg_initiative_v1";
const ATTRIBUTES: AttributeKey[] = ["AGI", "FOR", "INT", "PRE", "VIG"];

function createDefaultSkills(): Skill[] {
  const base: Array<[string, AttributeKey, TrainingBonus]> = [
    ["Acrobacia", "AGI", 0],
    ["Atletismo", "FOR", 0],
    ["Crime", "AGI", 0],
    ["Enganação", "PRE", 5],
    ["Fortitude", "VIG", 5],
    ["Furtividade", "AGI", 5],
    ["Iniciativa", "AGI", 5],
    ["Intimidação", "PRE", 0],
    ["Intuição", "PRE", 5],
    ["Investigação", "INT", 10],
    ["Luta", "FOR", 0],
    ["Medicina", "INT", 0],
    ["Ocultismo", "INT", 5],
    ["Percepção", "PRE", 10],
    ["Pilotagem", "AGI", 10],
    ["Pontaria", "AGI", 10],
    ["Reflexos", "AGI", 5],
    ["Religião", "PRE", 0],
    ["Sobrevivência", "INT", 0],
    ["Tática", "INT", 0],
    ["Tecnologia", "INT", 5],
    ["Vontade", "PRE", 5],
  ];
  return base.map(([name, attr, training]) => ({ name, attr, training, other: 0 }));
}

function createDefaultCharacter(): Character {
  return {
    name: "Arthur Cervero",
    charClass: "Especialista",
    origin: "Artista",
    nex: 45,
    defense: 18,
    resources: {
      pv: { current: 48, max: 48 },
      san: { current: 42, max: 42 },
      pe: { current: 36, max: 36 },
    },
    attributes: {
      AGI: 3,
      FOR: 1,
      INT: 2,
      PRE: 3,
      VIG: 2,
    },
    skills: createDefaultSkills(),
    attacks: [
      {
        id: crypto.randomUUID(),
        name: "Fuzil de Precisão",
        attr: "AGI",
        bonus: 10,
        damage: "2d10+2",
      },
      {
        id: crypto.randomUUID(),
        name: "Pistola Tática",
        attr: "AGI",
        bonus: 10,
        damage: "1d12",
      },
    ],
    rituals: [
      {
        id: crypto.randomUUID(),
        name: "Cicatrização",
        element: "Morte",
        cost: 1,
        description: "Cura 3d8+3 PV em alcance toque.",
      },
      {
        id: crypto.randomUUID(),
        name: "Decadência",
        element: "Morte",
        cost: 1,
        description: "Causa 2d8+2 de dano de Morte.",
      },
    ],
    inventory: [
      { id: crypto.randomUUID(), name: "Fuzil de Precisão", spaces: 2, description: "Cat. III" },
      { id: crypto.randomUUID(), name: "Munição Longa", spaces: 1, description: "Cat. I" },
      { id: crypto.randomUUID(), name: "Bandoleira", spaces: 1, description: "Saque rápido" },
    ],
    notes: "Agente da Ordo Realitas. Líder de campo experiente.",
  };
}

// ESTADO GLOBAL
let character: Character = loadCharacter();
let initiativeList: InitiativeEntry[] = loadInitiative();
let activeTurnIndex = 0;
let rollHistory: RollEntry[] = [];

// HELPERS DE DOM
function qs<T extends HTMLElement>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Elemento não encontrado: ${selector}`);
  return el;
}

function loadCharacter(): Character {
  try {
    const raw = localStorage.getItem(STORAGE_CHAR_KEY);
    if (raw) return JSON.parse(raw) as Character;
  } catch {
    // Fallback para personagem padrão se houver JSON corrompido
  }
  return createDefaultCharacter();
}

function saveCharacter(): void {
  localStorage.setItem(STORAGE_CHAR_KEY, JSON.stringify(character));
}

function loadInitiative(): InitiativeEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_INIT_KEY);
    if (raw) return JSON.parse(raw) as InitiativeEntry[];
  } catch {
    // Ignora erro de parse
  }
  return [];
}

function saveInitiative(): void {
  localStorage.setItem(STORAGE_INIT_KEY, JSON.stringify(initiativeList));
}

// MOTOR DE DADOS
function rollDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

function addRollLog(entry: Omit<RollEntry, "timestamp">): void {
  const timestamp = new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  rollHistory.unshift({ ...entry, timestamp });
  if (rollHistory.length > 40) rollHistory.pop();
  renderRollLog();
}

function rollOrdemTest(attrValue: number, bonus: number, label: string): void {
  const diceCount = attrValue <= 0 ? 2 : attrValue;
  const rolls: number[] = [];
  for (let i = 0; i < diceCount; i++) {
    rolls.push(rollDie(20));
  }

  const chosen = attrValue <= 0 ? Math.min(...rolls) : Math.max(...rolls);
  const total = chosen + bonus;
  const modeLabel = attrValue <= 0 ? "menor de 2d20" : `maior de ${diceCount}d20`;
  const bonusStr = bonus >= 0 ? `+ ${bonus}` : `- ${Math.abs(bonus)}`;

  addRollLog({
    label,
    total,
    detail: `[${rolls.join(", ")}] (${modeLabel}) ${bonusStr}`,
    highlight: chosen === 20 ? "crit" : chosen === 1 ? "fumble" : undefined,
  });
}

function rollExpression(expression: string, label: string): void {
  const clean = expression.replace(/\s+/g, "").toLowerCase();
  const match = clean.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!match) {
    addRollLog({
      label,
      total: 0,
      detail: `Expressão inválida: "${expression}". Use formato como 2d6+3.`,
    });
    return;
  }

  const count = Math.min(Math.max(parseInt(match[1] || "1", 10), 1), 100);
  const sides = Math.min(Math.max(parseInt(match[2], 10), 2), 1000);
  const mod = match[3] ? parseInt(match[3], 10) : 0;

  const rolls: number[] = [];
  for (let i = 0; i < count; i++) {
    rolls.push(rollDie(sides));
  }

  const sum = rolls.reduce((acc, n) => acc + n, 0);
  const total = sum + mod;
  const modText = mod === 0 ? "" : mod > 0 ? ` + ${mod}` : ` - ${Math.abs(mod)}`;

  addRollLog({
    label,
    total,
    detail: `${count}d${sides}: [${rolls.join(", ")}]${modText}`,
    highlight: sides === 20 && count === 1 ? (rolls[0] === 20 ? "crit" : rolls[0] === 1 ? "fumble" : undefined) : undefined,
  });
}

// RENDERIZAÇÃO
function renderIdentityAndBars(): void {
  qs<HTMLInputElement>("#char-name").value = character.name;
  qs<HTMLSelectElement>("#char-class").value = character.charClass;
  qs<HTMLInputElement>("#char-origin").value = character.origin;
  qs<HTMLInputElement>("#char-nex").value = String(character.nex);
  qs<HTMLInputElement>("#char-defense").value = String(character.defense);
  qs<HTMLTextAreaElement>("#char-notes").value = character.notes;

  (["pv", "san", "pe"] as ResourceKey[]).forEach((key) => {
    const stat = character.resources[key];
    qs<HTMLInputElement>(`#${key}-curr`).value = String(stat.current);
    qs<HTMLInputElement>(`#${key}-max`).value = String(stat.max);
    const pct = stat.max > 0 ? Math.max(0, Math.min(100, (stat.current / stat.max) * 100)) : 0;
    qs<HTMLDivElement>(`#${key}-fill`).style.width = `${pct}%`;
  });
}

function renderAttributes(): void {
  const container = qs<HTMLDivElement>("#attributes-grid");
  container.innerHTML = "";

  ATTRIBUTES.forEach((attr) => {
    const card = document.createElement("div");
    card.className = "attr-card";

    const btn = document.createElement("button");
    btn.className = "attr-roll-btn";
    btn.textContent = attr;
    btn.title = `Rolar teste de ${attr}`;
    btn.addEventListener("click", () => {
      rollOrdemTest(character.attributes[attr], 0, `Atributo: ${attr}`);
    });

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.max = "10";
    input.value = String(character.attributes[attr]);
    input.addEventListener("change", () => {
      character.attributes[attr] = parseInt(input.value, 10) || 0;
      saveCharacter();
      renderInventory();
    });

    card.append(btn, input);
    container.appendChild(card);
  });
}

function renderSkills(): void {
  const container = qs<HTMLDivElement>("#skills-list");
  const query = qs<HTMLInputElement>("#skill-search").value.trim().toLowerCase();
  container.innerHTML = "";

  character.skills
    .filter((s) => s.name.toLowerCase().includes(query))
    .forEach((skill) => {
      const total = skill.training + skill.other;
      const row = document.createElement("div");
      row.className = "skill-row";

      const nameEl = document.createElement("span");
      nameEl.className = "skill-name";
      nameEl.textContent = skill.name;

      const attrEl = document.createElement("span");
      attrEl.className = "skill-attr";
      attrEl.textContent = skill.attr;

      const trainSel = document.createElement("select");
      const options: Array<[TrainingBonus, string]> = [
        [0, "Destreinado"],
        [5, "Treinado"],
        [10, "Veterano"],
        [15, "Expert"],
      ];
      options.forEach(([val, label]) => {
        const opt = document.createElement("option");
        opt.value = String(val);
        opt.textContent = label;
        if (skill.training === val) opt.selected = true;
        trainSel.appendChild(opt);
      });
      trainSel.addEventListener("change", () => {
        skill.training = parseInt(trainSel.value, 10) as TrainingBonus;
        saveCharacter();
        renderSkills();
      });

      const totalEl = document.createElement("span");
      totalEl.className = "skill-total";
      totalEl.textContent = `+${total}`;

      const rollBtn = document.createElement("button");
      rollBtn.className = "btn";
      rollBtn.textContent = "🎲";
      rollBtn.title = `Rolar ${skill.name}`;
      rollBtn.addEventListener("click", () => {
        rollOrdemTest(character.attributes[skill.attr], total, `${skill.name} (${skill.attr})`);
      });

      row.append(nameEl, attrEl, trainSel, totalEl, rollBtn);
      container.appendChild(row);
    });
}

function renderAttacks(): void {
  const container = qs<HTMLDivElement>("#attacks-list");
  container.innerHTML = "";

  if (character.attacks.length === 0) {
    container.innerHTML = `<p class="item-meta">Nenhum ataque cadastrado.</p>`;
    return;
  }

  character.attacks.forEach((atk) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const info = document.createElement("div");
    info.innerHTML = `
      <strong>${atk.name}</strong>
      <div class="item-meta">Teste: ${atk.attr} (+${atk.bonus}) • Dano: ${atk.damage}</div>
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const btnHit = document.createElement("button");
    btnHit.className = "btn btn-primary";
    btnHit.textContent = "Atacar";
    btnHit.addEventListener("click", () => {
      rollOrdemTest(character.attributes[atk.attr], atk.bonus, `Ataque: ${atk.name}`);
    });

    const btnDmg = document.createElement("button");
    btnDmg.className = "btn";
    btnDmg.textContent = "Dano";
    btnDmg.addEventListener("click", () => {
      rollExpression(atk.damage, `Dano: ${atk.name}`);
    });

    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-danger";
    btnDel.textContent = "✕";
    btnDel.addEventListener("click", () => {
      character.attacks = character.attacks.filter((a) => a.id !== atk.id);
      saveCharacter();
      renderAttacks();
    });

    actions.append(btnHit, btnDmg, btnDel);
    card.append(info, actions);
    container.appendChild(card);
  });
}

function renderRituals(): void {
  const container = qs<HTMLDivElement>("#rituals-list");
  container.innerHTML = "";

  if (character.rituals.length === 0) {
    container.innerHTML = `<p class="item-meta">Nenhum ritual cadastrado.</p>`;
    return;
  }

  character.rituals.forEach((rit) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const info = document.createElement("div");
    info.innerHTML = `
      <strong>${rit.name}</strong>
      <span class="badge badge-${rit.element}">${rit.element}</span>
      <div class="item-meta">Custo: ${rit.cost} PE • ${rit.description || "Sem descrição"}</div>
    `;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const btnCast = document.createElement("button");
    btnCast.className = "btn btn-primary";
    btnCast.textContent = `Conjurar (-${rit.cost} PE)`;
    btnCast.addEventListener("click", () => {
      if (character.resources.pe.current < rit.cost) {
        alert("PE insuficiente para conjurar este ritual!");
        return;
      }
      character.resources.pe.current -= rit.cost;
      saveCharacter();
      renderIdentityAndBars();
      addRollLog({
        label: `Ritual: ${rit.name} (${rit.element})`,
        total: -rit.cost,
        detail: `${rit.cost} PE gastos. ${rit.description}`,
      });
    });

    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-danger";
    btnDel.textContent = "✕";
    btnDel.addEventListener("click", () => {
      character.rituals = character.rituals.filter((r) => r.id !== rit.id);
      saveCharacter();
      renderRituals();
    });

    actions.append(btnCast, btnDel);
    card.append(info, actions);
    container.appendChild(card);
  });
}

function renderInventory(): void {
  const container = qs<HTMLDivElement>("#inventory-list");
  const totalSpaces = character.inventory.reduce((acc, item) => acc + item.spaces, 0);
  const maxSpaces = Math.max(2, character.attributes.FOR * 5);

  qs<HTMLElement>("#inv-weight").textContent = String(totalSpaces);
  qs<HTMLElement>("#inv-max").textContent = String(maxSpaces);
  container.innerHTML = "";

  if (character.inventory.length === 0) {
    container.innerHTML = `<p class="item-meta">Inventário vazio.</p>`;
    return;
  }

  character.inventory.forEach((item) => {
    const card = document.createElement("div");
    card.className = "item-card";

    const info = document.createElement("div");
    info.innerHTML = `
      <strong>${item.name}</strong>
      <div class="item-meta">${item.spaces} espaço(s) • ${item.description || "—"}</div>
    `;

    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-danger";
    btnDel.textContent = "✕";
    btnDel.addEventListener("click", () => {
      character.inventory = character.inventory.filter((i) => i.id !== item.id);
      saveCharacter();
      renderInventory();
    });

    card.append(info, btnDel);
    container.appendChild(card);
  });
}

function renderRollLog(): void {
  const container = qs<HTMLDivElement>("#roll-log");
  container.innerHTML = "";

  if (rollHistory.length === 0) {
    container.innerHTML = `<p class="item-meta">Nenhuma rolagem ainda. Clique em um atributo ou perícia!</p>`;
    return;
  }

  rollHistory.forEach((entry) => {
    const div = document.createElement("div");
    div.className = `roll-entry ${entry.highlight ?? ""}`;
    div.innerHTML = `
      <div class="roll-entry-top">
        <strong>${entry.label}</strong>
        <span class="roll-total">${entry.total}</span>
      </div>
      <div class="roll-detail">${entry.detail} • ${entry.timestamp}</div>
    `;
    container.appendChild(div);
  });
}

function renderInitiative(): void {
  const container = qs<HTMLDivElement>("#initiative-list");
  initiativeList.sort((a, b) => b.value - a.value);
  container.innerHTML = "";

  if (initiativeList.length === 0) {
    container.innerHTML = `<p class="item-meta">Nenhum combatente adicionado.</p>`;
    return;
  }

  if (activeTurnIndex >= initiativeList.length) activeTurnIndex = 0;

  initiativeList.forEach((entry, idx) => {
    const row = document.createElement("div");
    row.className = `init-row ${idx === activeTurnIndex ? "active-turn" : ""}`;
    row.innerHTML = `
      <span>${idx === activeTurnIndex ? "▶ " : ""}<strong>${entry.name}</strong></span>
      <span>Init: <strong>${entry.value}</strong></span>
    `;

    const btnDel = document.createElement("button");
    btnDel.className = "btn btn-danger";
    btnDel.textContent = "✕";
    btnDel.addEventListener("click", () => {
      initiativeList = initiativeList.filter((e) => e.id !== entry.id);
      saveInitiative();
      renderInitiative();
    });

    row.appendChild(btnDel);
    container.appendChild(row);
  });
}

function renderAll(): void {
  renderIdentityAndBars();
  renderAttributes();
  renderSkills();
  renderAttacks();
  renderRituals();
  renderInventory();
  renderRollLog();
  renderInitiative();
}

// EVENTOS
function setupEvents(): void {
  // Identidade e Notas
  qs<HTMLInputElement>("#char-name").addEventListener("input", (e) => {
    character.name = (e.target as HTMLInputElement).value;
    saveCharacter();
  });
  qs<HTMLSelectElement>("#char-class").addEventListener("change", (e) => {
    character.charClass = (e.target as HTMLSelectElement).value as CharacterClass;
    saveCharacter();
  });
  qs<HTMLInputElement>("#char-origin").addEventListener("input", (e) => {
    character.origin = (e.target as HTMLInputElement).value;
    saveCharacter();
  });
  qs<HTMLInputElement>("#char-nex").addEventListener("change", (e) => {
    character.nex = parseInt((e.target as HTMLInputElement).value, 10) || 0;
    saveCharacter();
  });
  qs<HTMLInputElement>("#char-defense").addEventListener("change", (e) => {
    character.defense = parseInt((e.target as HTMLInputElement).value, 10) || 0;
    saveCharacter();
  });
  qs<HTMLTextAreaElement>("#char-notes").addEventListener("input", (e) => {
    character.notes = (e.target as HTMLTextAreaElement).value;
    saveCharacter();
  });

  // Barras PV / SAN / PE
  (["pv", "san", "pe"] as ResourceKey[]).forEach((key) => {
    qs<HTMLInputElement>(`#${key}-curr`).addEventListener("change", (e) => {
      character.resources[key].current = parseInt((e.target as HTMLInputElement).value, 10) || 0;
      saveCharacter();
      renderIdentityAndBars();
    });
    qs<HTMLInputElement>(`#${key}-max`).addEventListener("change", (e) => {
      character.resources[key].max = parseInt((e.target as HTMLInputElement).value, 10) || 0;
      saveCharacter();
      renderIdentityAndBars();
    });
  });

  document.querySelectorAll<HTMLButtonElement>(".stat-controls button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.target as ResourceKey;
      const delta = parseInt(btn.dataset.delta || "0", 10);
      character.resources[target].current = Math.max(0, character.resources[target].current + delta);
      saveCharacter();
      renderIdentityAndBars();
    });
  });

  // Abas
  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      const target = tabBtn.dataset.tab;
      document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      tabBtn.classList.add("active");
      qs(`#tab-${target}`).classList.add("active");
    });
  });

  // Filtro de Perícias
  qs<HTMLInputElement>("#skill-search").addEventListener("input", renderSkills);

  // Adicionar Ataque
  qs<HTMLFormElement>("#form-attack").addEventListener("submit", (e) => {
    e.preventDefault();
    character.attacks.push({
      id: crypto.randomUUID(),
      name: qs<HTMLInputElement>("#atk-name").value.trim(),
      attr: qs<HTMLSelectElement>("#atk-attr").value as AttributeKey,
      bonus: parseInt(qs<HTMLInputElement>("#atk-bonus").value, 10) || 0,
      damage: qs<HTMLInputElement>("#atk-damage").value.trim(),
    });
    (e.target as HTMLFormElement).reset();
    saveCharacter();
    renderAttacks();
  });

  // Adicionar Ritual
  qs<HTMLFormElement>("#form-ritual").addEventListener("submit", (e) => {
    e.preventDefault();
    character.rituals.push({
      id: crypto.randomUUID(),
      name: qs<HTMLInputElement>("#rit-name").value.trim(),
      element: qs<HTMLSelectElement>("#rit-element").value as RitualElement,
      cost: Math.max(1, parseInt(qs<HTMLInputElement>("#rit-cost").value, 10) || 1),
      description: qs<HTMLInputElement>("#rit-desc").value.trim(),
    });
    (e.target as HTMLFormElement).reset();
    saveCharacter();
    renderRituals();
  });

  // Adicionar Item
  qs<HTMLFormElement>("#form-item").addEventListener("submit", (e) => {
    e.preventDefault();
    character.inventory.push({
      id: crypto.randomUUID(),
      name: qs<HTMLInputElement>("#item-name").value.trim(),
      spaces: Math.max(0, parseInt(qs<HTMLInputElement>("#item-spaces").value, 10) || 0),
      description: qs<HTMLInputElement>("#item-desc").value.trim(),
    });
    (e.target as HTMLFormElement).reset();
    saveCharacter();
    renderInventory();
  });

  // Rolador Customizado e Rápido
  qs<HTMLFormElement>("#form-custom-roll").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = qs<HTMLInputElement>("#custom-dice-input");
    if (!input.value.trim()) return;
    rollExpression(input.value.trim(), `Rolagem: ${input.value.trim()}`);
    input.value = "";
  });

  document.querySelectorAll<HTMLButtonElement>(".quick-dice button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expr = btn.dataset.dice || "1d20";
      rollExpression(expr, `Dado rápido (${expr})`);
    });
  });

  qs<HTMLButtonElement>("#btn-clear-log").addEventListener("click", () => {
    rollHistory = [];
    renderRollLog();
  });

  // Exportar / Importar / Resetar
  qs<HTMLButtonElement>("#btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(character, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeName = (character.name || "ficha").toLowerCase().replace(/\s+/g, "-");
    a.href = url;
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  qs<HTMLInputElement>("#input-import").addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Character;
        if (!parsed.attributes || !parsed.resources) throw new Error("Formato inválido");
        character = parsed;
        saveCharacter();
        renderAll();
      } catch {
        alert("Arquivo .json inválido para o N.E.X.U.S.");
      }
    };
    reader.readAsText(file);
  });

  qs<HTMLButtonElement>("#btn-reset").addEventListener("click", () => {
    if (!confirm("Resetar a ficha para o personagem padrão (Arthur Cervero)?")) return;
    character = createDefaultCharacter();
    saveCharacter();
    renderAll();
  });

  // Modal de Iniciativa
  const modal = qs<HTMLDivElement>("#modal-initiative");
  qs<HTMLButtonElement>("#btn-initiative").addEventListener("click", () => modal.classList.remove("hidden"));
  qs<HTMLButtonElement>("#btn-close-initiative").addEventListener("click", () => modal.classList.add("hidden"));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  qs<HTMLFormElement>("#form-initiative").addEventListener("submit", (e) => {
    e.preventDefault();
    initiativeList.push({
      id: crypto.randomUUID(),
      name: qs<HTMLInputElement>("#init-name").value.trim(),
      value: parseInt(qs<HTMLInputElement>("#init-value").value, 10) || 0,
    });
    (e.target as HTMLFormElement).reset();
    saveInitiative();
    renderInitiative();
  });

  qs<HTMLButtonElement>("#btn-next-turn").addEventListener("click", () => {
    if (initiativeList.length === 0) return;
    activeTurnIndex = (activeTurnIndex + 1) % initiativeList.length;
    renderInitiative();
  });

  qs<HTMLButtonElement>("#btn-clear-init").addEventListener("click", () => {
    initiativeList = [];
    activeTurnIndex = 0;
    saveInitiative();
    renderInitiative();
  });
}

// INICIALIZAÇÃO
document.addEventListener("DOMContentLoaded", () => {
  setupEvents();
  renderAll();
});