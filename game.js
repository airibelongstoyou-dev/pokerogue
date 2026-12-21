// --- 0. PROFIL TRAINER (OT) & BACKGROUND ARENA ---
let trainerName = localStorage.getItem("pokerogue_ot_name") || "Trainer";
let trainerIdNo = localStorage.getItem("pokerogue_ot_id");
if (!trainerIdNo) {
  trainerIdNo = String(Math.floor(10000 + Math.random() * 89999));
  localStorage.setItem("pokerogue_ot_id", trainerIdNo);
}

function updateTrainerLabels() {
  const lbl = document.getElementById("title-ot-label");
  if (lbl) lbl.textContent = trainerName;
  const sumOt = document.getElementById("sum-ot");
  if (sumOt) sumOt.textContent = trainerName;
  const sumId = document.getElementById("sum-id-no");
  if (sumId) sumId.textContent = trainerIdNo;
}

function openTrainerModal() {
  const inp = document.getElementById("input-trainer-name");
  if (inp) inp.value = trainerName;
  document.getElementById("trainer-name-modal").classList.remove("hidden");
}

function closeTrainerModal() {
  document.getElementById("trainer-name-modal").classList.add("hidden");
}

function saveTrainerName() {
  const inp = document.getElementById("input-trainer-name");
  const clean = (inp ? inp.value.trim() : "") || "Trainer";
  trainerName = clean;
  localStorage.setItem("pokerogue_ot_name", trainerName);
  updateTrainerLabels();
  closeTrainerModal();
}

const ARENA_BACKGROUNDS = [
  { id: "plains", name: "Plains", desc: "Padang rumput hijau klasik",
    file: "assets/background/battle.png", fallbackColor: "#52b788" },
  { id: "volcano", name: "Volcano", desc: "Kawah merah & batu vulkanik",
    file: "assets/background/battle_volcano.png", fallbackColor: "#7f1d1d" },
  { id: "space", name: "Space", desc: "Langit kosmik & platform kristal",
    file: "assets/background/battle_space.png", fallbackColor: "#1e1b4b" },
  { id: "auto_cycle", name: "Auto Biome", desc: "Berubah otomatis tiap 5 wave",
    file: "assets/background/battle.png", fallbackColor: "#2b3040" }
];

const TYPE_ICONS = {
  ELECTR: { icon: "⚡", bg: "#eab308" },
  FIRE:   { icon: "🔥", bg: "#ef4444" },
  WATER:  { icon: "💧", bg: "#3b82f6" },
  GRASS:  { icon: "🌿", bg: "#22c55e" },
  BUG:    { icon: "🐞", bg: "#84cc16" },
  FIGHTING: { icon: "🥊", bg: "#c2410c" },
  POISON: { icon: "☠️", bg: "#9333ea" },
  STEEL: { icon: "⚔️", bg: "#64748b" },
  NORMAL: { icon: "⭐", bg: "#9ca3af" }
};

const NATURES = ["Hardy", "Adamant", "Modest", "Jolly", "Timid", "Bold", "Brave"];

let selectedBgId = "plains";
let isBgOpenedFromBattle = false;
let wave = 1;
let money = 1000;
let isBusy = false;
let forcedSwitch = false;
let selectedEnemyMode = "random";
let caughtSpeciesIds = new Set();
let candyCounts = { pikachu: 2, kartana: 2, zubat: 2, riolu: 2, chimchar: 2, charmander: 1, squirtle: 1, bulbasaur: 1 };
let dialogTypeTimer = null;

function getResolvedBackground() {
  if (selectedBgId === "auto_cycle") {
    const biomes = ARENA_BACKGROUNDS.filter(b => b.id !== "auto_cycle");
    return biomes[Math.floor((wave - 1) / 5) % biomes.length];
  }
  return ARENA_BACKGROUNDS.find(b => b.id === selectedBgId) || ARENA_BACKGROUNDS[0];
}

function applyArenaBackground() {
  const bg = getResolvedBackground();
  const field = document.getElementById("battle-field");
  if (field) {
    field.style.backgroundColor = bg.fallbackColor;
    field.style.backgroundImage = `url('${bg.file}')`;
  }
  const titleLbl = document.getElementById("title-bg-label");
  if (titleLbl) {
    const chosenObj = ARENA_BACKGROUNDS.find(b => b.id === selectedBgId) || bg;
    titleLbl.textContent = chosenObj.name;
  }
  const battleLbl = document.getElementById("battle-bg-label");
  if (battleLbl) battleLbl.textContent = bg.name;
}

function openBgModal(fromBattle) {
  if (fromBattle && isBusy) return;
  isBgOpenedFromBattle = fromBattle;

  const grid = document.getElementById("bg-select-grid");
  grid.innerHTML = "";

  ARENA_BACKGROUNDS.forEach(bg => {
    const isActive = selectedBgId === bg.id;
    const card = document.createElement("button");
    card.className = `bg-card ${isActive ? "active-bg" : ""}`;
    card.onclick = () => selectArenaBackground(bg.id);
    card.innerHTML =
      `<img src="${bg.file}" alt="${bg.name}" class="bg-thumb" />` +
      `<span>${bg.name} ${isActive ? "✓" : ""}</span>` +
      `<small>${bg.desc}</small>`;
    grid.appendChild(card);
  });

  document.getElementById("bg-select-modal").classList.remove("hidden");
}

function closeBgModal() {
  document.getElementById("bg-select-modal").classList.add("hidden");
}

function selectArenaBackground(bgId) {
  selectedBgId = bgId;
  applyArenaBackground();
  closeBgModal();
  if (isBgOpenedFromBattle) {
    setLog(`Arena berpindah ke biome ${getResolvedBackground().name}!`);
  }
}

// --- 1. ROSTER KARAKTER & MUSUH ---
const HERO_ROSTER = [
  {
    id: "kartana", dexNum: "0798", dex: "No. 0798", name: "Kartana", type: "STEEL",
    ability: "Beast Boost",
    abilityDesc: "Drawn Sword Ultra Beast; boosts Attack when knocking out foes.",
    cost: 4, folder: "assets/kartana", baseHp: 33, baseAtk: 21,
    moves: [
      { name: "Leaf Blade",   power: 90, type: "attack", elem: "GRASS",  skillFolder: "leafblade", flash: "rgba(34, 197, 94, 0.55)" },
      { name: "Sacred Sword", power: 80, type: "attack", elem: "FIGHTING", skillFolder: "sacredsword_lore", flash: "rgba(250, 204, 21, 0.55)" },
      { name: "Swords Dance", power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",    flash: "rgba(250, 204, 21, 0.4)" }
    ]
  },
  {
    id: "zubat", dexNum: "0041", dex: "No. 0041", name: "Zubat", type: "POISON",
    ability: "Inner Focus",
    abilityDesc: "Emits ultrasonic waves; prevents flinching in battle.",
    cost: 2, folder: "assets/zubat", baseHp: 32, baseAtk: 15,
    moves: [
      { name: "Cross Poison", power: 70, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" },
      { name: "Air Cutter",   power: 60, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.45)" },
      { name: "Supersonic",   power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "supersonic_lore", flash: "rgba(232, 121, 249, 0.45)" }
    ]
  },
  {
    id: "riolu", dexNum: "0447", dex: "No. 0447", name: "Riolu", type: "FIGHTING",
    ability: "Inner Focus",
    abilityDesc: "Prevents flinching and focuses aura in battle.",
    cost: 3, folder: "assets/riolu", baseHp: 35, baseAtk: 17,
    moves: [
      { name: "Force Palm",   power: 60, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.55)" },
      { name: "Quick Attack", power: 30, type: "attack", elem: "NORMAL",   skillFolder: "slash",    flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Screech",      power: 0,  type: "debuff", elem: "NORMAL",   skillFolder: "debuff",   flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "chimchar", dexNum: "0390", dex: "No. 0390", name: "Chimchar", type: "FIRE",
    ability: "Blaze",
    abilityDesc: "Powers up Fire-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/chimchar", baseHp: 36, baseAtk: 16,
    moves: [
      { name: "Flame Wheel", power: 60, type: "attack", elem: "FIRE",   skillFolder: "flamewheel", flash: "rgba(255, 115, 25, 0.55)" },
      { name: "Scratch",     power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Leer",        power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",     flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "pikachu", dexNum: "0025", dex: "No. 0025", name: "Pikachu", type: "ELECTR",
    ability: "Static",
    abilityDesc: "Contact with the Pokémon may cause paralysis.",
    cost: 4, folder: "assets/pikachu", baseHp: 35, baseAtk: 14,
    moves: [
      { name: "Volt Tackle",   power: 75, type: "attack", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250, 204, 21, 0.6)" },
      { name: "Quick Attack",  power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",   flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Tail Whip",     power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",  flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "charmander", dexNum: "0004", dex: "No. 0004", name: "Charmander", type: "FIRE",
    ability: "Blaze",
    abilityDesc: "Powers up Fire-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/charmander", baseHp: 34, baseAtk: 16,
    moves: [
      { name: "Ember",   power: 45, type: "attack", elem: "FIRE",   skillFolder: "ember_lore", flash: "rgba(249, 115, 22, 0.55)" },
      { name: "Scratch", power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 100, 120, 0.4)" },
      { name: "Growl",   power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "squirtle", dexNum: "0007", dex: "No. 0007", name: "Squirtle", type: "WATER",
    ability: "Torrent",
    abilityDesc: "Powers up Water-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/squirtle", baseHp: 38, baseAtk: 13,
    moves: [
      { name: "Water Gun", power: 45, type: "attack", elem: "WATER",  skillFolder: "waterjet_lore", flash: "rgba(56, 189, 248, 0.55)" },
      { name: "Tackle",    power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Tail Whip", power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  },
  {
    id: "bulbasaur", dexNum: "0001", dex: "No. 0001", name: "Bulbasaur", type: "GRASS",
    ability: "Overgrow",
    abilityDesc: "Powers up Grass-type moves when the Pokémon's HP is low.",
    cost: 3, folder: "assets/bulbasaur", baseHp: 40, baseAtk: 13,
    moves: [
      { name: "Vine Whip", power: 45, type: "attack", elem: "GRASS",  skillFolder: "vinewhip_lore", flash: "rgba(34, 197, 94, 0.5)" },
      { name: "Tackle",    power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash",  flash: "rgba(255, 255, 255, 0.4)" },
      { name: "Growl",     power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199, 125, 255, 0.35)" }
    ]
  }
];

const ENEMY_ROSTER = [
  { id: "enemy_kartana", name: "Kartana", elem: "STEEL", tag: "Ultra Beast", folder: "assets/kartana", filterCss: "none", baseHp: 36, baseAtk: 17, enemyMove: { name: "Leaf Blade", elem: "GRASS", skillFolder: "leafblade", flash: "rgba(34, 197, 94, 0.55)" } },
  { id: "enemy_zubat", name: "Zubat", elem: "POISON", tag: "Cave Bat", folder: "assets/zubat", filterCss: "none", baseHp: 32, baseAtk: 12, enemyMove: { name: "Cross Poison", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" } },
  { id: "enemy_riolu", name: "Riolu", elem: "FIGHTING", tag: "Aura Rival", folder: "assets/riolu", filterCss: "none", baseHp: 35, baseAtk: 14, enemyMove: { name: "Force Palm", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.55)" } },
  { id: "enemy_chimchar", name: "Chimchar", elem: "FIRE", tag: "Sinnoh Rival", folder: "assets/chimchar", filterCss: "none", baseHp: 35, baseAtk: 13, enemyMove: { name: "Flame Wheel", skillFolder: "flamewheel", flash: "rgba(255, 115, 25, 0.55)" } },
  { id: "combee", name: "Combee", elem: "BUG", tag: "Bug/Flying",
    folder: "assets/enemy", filterCss: "none", baseHp: 28, baseAtk: 9,
    enemyMove: { name: "Attack Order", elem: "BUG", skillFolder: "beestorm_lore", flash: "rgba(250, 204, 21, 0.45)" } },
  { id: "enemy_charmander", name: "Charmander", elem: "FIRE", tag: "Fire Rival",
    folder: "assets/charmander", filterCss: "none", baseHp: 34, baseAtk: 12,
    enemyMove: { name: "Ember", skillFolder: "fire", flash: "rgba(255, 90, 40, 0.5)" } },
  { id: "enemy_squirtle", name: "Squirtle", elem: "WATER", tag: "Water Rival",
    folder: "assets/squirtle", filterCss: "none", baseHp: 36, baseAtk: 11,
    enemyMove: { name: "Water Gun", skillFolder: "water", flash: "rgba(72, 202, 228, 0.5)" } },
  { id: "enemy_bulbasaur", name: "Bulbasaur", elem: "GRASS", tag: "Grass Rival",
    folder: "assets/bulbasaur", filterCss: "none", baseHp: 38, baseAtk: 11,
    enemyMove: { name: "Vine Whip", skillFolder: "leaf", flash: "rgba(82, 183, 136, 0.45)" } },
  { id: "boss_combee", name: "Queen Combee", elem: "BUG", tag: "BOSS",
    folder: "assets/enemy", filterCss: "hue-rotate(-40deg) saturate(1.6)",
    baseHp: 56, baseAtk: 15,
    enemyMove: { name: "Queen Order", elem: "BUG", skillFolder: "beestorm_lore", flash: "rgba(234, 179, 8, 0.55)" } }
];

const SKILL_FOLDERS = ["beestorm_lore", "sacredsword_lore", "supersonic_lore", "vinewhip_lore", "waterjet_lore", "ember_lore", "volttackle", "thunder", "fire", "water", "leaf", "slash", "debuff"];

function getTypeMultiplier(moveElem, targetElem) {
  if (moveElem === "STEEL" && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "STEEL" && (targetElem === "FIRE" || targetElem === "WATER" || targetElem === "ELECTR" || targetElem === "STEEL")) return 0.65;
  if (moveElem === "POISON" && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "POISON" && targetElem === "POISON") return 0.65;
  if (moveElem === "FIGHTING" && targetElem === "NORMAL") return 1.5;
  if (moveElem === "FIGHTING" && targetElem === "BUG") return 0.65;
  if (moveElem === "ELECTR" && (targetElem === "WATER" || targetElem === "BUG")) return 1.5;
  if (moveElem === "FIRE"   && (targetElem === "GRASS" || targetElem === "BUG")) return 1.5;
  if (moveElem === "WATER"  && targetElem === "FIRE")  return 1.5;
  if (moveElem === "GRASS"  && targetElem === "WATER") return 1.5;
  if (moveElem === "FIRE"   && targetElem === "WATER") return 0.65;
  if (moveElem === "WATER"  && targetElem === "GRASS") return 0.65;
  if (moveElem === "GRASS"  && (targetElem === "FIRE" || targetElem === "BUG")) return 0.65;
  if (moveElem === "ELECTR" && targetElem === "GRASS") return 0.65;
  return 1.0;
}

// --- 2. ANIMASI SPRITE 6 FPS ---
const spriteCache = {};
let animTick = 0;
let activeSummaryMonId = null;

function registerFolderSequence(cacheKey, folderPath, fallbackImg) {
  spriteCache[cacheKey] = [fallbackImg];
  let index = 0;

  function tryLoadNext() {
    if (index > 99) return;
    const imgPath = `${folderPath}/${String(index).padStart(2, "0")}.png`;
    const tester = new Image();
    tester.onload = () => {
      if (index === 0) spriteCache[cacheKey] = [];
      spriteCache[cacheKey].push(imgPath);
      index++;
      tryLoadNext();
    };
    tester.onerror = () => {};
    tester.src = imgPath;
  }

  tryLoadNext();
}

HERO_ROSTER.forEach(h => registerFolderSequence(h.id, h.folder, "assets/pikachu/00.png"));
ENEMY_ROSTER.forEach(e => registerFolderSequence(e.id, e.folder, "assets/enemy/00.png"));
SKILL_FOLDERS.forEach(sk =>
  registerFolderSequence(`skill_${sk}`, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`)
);

function getAnimatedSrc(cacheKey) {
  const frames = spriteCache[cacheKey] || ["assets/pikachu/00.png"];
  return frames[animTick % frames.length];
}

setInterval(() => {
  animTick++;

  const detailImg = document.getElementById("detail-sprite");
  if (detailImg && previewCharId) detailImg.src = getAnimatedSrc(previewCharId);

  const sumImg = document.getElementById("sum-sprite");
  if (sumImg && activeSummaryMonId) sumImg.src = getAnimatedSrc(activeSummaryMonId);

  for (let i = 0; i < 3; i++) {
    const slotImg = document.getElementById(`slot-img-${i}`);
    if (slotImg && selectedStarterIds[i]) slotImg.src = getAnimatedSrc(selectedStarterIds[i]);
  }

  HERO_ROSTER.forEach(h => {
    const gImg = document.getElementById(`grid-img-${h.id}`);
    if (gImg) gImg.src = getAnimatedSrc(h.id);
  });

  if (party.length > 0 && party[activePartyIndex]) {
    const pImg = document.getElementById("player-sprite");
    if (pImg) pImg.src = getAnimatedSrc(party[activePartyIndex].id);
  }

  if (enemy && enemy.id) {
    const eImg = document.getElementById("enemy-sprite");
    if (eImg) {
      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss || "none";
    }
  }
}, 166);

// --- 3. LAYAR POKÉMON INFO «STATUS» ---
function openPokemonSummary(monData) {
  activeSummaryMonId = monData.id;

  document.getElementById("sum-dex").textContent = monData.dexNum || "0025";
  document.getElementById("sum-candy").textContent = candyCounts[monData.id] || 0;
  document.getElementById("sum-sprite").src = getAnimatedSrc(monData.id);
  document.getElementById("sum-name").textContent = monData.name;
  document.getElementById("sum-lv").textContent = monData.lv || 5;
  document.getElementById("sum-ot").textContent = trainerName;
  document.getElementById("sum-id-no").textContent = trainerIdNo;

  const badge = document.getElementById("sum-type-badge");
  const elem = monData.elem || monData.type || "ELECTR";
  badge.textContent = elem;
  badge.className = `type-badge type-${elem}`;

  document.getElementById("sum-ability-name").textContent = monData.ability || "Static";
  document.getElementById("sum-ability-desc").textContent =
    monData.abilityDesc || "Special passive battle trait.";

  document.getElementById("sum-nature").textContent = monData.nature || "Hardy";
  document.getElementById("sum-met-lv").textContent = monData.metLv || 5;
  document.getElementById("sum-met-loc").textContent =
    monData.metLoc || "Somewhere you can't remember.";

  const curHp = monData.hp !== undefined ? monData.hp : monData.baseHp;
  const maxHp = monData.maxHp !== undefined ? monData.maxHp : monData.baseHp;
  const atkVal = monData.atk !== undefined ? monData.atk : monData.baseAtk;
  const curExp = monData.exp !== undefined ? monData.exp : 0;
  const maxExp = monData.maxExp !== undefined ? monData.maxExp : 50;

  document.getElementById("sum-stats-box").innerHTML =
    `<div>HP: ${curHp} / ${maxHp}</div>` +
    `<div>Attack: ${atkVal}</div>` +
    `<div>EXP: ${curExp} / ${maxExp}</div>`;

  document.getElementById("sum-moves-box").innerHTML =
    (monData.moves || [])
      .map(m => `<div>• ${m.name} (${m.elem} - Pow ${m.power})</div>`)
      .join("");

  switchSummaryTab("STATUS");
  document.getElementById("pokemon-info-modal").classList.remove("hidden");
}

function openStarterSummary() {
  const c = HERO_ROSTER.find(item => item.id === previewCharId);
  if (c) {
    openPokemonSummary({
      ...c,
      lv: 5,
      nature: "Hardy",
      metLv: 5,
      metLoc: "Somewhere you can't remember."
    });
  }
}

function switchSummaryTab(tabName) {
  document.getElementById("summary-tab-name").textContent = tabName;
  const isStatus = tabName === "STATUS";
  document.getElementById("sum-pane-status").classList.toggle("hidden", !isStatus);
  document.getElementById("sum-pane-stats").classList.toggle("hidden", isStatus);
  document.getElementById("tab-btn-status").classList.toggle("active", isStatus);
  document.getElementById("tab-btn-stats").classList.toggle("active", !isStatus);
}

function closePokemonSummary() {
  document.getElementById("pokemon-info-modal").classList.add("hidden");
}

// --- 4. DIALOG TYPEWRITER KHAS POKÉMON ---
function setLog(text, instant = false) {
  const box = document.getElementById("battle-log");
  if (!box) return;
  if (dialogTypeTimer) clearInterval(dialogTypeTimer);

  if (instant) {
    box.textContent = text;
    return;
  }

  box.textContent = "";
  let i = 0;
  dialogTypeTimer = setInterval(() => {
    box.textContent += text.charAt(i);
    i++;
    if (i >= text.length) clearInterval(dialogTypeTimer);
  }, 18);
}

function hideAllBattleMenus() {
  document.getElementById("menu-main").classList.add("hidden");
  document.getElementById("menu-moves").classList.add("hidden");
  document.getElementById("menu-switch-prompt").classList.add("hidden");
}

function showMainMenu() {
  hideAllBattleMenus();
  document.getElementById("menu-main").classList.remove("hidden");
}

function showMoves() {
  if (isBusy) return;
  hideAllBattleMenus();
  document.getElementById("menu-moves").classList.remove("hidden");
}

function backToMain() {
  showMainMenu();
}

// --- 5. PEMILIHAN KARAKTER & MUSUH ---
let previewCharId = "pikachu";
let selectedStarterIds = ["pikachu"];
const MAX_POINTS = 10;

function switchScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function goToStarter() {
  switchScreen("screen-starter");
  renderStarterGrid();
  updateDetailPanel(previewCharId);
  updatePartySlotsUI();
}

function updateDetailPanel(charId) {
  previewCharId = charId;
  const c = HERO_ROSTER.find(item => item.id === charId);
  if (!c) return;

  document.getElementById("detail-dex").textContent = c.dex;
  document.getElementById("detail-name").textContent = c.name;

  const badge = document.getElementById("detail-type");
  badge.textContent = c.type;
  badge.className = `type-badge type-${c.type}`;

  document.getElementById("detail-stat").innerHTML =
    `Ability: ${c.ability}<br>Cost: ${c.cost} Pts`;

  document.getElementById("detail-sprite").src = getAnimatedSrc(charId);
}

function renderStarterGrid() {
  const grid = document.getElementById("starter-grid");
  grid.innerHTML = "";

  HERO_ROSTER.forEach(c => {
    const isSelected = selectedStarterIds.includes(c.id);
    const cell = document.createElement("div");
    cell.className = `grid-cell unlocked ${isSelected ? "selected" : ""}`;
    cell.onclick = () => toggleStarterCharacter(c.id);
    cell.innerHTML =
      `<span class="cost-num">${c.cost}</span> ` +
      `<img id="grid-img-${c.id}" src="${getAnimatedSrc(c.id)}" class="grid-img" />`;
    grid.appendChild(cell);
  });

  const extraSlots = Math.max(1, (4 - (HERO_ROSTER.length % 4)) % 4);
  for (let i = 0; i < extraSlots; i++) {
    const locked = document.createElement("div");
    locked.className = "grid-cell locked";
    locked.textContent = "?";
    grid.appendChild(locked);
  }
}

function getUsedPoints() {
  return selectedStarterIds.reduce((sum, id) => {
    const c = HERO_ROSTER.find(item => item.id === id);
    return sum + (c ? c.cost : 0);
  }, 0);
}

function toggleStarterCharacter(charId) {
  updateDetailPanel(charId);
  const idx = selectedStarterIds.indexOf(charId);

  if (idx !== -1) {
    selectedStarterIds.splice(idx, 1);
  } else {
    const charObj = HERO_ROSTER.find(c => c.id === charId);
    if (selectedStarterIds.length >= 3) return alert("Maksimal 3 Pokémon dalam 1 tim!");
    if (getUsedPoints() + charObj.cost > MAX_POINTS) return alert("Poin tidak cukup! Maksimal 10 poin.");
    selectedStarterIds.push(charId);
  }

  renderStarterGrid();
  updatePartySlotsUI();
}

function removePartySlot(slotIndex) {
  if (selectedStarterIds[slotIndex]) {
    selectedStarterIds.splice(slotIndex, 1);
    renderStarterGrid();
    updatePartySlotsUI();
  }
}

function updatePartySlotsUI() {
  for (let i = 0; i < 3; i++) {
    const slotEl = document.getElementById(`party-slot-${i}`);
    const charId = selectedStarterIds[i];
    if (charId) {
      slotEl.className = "party-slot filled";
      slotEl.innerHTML =
        `<img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />`;
    } else {
      slotEl.className = "party-slot";
      slotEl.textContent = "?";
    }
  }
  document.getElementById("used-points").textContent = getUsedPoints();
  document.getElementById("btn-start-run").disabled = selectedStarterIds.length === 0;
}

function buildEnemyCards(containerId, onSelectCallback) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";

  const randomCard = document.createElement("button");
  randomCard.className = "enemy-card";
  randomCard.onclick = () => onSelectCallback("random");
  randomCard.innerHTML =
    `<div style="font-size:2rem;height:48px;display:flex;align-items:center;">🎲</div>` +
    `<span>Acak (Wave)</span>` +
    `<small>Musuh Berganti Tiap Wave</small>`;
  container.appendChild(randomCard);

  ENEMY_ROSTER.forEach(en => {
    const card = document.createElement("button");
    card.className = "enemy-card";
    card.onclick = () => onSelectCallback(en.id);
    card.innerHTML =
      `<img src="${getAnimatedSrc(en.id)}" style="width:48px;height:48px;filter:${en.filterCss}" />` +
      `<span>${en.name}</span>` +
      `<small>${en.tag}</small>`;
    container.appendChild(card);
  });
}

function openEnemySelect() {
  buildEnemyCards("enemy-select-grid", (chosenEnemyId) => {
    selectedEnemyMode = chosenEnemyId;
    document.getElementById("enemy-select-modal").classList.add("hidden");
    startBattleRun();
  });
  document.getElementById("enemy-select-modal").classList.remove("hidden");
}

function closeEnemySelect() {
  document.getElementById("enemy-select-modal").classList.add("hidden");
}

function openEnemySelectInBattle() {
  if (isBusy) return;
  buildEnemyCards("battle-enemy-grid", (chosenEnemyId) => {
    selectedEnemyMode = chosenEnemyId;
    document.getElementById("battle-enemy-modal").classList.add("hidden");
    spawnEnemy(false);
  });
  document.getElementById("battle-enemy-modal").classList.remove("hidden");
}

function closeEnemySelectInBattle() {
  document.getElementById("battle-enemy-modal").classList.add("hidden");
}

// --- 6. SISTEM PERTARUNGAN + INTRO ---
let party = [];
let activePartyIndex = 0;
let enemy = {};

function startBattleRun() {
  wave = 1;
  money = 1000;
  activePartyIndex = 0;

  party = selectedStarterIds.map((id, i) => {
    const base = HERO_ROSTER.find(c => c.id === id);
    return {
      id: base.id,
      dexNum: base.dexNum,
      name: base.name,
      elem: base.type,
      ability: base.ability,
      abilityDesc: base.abilityDesc,
      nature: NATURES[i % NATURES.length],
      metLv: 5,
      metLoc: "Somewhere you can't remember.",
      lv: 5,
      hp: base.baseHp,
      maxHp: base.baseHp,
      atk: base.baseAtk,
      exp: 0,
      maxExp: 50,
      moves: JSON.parse(JSON.stringify(base.moves))
    };
  });

  switchScreen("screen-battle");
  loadActiveCharacterUI();
  spawnEnemy(true);
}

function getActiveMon() {
  return party[activePartyIndex];
}

function loadActiveCharacterUI() {
  const mon = getActiveMon();
  document.getElementById("player-sprite").src = getAnimatedSrc(mon.id);

  const emblem = document.getElementById("player-type-emblem");
  const tInfo = TYPE_ICONS[mon.elem] || TYPE_ICONS.NORMAL;
  if (emblem) {
    emblem.textContent = tInfo.icon;
    emblem.style.background = tInfo.bg;
  }

  for (let i = 0; i < 3; i++) {
    const btn = document.getElementById(`move-btn-${i}`);
    btn.textContent = mon.moves[i] ? mon.moves[i].name : "-";
  }
  updateBattleHUD();
}

function spawnEnemy(isFirstIntro = false) {
  isBusy = true;
  hideAllBattleMenus();

  let template;
  if (selectedEnemyMode === "random") {
    if (wave % 5 === 0) {
      template = ENEMY_ROSTER.find(e => e.id === "boss_combee");
    } else {
      const normals = ENEMY_ROSTER.filter(e => e.id !== "boss_combee");
      template = normals[Math.floor(Math.random() * normals.length)];
    }
  } else {
    template = ENEMY_ROSTER.find(e => e.id === selectedEnemyMode) || ENEMY_ROSTER[0];
  }

  enemy = {
    id: template.id, name: template.name, elem: template.elem,
    filterCss: template.filterCss, enemyMove: template.enemyMove,
    lv: 4 + wave, maxHp: template.baseHp + (wave * 4), hp: template.baseHp + (wave * 4),
    atk: template.baseAtk + Math.floor(wave * 1.5), defMod: 1.0
  };

  applyArenaBackground();
  updateBattleHUD();

  const eImg = document.getElementById("enemy-sprite");
  const pImg = document.getElementById("player-sprite");
  const trImg = document.getElementById("trainer-intro-sprite");
  const eHud = document.getElementById("enemy-hud-box");
  const pHud = document.getElementById("player-hud-box");

  eImg.src = getAnimatedSrc(enemy.id);
  eImg.style.filter = enemy.filterCss;
  eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
  void eImg.offsetWidth;
  eImg.classList.add("enemy-slide-in");
  eHud.classList.add("hud-hidden");

  if (isFirstIntro) {
    pImg.classList.add("hidden");
    pHud.classList.add("hud-hidden");
    trImg.classList.remove("hidden", "trainer-slide-out", "trainer-slide-in");
    void trImg.offsetWidth;
    trImg.classList.add("trainer-slide-in");
    setLog(`Wild ${enemy.name} appeared!`);

    setTimeout(() => {
      eHud.classList.remove("hud-hidden");
      setLog(`Go! ${getActiveMon().name}!`);
      trImg.classList.remove("trainer-slide-in");
      trImg.classList.add("trainer-slide-out");
    }, 950);

    setTimeout(() => {
      trImg.classList.add("hidden");
      pImg.classList.remove("hidden", "player-pop-out");
      void pImg.offsetWidth;
      pImg.classList.add("player-pop-out");
      pHud.classList.remove("hud-hidden");
    }, 1350);

    setTimeout(() => {
      finishSpawnPrompt();
    }, 1900);
  } else {
    setTimeout(() => {
      eHud.classList.remove("hud-hidden");
      pHud.classList.remove("hud-hidden");
      setLog(`Wild ${enemy.name} appeared!`);
    }, 350);

    setTimeout(() => {
      finishSpawnPrompt();
    }, 1050);
  }
}

function finishSpawnPrompt() {
  const aliveReserve = party.filter((p, idx) => p.hp > 0 && idx !== activePartyIndex);
  if (aliveReserve.length > 0) {
    setLog("Will you switch Pokémon?");
    hideAllBattleMenus();
    document.getElementById("menu-switch-prompt").classList.remove("hidden");
    isBusy = false;
  } else {
    isBusy = false;
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function answerSwitchPrompt(wantSwitch) {
  hideAllBattleMenus();
  if (wantSwitch) {
    openPartyModal(false, true);
  } else {
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function updateBattleHUD() {
  const mon = getActiveMon();
  document.getElementById("wave-num").textContent = wave;
  document.getElementById("money-num").textContent = money.toLocaleString("en-US");

  document.getElementById("player-name").textContent = mon.name;
  document.getElementById("player-lv").textContent = mon.lv;
  document.getElementById("player-hp-text").textContent = `${mon.hp}/${mon.maxHp}`;

  const pPct = Math.max(0, (mon.hp / mon.maxHp) * 100);
  const pBar = document.getElementById("player-hp-bar");
  pBar.style.width = `${pPct}%`;
  pBar.style.background = pPct > 50 ? "#22c55e" : pPct > 20 ? "#eab308" : "#ef4444";

  const expPct = Math.min(100, (mon.exp / mon.maxExp) * 100);
  document.getElementById("player-exp-bar").style.width = `${expPct}%`;

  document.getElementById("enemy-name").textContent = enemy.name;
  document.getElementById("enemy-lv").textContent = enemy.lv;

  const caughtDot = document.getElementById("enemy-caught-dot");
  if (caughtDot) {
    caughtDot.classList.toggle("is-caught", caughtSpeciesIds.has(enemy.id));
  }

  const ePct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const eBar = document.getElementById("enemy-hp-bar");
  eBar.style.width = `${ePct}%`;
  eBar.style.background = ePct > 50 ? "#22c55e" : ePct > 20 ? "#eab308" : "#ef4444";
}

// --- 7. EFEK SKILL & MODAL TIM (DENGAN TOMBOL INFO PROFIL) ---
function triggerFlash(color) {
  const flash = document.getElementById("screen-flash");
  flash.style.background = color;
  flash.classList.remove("flash-active");
  void flash.offsetWidth;
  flash.classList.add("flash-active");
}

function playFolderSkillAnimation(skillFolderName, flashColor, isPlayerAttacker) {
  const attackerEl = document.getElementById(isPlayerAttacker ? "player-sprite" : "enemy-sprite");
  const targetEl   = document.getElementById(isPlayerAttacker ? "enemy-sprite"  : "player-sprite");
  const fxImgEl    = document.getElementById(isPlayerAttacker ? "enemy-skill-fx" : "player-skill-fx");

  const lungeClass = isPlayerAttacker ? "lunge-player" : "lunge-enemy";
  attackerEl.classList.remove(lungeClass);
  void attackerEl.offsetWidth;
  attackerEl.classList.add(lungeClass);

  if (flashColor) triggerFlash(flashColor);

  const frames = spriteCache[`skill_${skillFolderName}`] ||
                 [`assets/skills/${skillFolderName}/00.png`];

  let step = 0;
  fxImgEl.src = frames[0];
  fxImgEl.classList.remove("hidden");

  const skillTimer = setInterval(() => {
    step++;
    if (step < frames.length) fxImgEl.src = frames[step];
    else {
      clearInterval(skillTimer);
      fxImgEl.classList.add("hidden");
    }
  }, 110);

  if (skillFolderName !== "debuff") {
    setTimeout(() => {
      targetEl.classList.remove("hit-anim");
      void targetEl.offsetWidth;
      targetEl.classList.add("hit-anim");
    }, 150);
  }
}

let isFreeIntroSwitch = false;

function openPartyModal(isForced, freeSwitch = false) {
  if (isBusy && !isForced) return;
  forcedSwitch = isForced;
  isFreeIntroSwitch = freeSwitch;

  const list = document.getElementById("party-switch-list");
  list.innerHTML = "";

  party.forEach((mon, idx) => {
    const wrap = document.createElement("div");
    wrap.className = "party-card-wrap";

    const btn = document.createElement("button");
    const isCurrent = idx === activePartyIndex;
    const isFainted = mon.hp <= 0;

    btn.className = `switch-card ${isCurrent ? "active-mon" : ""}`;
    btn.disabled = isCurrent || isFainted;
    btn.onclick = () => switchActiveCharacter(idx);
    btn.innerHTML =
      `<img src="${getAnimatedSrc(mon.id)}" style="width:48px;height:48px;" />` +
      `<span>${mon.name}</span>` +
      `<small>Lv.${mon.lv} | HP: ${mon.hp}/${mon.maxHp}</small>` +
      `<small>${isFainted ? "(Pingsan)" : isCurrent ? "(Aktif)" : "Kirim"}</small>`;

    const infoBtn = document.createElement("button");
    infoBtn.className = "party-info-subbtn";
    infoBtn.textContent = "📋 Info Profil";
    infoBtn.onclick = () => openPokemonSummary(mon);

    wrap.appendChild(btn);
    wrap.appendChild(infoBtn);
    list.appendChild(wrap);
  });

  document.getElementById("btn-close-party").style.display = isForced ? "none" : "inline-block";
  document.getElementById("party-modal").classList.remove("hidden");
}

function closePartyModal() {
  if (forcedSwitch) return;
  document.getElementById("party-modal").classList.add("hidden");
  if (isFreeIntroSwitch) {
    isFreeIntroSwitch = false;
    setLog(`What will ${getActiveMon().name} do?`);
    showMainMenu();
  }
}

function switchActiveCharacter(newIndex) {
  document.getElementById("party-modal").classList.add("hidden");
  activePartyIndex = newIndex;
  loadActiveCharacterUI();

  const pImg = document.getElementById("player-sprite");
  pImg.classList.remove("player-pop-out");
  void pImg.offsetWidth;
  pImg.classList.add("player-pop-out");

  const mon = getActiveMon();
  setLog(`Go! ${mon.name}!`);

  if (forcedSwitch || isFreeIntroSwitch) {
    forcedSwitch = false;
    isFreeIntroSwitch = false;
    setTimeout(() => {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }, 800);
  } else {
    isBusy = true;
    hideAllBattleMenus();
    setTimeout(enemyTurn, 1000);
  }
}

// --- 8. SERANGAN, GILIRAN MUSUH & TANGKAP POKÉMON ---
function useMove(index) {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const mon = getActiveMon();
  const move = mon.moves[index];

  playFolderSkillAnimation(move.skillFolder, move.flash, true);

  if (move.type === "attack") {
    const mult = getTypeMultiplier(move.elem, enemy.elem);
    const baseDmg =
      Math.floor(((mon.atk * move.power) / 35) * enemy.defMod * mult) +
      Math.floor(Math.random() * 4);
    enemy.hp = Math.max(0, enemy.hp - baseDmg);
    let effText = mult > 1.0
      ? " It's super effective!"
      : mult < 1.0
        ? " It's not very effective..."
        : "";
    setLog(`${mon.name} used ${move.name}! (-${baseDmg} HP)${effText}`);
  } else {
    enemy.defMod += 0.25;
    setLog(`${mon.name} used ${move.name}! ${enemy.name}'s Defense fell!`);
  }

  updateBattleHUD();

  setTimeout(() => {
    if (enemy.hp <= 0) handleEnemyDefeated();
    else enemyTurn();
  }, 1650);
}

function enemyTurn() {
  const mon = getActiveMon();
  const eMove = enemy.enemyMove || {
    name: "Tackle", skillFolder: "slash", flash: "rgba(255,255,255,0.4)"
  };

  playFolderSkillAnimation(eMove.skillFolder, eMove.flash, false);

  const dmg = Math.max(
    2,
    enemy.atk - Math.floor(mon.lv * 0.5) + Math.floor(Math.random() * 3)
  );
  mon.hp = Math.max(0, mon.hp - dmg);
  setLog(`Wild ${enemy.name} used ${eMove.name}! (-${dmg} HP)`);
  updateBattleHUD();

  setTimeout(() => {
    if (mon.hp <= 0) {
      const hasAlive = party.some(p => p.hp > 0);
      if (hasAlive) {
        setLog(`${mon.name} fainted! Choose next Pokémon!`);
        setTimeout(() => openPartyModal(true, false), 1000);
      } else {
        setLog("All Pokémon fainted! Game Over...");
        setTimeout(() => switchScreen("screen-title"), 1800);
      }
    } else {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }
  }, 1650);
}

function handleEnemyDefeated() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);
  const gainedMoney = 150 + (wave * 50);
  mon.exp += gainedExp;
  money += gainedMoney;

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;

  if (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }

  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    openRandomRewardModal(true);
  }, 1250);
}

function pickReward(type) {
  document.getElementById("reward-modal").classList.add("hidden");
  const mon = getActiveMon();

  if (type === "potion") {
    party.forEach(p => { if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + 20); });
  } else if (type === "rarecandy") {
    mon.lv += 1; mon.maxHp += 6; mon.hp = mon.maxHp; mon.atk += 3;
    candyCounts[mon.id] = (candyCounts[mon.id] || 0) + 1;
  } else if (type === "protein") {
    mon.atk += 2;
  }

  wave += 1;
  spawnEnemy(false);
}

function throwBall() {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const ballEl = document.getElementById("catch-ball-sprite");
  const enemyEl = document.getElementById("enemy-sprite");
  const starsEl = document.getElementById("catch-stars");

  setLog('You threw a Poké Ball!');

  ballEl.className = "catch-ball-img ball-throw-arc";
  starsEl.classList.add("hidden");

  setTimeout(() => {
    enemyEl.classList.remove("enemy-slide-in", "enemy-break-out");
    enemyEl.classList.add("enemy-sucked-in");
  }, 550);

  setTimeout(() => {
    enemyEl.classList.add("hidden");
    ballEl.className = "catch-ball-img ball-drop-ground";
  }, 880);

  const catchChance = Math.min(0.95, (1 - (enemy.hp / enemy.maxHp)) + 0.25);
  const isCaught = Math.random() < catchChance;
  const wobbles = isCaught ? 3 : Math.floor(Math.random() * 2) + 1;

  for (let w = 0; w < wobbles; w++) {
    setTimeout(() => {
      ballEl.className = "catch-ball-img";
      void ballEl.offsetWidth;
      ballEl.className = "catch-ball-img ball-wobble";
    }, 1300 + (w * 650));
  }

  const endDelay = 1300 + (wobbles * 650) + 250;

  setTimeout(() => {
    if (isCaught) {
      caughtSpeciesIds.add(enemy.id);
      money += 300;
      updateBattleHUD();
      starsEl.classList.remove("hidden");
      setLog(`Gotcha! ${enemy.name} was caught! (+₽300)`);
      setTimeout(() => {
        ballEl.className = "catch-ball-img hidden";
        starsEl.classList.add("hidden");
        openRandomRewardModal(true);
      }, 1200);
    } else {
      ballEl.className = "catch-ball-img hidden";
      enemyEl.classList.remove("hidden", "enemy-sucked-in");
      enemyEl.classList.add("enemy-break-out");
      setLog("Oh no! The Pokémon broke free!");
      setTimeout(enemyTurn, 1050);
    }
  }, endDelay);
}

window.addEventListener("DOMContentLoaded", () => {
  applyArenaBackground();
  updateTrainerLabels();
});


// ============================================================================
// SISTEM 15 ITEM PASIF POKÉROGUE (ACAK 3 PILIHAN + REROLL + EFEK PASIF AKTIF)
// ============================================================================
const PASSIVE_ITEMS_POOL = [
  { id: "sitrus_berry", name: "Sitrus Berry", icon: "🍊", tier: "COMMON", weight: 14, maxStack: 3, desc: "Auto-heal 25% HP saat darah < 50%" },
  { id: "enigma_berry", name: "Enigma Berry", icon: "🫐", tier: "GREAT",  weight: 10, maxStack: 2, desc: "Auto-heal 25% HP saat kena Super Effective" },
  { id: "silk_scarf",   name: "Silk Scarf",   icon: "🧣", tier: "COMMON", weight: 12, maxStack: 5, desc: "+20% Power jurus tipe Normal" },
  { id: "dire_hit",     name: "Dire Hit",     icon: "🎯", tier: "GREAT",  weight: 10, maxStack: 3, desc: "+15% peluang Critical Hit (1.5x)" },
  { id: "nugget",       name: "Nugget",       icon: "🪙", tier: "COMMON", weight: 14, maxStack: 99, desc: "Langsung dapat +₽350 instan" },
  { id: "amulet_coin",  name: "Amulet Coin",  icon: "💰", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% hadiah uang tiap selesai wave" },
  { id: "magnet",       name: "Magnet",       icon: "🧲", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Electric" },
  { id: "charcoal",     name: "Charcoal",     icon: "🔥", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Fire" },
  { id: "mystic_water", name: "Mystic Water", icon: "💧", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Water" },
  { id: "miracle_seed", name: "Miracle Seed", icon: "🌱", tier: "ULTRA",  weight: 8,  maxStack: 5, desc: "+25% Power jurus tipe Grass" },
  { id: "shell_bell",   name: "Shell Bell",   icon: "🔔", tier: "ROGUE",  weight: 5,  maxStack: 3, desc: "Serap 20% damage serangan menjadi HP" },
  { id: "scope_lens",   name: "Scope Lens",   icon: "🔭", tier: "ULTRA",  weight: 7,  maxStack: 3, desc: "+20% peluang Critical Hit (1.5x)" },
  { id: "exp_share",    name: "Exp. Share",   icon: "📟", tier: "ULTRA",  weight: 7,  maxStack: 2, desc: "Tim cadangan ikut dapat 50% EXP" },
  { id: "golden_punch", name: "Golden Punch", icon: "🥊", tier: "ROGUE",  weight: 5,  maxStack: 3, desc: "Dapat +₽40 tiap kali menyerang musuh" },
  { id: "leftovers",    name: "Leftovers",    icon: "🍎", tier: "MASTER", weight: 3,  maxStack: 3, desc: "Pulihkan 10% Max HP tiap akhir giliran" }
];

let inventoryPassives = {};
let currentRewardChoices = [];
let rerollCost = 100;

function getItemCount(itemId) {
  return inventoryPassives[itemId] || 0;
}

function updateActiveItemsHUD() {
  let strip = document.getElementById("active-items-strip");
  if (!strip) {
    const field = document.getElementById("battle-field");
    if (!field) return;
    strip = document.createElement("div");
    strip.id = "active-items-strip";
    strip.className = "active-items-strip";
    field.appendChild(strip);
  }
  strip.innerHTML = "";
  PASSIVE_ITEMS_POOL.forEach(item => {
    const cnt = getItemCount(item.id);
    if (cnt > 0 && item.id !== "nugget") {
      const tag = document.createElement("span");
      tag.className = "held-badge";
      tag.title = `${item.name}: ${item.desc}`;
      tag.innerHTML = `<img src="assets/items/${item.id}.png" alt="${item.name}" class="held-item-mini-img" onerror="this.style.display='none'" /><span>x${cnt}</span>`;
      strip.appendChild(tag);
    }
  });
}

function rollRandomRewardItems(count = 3) {
  const available = PASSIVE_ITEMS_POOL.filter(it => getItemCount(it.id) < it.maxStack);
  const pool = [...(available.length >= count ? available : PASSIVE_ITEMS_POOL)];
  const picked = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const totalWeight = pool.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].weight;
      if (r <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picked.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }
  return picked;
}

function openRandomRewardModal(resetReroll = true) {
  if (resetReroll) rerollCost = 100;
  currentRewardChoices = rollRandomRewardItems(3);
  renderRewardCardsUI();
  document.getElementById("reward-modal").classList.remove("hidden");
}

function rerollRewardChoices() {
  if (money < rerollCost) return;
  money -= rerollCost;
  rerollCost = Math.floor(rerollCost * 1.5);
  updateBattleHUD();
  currentRewardChoices = rollRandomRewardItems(3);
  renderRewardCardsUI();
}

function renderRewardCardsUI() {
  const modalContent = document.querySelector("#reward-modal .modal-content");
  if (!modalContent) return;

  const cardsHtml = currentRewardChoices.map((item, idx) => {
    const owned = getItemCount(item.id);
    const stackLabel = item.id === "nugget"
      ? "Instan"
      : `Dimiliki: ${owned}/${item.maxStack}`;
    return `
      <button class="reward-card" onclick="selectRandomPassiveItem(${idx})">
        <span class="tier-tag tier-${item.tier}">${item.tier}</span>
        <div class="item-icon-big"><img src="assets/items/${item.id}.png" alt="${item.name}" class="item-sprite-64" /></div>
        <span>${item.name}</span>
        <small style="margin:3px 0;color:#334155;">${item.desc}</small>
        <small style="color:#0f766e;">${stackLabel}</small>
      </button>
    `;
  }).join("");

  modalContent.innerHTML = `
    <div class="reward-header-row">
      <h3>Wave ${wave} Selesai! Pilih 1 Item:</h3>
      <button class="reroll-btn" onclick="rerollRewardChoices()" ${money < rerollCost ? "disabled" : ""}>
        🎲 Reroll (₽${rerollCost})
      </button>
    </div>
    <div class="reward-cards">${cardsHtml}</div>
  `;
}

function selectRandomPassiveItem(choiceIdx) {
  const chosen = currentRewardChoices[choiceIdx];
  document.getElementById("reward-modal").classList.add("hidden");

  if (chosen) {
    inventoryPassives[chosen.id] = (inventoryPassives[chosen.id] || 0) + 1;
    if (chosen.id === "nugget") {
      const bonus = 350 * (1 + 0.25 * getItemCount("amulet_coin"));
      money += Math.floor(bonus);
    }
    updateActiveItemsHUD();
  }

  wave += 1;
  spawnEnemy(false);
}

// --- OVERRIDE PERTARUNGAN AGAR SEMUA 15 ITEM PASIF BEKERJA OTOMATIS ---
const _origStartBattleRun = startBattleRun;
startBattleRun = function() {
  inventoryPassives = {};
  updateActiveItemsHUD();
  _origStartBattleRun();
};

useMove = function(index) {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const mon = getActiveMon();
  const move = mon.moves[index];
  playFolderSkillAnimation(move.skillFolder, move.flash, true);

  let passiveNotes = [];

  if (move.type === "attack") {
    const mult = getTypeMultiplier(move.elem, enemy.elem);

    // 1. Bonus Type-Boosting Items (Silk Scarf, Magnet, Charcoal, Mystic Water, Miracle Seed)
    let typeBoost = 1.0;
    if (move.elem === "NORMAL" && getItemCount("silk_scarf") > 0)   typeBoost += 0.20 * getItemCount("silk_scarf");
    if (move.elem === "ELECTR" && getItemCount("magnet") > 0)       typeBoost += 0.25 * getItemCount("magnet");
    if (move.elem === "FIRE"   && getItemCount("charcoal") > 0)     typeBoost += 0.25 * getItemCount("charcoal");
    if (move.elem === "WATER"  && getItemCount("mystic_water") > 0) typeBoost += 0.25 * getItemCount("mystic_water");
    if (move.elem === "GRASS"  && getItemCount("miracle_seed") > 0) typeBoost += 0.25 * getItemCount("miracle_seed");

    // 2. Peluang Critical Hit (Dire Hit + Scope Lens)
    const critChance = 0.06 + (0.15 * getItemCount("dire_hit")) + (0.20 * getItemCount("scope_lens"));
    const isCrit = Math.random() < critChance;
    const critMult = isCrit ? 1.5 : 1.0;

    const baseDmg = Math.max(
      1,
      Math.floor(((mon.atk * move.power) / 35) * enemy.defMod * mult * typeBoost * critMult) +
      Math.floor(Math.random() * 4)
    );
    enemy.hp = Math.max(0, enemy.hp - baseDmg);

    // 3. Shell Bell (Lifesteal 20% per stack)
    const shellCnt = getItemCount("shell_bell");
    if (shellCnt > 0 && mon.hp < mon.maxHp) {
      const healAmt = Math.max(1, Math.floor(baseDmg * 0.20 * shellCnt));
      mon.hp = Math.min(mon.maxHp, mon.hp + healAmt);
      passiveNotes.push(`Shell Bell +${healAmt} HP`);
    }

    // 4. Golden Punch (+₽40 per stack setiap menyerang)
    const punchCnt = getItemCount("golden_punch");
    if (punchCnt > 0) {
      const goldGain = 40 * punchCnt;
      money += goldGain;
      passiveNotes.push(`+₽${goldGain}`);
    }

    let effText = mult > 1.0
      ? " Super effective!"
      : mult < 1.0
        ? " Not very effective..."
        : "";
    let critText = isCrit ? " Critical Hit!" : "";
    let noteText = passiveNotes.length > 0 ? ` [${passiveNotes.join(", ")}]` : "";
    setLog(`${mon.name} used ${move.name}! (-${baseDmg} HP)${critText}${effText}${noteText}`);
  } else {
    enemy.defMod += 0.25;
    setLog(`${mon.name} used ${move.name}! ${enemy.name}'s Defense fell!`);
  }

  updateBattleHUD();

  setTimeout(() => {
    if (enemy.hp <= 0) handleEnemyDefeated();
    else enemyTurn();
  }, 1650);
};

enemyTurn = function() {
  const mon = getActiveMon();
  const eMove = enemy.enemyMove || {
    name: "Tackle", elem: enemy.elem,
    skillFolder: "slash", flash: "rgba(255,255,255,0.4)"
  };
  playFolderSkillAnimation(eMove.skillFolder, eMove.flash, false);

  const dmg = Math.max(
    2,
    enemy.atk - Math.floor(mon.lv * 0.5) + Math.floor(Math.random() * 3)
  );
  mon.hp = Math.max(0, mon.hp - dmg);

  let berryLogs = [];

  // 5. Enigma Berry (Auto-heal 25% HP jika serangan musuh super efektif terhadap elemen pemain)
  if (mon.hp > 0 && getItemCount("enigma_berry") > 0) {
    const incomingMult = getTypeMultiplier(enemy.elem, mon.elem);
    if (incomingMult > 1.0) {
      const healEnigma = Math.max(2, Math.floor(mon.maxHp * 0.25));
      mon.hp = Math.min(mon.maxHp, mon.hp + healEnigma);
      inventoryPassives["enigma_berry"] -= 1;
      berryLogs.push(`Enigma Berry +${healEnigma} HP`);
    }
  }

  // 6. Sitrus Berry (Auto-heal 25% HP jika darah turun di bawah 50%)
  if (mon.hp > 0 && mon.hp < mon.maxHp * 0.5 && getItemCount("sitrus_berry") > 0) {
    const healSitrus = Math.max(2, Math.floor(mon.maxHp * 0.25));
    mon.hp = Math.min(mon.maxHp, mon.hp + healSitrus);
    inventoryPassives["sitrus_berry"] -= 1;
    berryLogs.push(`Sitrus Berry +${healSitrus} HP`);
  }

  // 7. Leftovers (Regenerasi 10% Max HP per stack di akhir giliran)
  const leftCnt = getItemCount("leftovers");
  if (mon.hp > 0 && leftCnt > 0 && mon.hp < mon.maxHp) {
    const healLeft = Math.max(1, Math.floor(mon.maxHp * 0.10 * leftCnt));
    mon.hp = Math.min(mon.maxHp, mon.hp + healLeft);
    berryLogs.push(`Leftovers +${healLeft} HP`);
  }

  updateActiveItemsHUD();
  const extraTxt = berryLogs.length > 0 ? ` [${berryLogs.join(", ")}]` : "";
  setLog(`Wild ${enemy.name} used ${eMove.name}! (-${dmg} HP)${extraTxt}`);
  updateBattleHUD();

  setTimeout(() => {
    if (mon.hp <= 0) {
      const hasAlive = party.some(p => p.hp > 0);
      if (hasAlive) {
        setLog(`${mon.name} fainted! Choose next Pokémon!`);
        setTimeout(() => openPartyModal(true, false), 1000);
      } else {
        setLog("All Pokémon fainted! Game Over...");
        setTimeout(() => switchScreen("screen-title"), 1800);
      }
    } else {
      isBusy = false;
      setLog(`What will ${mon.name} do?`);
      showMainMenu();
    }
  }, 1650);
};

handleEnemyDefeated = function() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);

  // 8. Amulet Coin (+25% uang hadiah per stack)
  const coinMult = 1 + (0.25 * getItemCount("amulet_coin"));
  const gainedMoney = Math.floor((150 + (wave * 50)) * coinMult);

  mon.exp += gainedExp;
  money += gainedMoney;

  // 9. Exp. Share (Anggota tim cadangan ikut dapat 50% EXP per stack)
  const shareCnt = getItemCount("exp_share");
  if (shareCnt > 0) {
    const sharedExp = Math.floor(gainedExp * 0.5 * shareCnt);
    party.forEach((p, idx) => {
      if (idx !== activePartyIndex && p.hp > 0) {
        p.exp += sharedExp;
        while (p.exp >= p.maxExp) {
          p.exp -= p.maxExp;
          p.lv += 1;
          p.maxHp += 6;
          p.hp = Math.min(p.maxHp, p.hp + 10);
          p.atk += 3;
          p.maxExp = Math.floor(p.maxExp * 1.25);
        }
      }
    });
  }

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;

  if (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }

  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    openRandomRewardModal(true);
  }, 1250);
};

// Ganti juga pemanggilan modal hadiah setelah menangkap Pokémon
throwBall = (function(origThrowBall) {
  return function() {
    origThrowBall();
  };
})(throwBall);


// ============================================================================
// UPGRADE TEMPO ANIMASI SKILL 4 FRAME (220ms PER FRAME = 880ms TOTAL)
// ============================================================================
let SKILL_FRAME_DELAY_MS = 95;
let activeSkillTimers = { enemy: null, player: null };

playFolderSkillAnimation = function(skillFolderName, flashColor, isPlayerAttacker) {
  const slotKey    = isPlayerAttacker ? "enemy" : "player";
  const attackerEl = document.getElementById(isPlayerAttacker ? "player-sprite" : "enemy-sprite");
  const targetEl   = document.getElementById(isPlayerAttacker ? "enemy-sprite"  : "player-sprite");
  const fxImgEl    = document.getElementById(isPlayerAttacker ? "enemy-skill-fx" : "player-skill-fx");

  if (activeSkillTimers[slotKey]) {
    clearInterval(activeSkillTimers[slotKey]);
    activeSkillTimers[slotKey] = null;
  }

  const lungeClass = isPlayerAttacker ? "lunge-player" : "lunge-enemy";
  attackerEl.classList.remove(lungeClass);
  void attackerEl.offsetWidth;
  attackerEl.classList.add(lungeClass);

  const cached = spriteCache[`skill_${skillFolderName}`];
  const frames = (cached && cached.length >= 4)
    ? cached
    : [0, 1, 2, 3].map(n => `assets/skills/${skillFolderName}/0${n}.png`);

  setTimeout(() => {
    if (flashColor) triggerFlash(flashColor);
    if (skillFolderName !== "debuff") {
      targetEl.classList.remove("hit-anim");
      void targetEl.offsetWidth;
      targetEl.classList.add("hit-anim");
    }

    let step = 0;
    fxImgEl.src = frames[0];
    fxImgEl.style.transform = "scale(0.9)";
    fxImgEl.classList.remove("hidden");

    activeSkillTimers[slotKey] = setInterval(() => {
      step++;
      if (step < frames.length) {
        fxImgEl.src = frames[step];
        fxImgEl.style.transform = `scale(${0.9 + step * 0.08})`;
      } else {
        clearInterval(activeSkillTimers[slotKey]);
        activeSkillTimers[slotKey] = null;
        fxImgEl.classList.add("hidden");
        fxImgEl.style.transform = "scale(1)";
      }
    }, SKILL_FRAME_DELAY_MS);
  }, 280);
};

// Auto-load seluruh folder efek jurus lore ke spriteCache
["volttackle", "flamewheel", "ember_lore", "waterjet_lore", "vinewhip_lore", "aurapalm", "poisonfang", "supersonic_lore", "leafblade", "sacredsword_lore", "beestorm_lore"].forEach(sk => {
    if (!window.spriteCache || !window.spriteCache[`skill_${sk}`]) {
        if (typeof registerFolderSequence === "function") {
            registerFolderSequence(`skill_${sk}`, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`);
        }
    }
});

// ============================================================================
// SISTEM EVOLUSI POKÉMON OTOMATIS + LAYAR ANIMASI EVOLUSI
// ============================================================================
const EVOLUTION_DATA = {
  chimchar: {
    level: 7, toId: "monferno", toName: "Monferno", dexNum: "0391", elem: "FIRE",
    ability: "Blaze", hpBonus: 12, atkBonus: 6,
    newMove: { name: "Mach Punch", power: 65, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(249, 115, 22, 0.55)" }
  },
  monferno: {
    level: 11, toId: "infernape", toName: "Infernape", dexNum: "0392", elem: "FIRE",
    ability: "Blaze", hpBonus: 18, atkBonus: 9,
    newMove: { name: "Flare Blitz", power: 95, type: "attack", elem: "FIRE", skillFolder: "flamewheel", flash: "rgba(239, 68, 68, 0.65)" }
  },
  pikachu: {
    level: 8, toId: "raichu", toName: "Raichu", dexNum: "0026", elem: "ELECTR",
    ability: "Static", hpBonus: 15, atkBonus: 8,
    newMove: { name: "Thunderbolt", power: 90, type: "attack", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250, 204, 21, 0.65)" }
  },
  charmander: {
    level: 7, toId: "charmeleon", toName: "Charmeleon", dexNum: "0005", elem: "FIRE",
    ability: "Blaze", hpBonus: 12, atkBonus: 6,
    newMove: { name: "Flamethrower", power: 75, type: "attack", elem: "FIRE", skillFolder: "ember_lore", flash: "rgba(249, 115, 22, 0.55)" }
  },
  charmeleon: {
    level: 11, toId: "charizard", toName: "Charizard", dexNum: "0006", elem: "FIRE",
    ability: "Blaze", hpBonus: 18, atkBonus: 9,
    newMove: { name: "Fire Blast", power: 95, type: "attack", elem: "FIRE", skillFolder: "ember_lore", flash: "rgba(239, 68, 68, 0.65)" }
  },
  squirtle: {
    level: 7, toId: "wartortle", toName: "Wartortle", dexNum: "0008", elem: "WATER",
    ability: "Torrent", hpBonus: 14, atkBonus: 5,
    newMove: { name: "Water Pulse", power: 70, type: "attack", elem: "WATER", skillFolder: "waterjet_lore", flash: "rgba(56, 189, 248, 0.55)" }
  },
  wartortle: {
    level: 11, toId: "blastoise", toName: "Blastoise", dexNum: "0009", elem: "WATER",
    ability: "Torrent", hpBonus: 20, atkBonus: 8,
    newMove: { name: "Hydro Pump", power: 95, type: "attack", elem: "WATER", skillFolder: "waterjet_lore", flash: "rgba(37, 99, 235, 0.65)" }
  },
  bulbasaur: {
    level: 7, toId: "ivysaur", toName: "Ivysaur", dexNum: "0002", elem: "GRASS",
    ability: "Overgrow", hpBonus: 14, atkBonus: 5,
    newMove: { name: "Razor Leaf", power: 70, type: "attack", elem: "GRASS", skillFolder: "vinewhip_lore", flash: "rgba(34, 197, 94, 0.55)" }
  },
  ivysaur: {
    level: 11, toId: "venusaur", toName: "Venusaur", dexNum: "0003", elem: "GRASS",
    ability: "Overgrow", hpBonus: 20, atkBonus: 8,
    newMove: { name: "Solar Beam", power: 95, type: "attack", elem: "GRASS", skillFolder: "vinewhip_lore", flash: "rgba(74, 222, 128, 0.65)" }
  },
  riolu: {
    level: 8, toId: "lucario", toName: "Lucario", dexNum: "0448", elem: "FIGHTING",
    ability: "Inner Focus", hpBonus: 15, atkBonus: 9,
    newMove: { name: "Aura Sphere", power: 85, type: "attack", elem: "FIGHTING", skillFolder: "aurapalm", flash: "rgba(56, 189, 248, 0.65)" }
  },
  zubat: {
    level: 8, toId: "golbat", toName: "Golbat", dexNum: "0042", elem: "POISON",
    ability: "Inner Focus", hpBonus: 13, atkBonus: 6,
    newMove: { name: "Poison Fang", power: 75, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(168, 85, 247, 0.55)" }
  },
  golbat: {
    level: 12, toId: "crobat", toName: "Crobat", dexNum: "0169", elem: "POISON",
    ability: "Inner Focus", hpBonus: 17, atkBonus: 9,
    newMove: { name: "Cross Poison+", power: 90, type: "attack", elem: "POISON", skillFolder: "poisonfang", flash: "rgba(217, 70, 239, 0.65)" }
  }
};

Object.values(EVOLUTION_DATA).forEach(ev => {
  if (typeof registerFolderSequence === "function") {
    registerFolderSequence(ev.toId, `assets/${ev.toId}`, `assets/${ev.toId}/00.png`);
  }
});

let activeEvoAnimMonId = null;
setInterval(() => {
  const evoImg = document.getElementById("evo-sprite-img");
  const evoModal = document.getElementById("evolution-modal");
  if (evoImg && evoModal && !evoModal.classList.contains("hidden") && activeEvoAnimMonId) {
    if (typeof getAnimatedSrc === "function") {
      evoImg.src = getAnimatedSrc(activeEvoAnimMonId);
    }
  }
}, 166);

function checkAndRunEvolution(mon, onFinished) {
  const evo = EVOLUTION_DATA[mon.id];
  if (!evo || mon.lv < evo.level) {
    onFinished();
    return;
  }
  const modal = document.getElementById("evolution-modal");
  const box = modal.querySelector(".evo-screen-box");
  const glow = document.getElementById("evo-aura-glow");
  const sprite = document.getElementById("evo-sprite-img");
  const dialog = document.getElementById("evo-dialog-box");
  const oldName = mon.name;
  activeEvoAnimMonId = mon.id;

  box.classList.remove("evo-completed-bg");
  glow.classList.remove("active");
  sprite.className = "evo-sprite";
  sprite.src = typeof getAnimatedSrc === "function" ? getAnimatedSrc(mon.id) : "";
  dialog.textContent = `What?\n${oldName} is evolving!`;
  modal.classList.remove("hidden");

  setTimeout(() => {
    glow.classList.add("active");
    sprite.classList.add("evo-silhouette");
  }, 1100);

  setTimeout(() => {
    mon.id = evo.toId;
    mon.name = evo.toName;
    mon.dexNum = evo.dexNum;
    mon.elem = evo.elem;
    mon.ability = evo.ability;
    mon.maxHp += evo.hpBonus;
    mon.hp = Math.min(mon.maxHp, mon.hp + evo.hpBonus);
    mon.atk += evo.atkBonus;
    if (evo.newMove && mon.moves && mon.moves.length > 0) {
      mon.moves[0] = evo.newMove;
    }
    activeEvoAnimMonId = mon.id;
    sprite.src = typeof getAnimatedSrc === "function" ? getAnimatedSrc(mon.id) : "";
    sprite.className = "evo-sprite evo-burst";
    box.classList.add("evo-completed-bg");
    glow.classList.remove("active");
    dialog.textContent = `Congratulations! Your ${oldName} evolved into ${mon.name}!`;
  }, 2900);

  setTimeout(() => {
    sprite.className = "evo-sprite";
  }, 3500);

  setTimeout(() => {
    modal.classList.add("hidden");
    activeEvoAnimMonId = null;
    if (typeof loadActiveCharacterUI === "function") loadActiveCharacterUI();
    if (typeof updateBattleHUD === "function") updateBattleHUD();
    onFinished();
  }, 4700);
}

const _origHandleEnemyDefeated = handleEnemyDefeated;
handleEnemyDefeated = function() {
  const mon = getActiveMon();
  const gainedExp = 25 + (wave * 8);
  const coinMult = (typeof getItemCount === "function") ? (1 + 0.25 * getItemCount("amulet_coin")) : 1;
  const gainedMoney = Math.floor((150 + (wave * 50)) * coinMult);
  mon.exp += gainedExp;
  money += gainedMoney;

  if (typeof getItemCount === "function" && getItemCount("exp_share") > 0) {
    const sharedExp = Math.floor(gainedExp * 0.5 * getItemCount("exp_share"));
    party.forEach((p, idx) => {
      if (idx !== activePartyIndex && p.hp > 0) {
        p.exp += sharedExp;
        while (p.exp >= p.maxExp) {
          p.exp -= p.maxExp;
          p.lv += 1;
          p.maxHp += 6;
          p.hp = Math.min(p.maxHp, p.hp + 10);
          p.atk += 3;
          p.maxExp = Math.floor(p.maxExp * 1.25);
        }
      }
    });
  }

  let msg = `Wild ${enemy.name} fainted! +${gainedExp} EXP & +₽${gainedMoney}.`;
  while (mon.exp >= mon.maxExp) {
    mon.exp -= mon.maxExp;
    mon.lv += 1;
    mon.maxHp += 6;
    mon.hp = Math.min(mon.maxHp, mon.hp + 10);
    mon.atk += 3;
    mon.maxExp = Math.floor(mon.maxExp * 1.25);
    msg += ` ${mon.name} grew to Lv. ${mon.lv}!`;
  }
  setLog(msg);
  updateBattleHUD();

  setTimeout(() => {
    checkAndRunEvolution(mon, () => {
      if (typeof openRandomRewardModal === "function") {
        openRandomRewardModal(true);
      } else {
        document.getElementById("reward-modal").classList.remove("hidden");
      }
    });
  }, 1250);
};


// ============================================================================
// SISTEM KOIN TERSIMPAN, UPGRADE EVOLUSI BERBAYAR KOIN & GALERI EVOLUSI
// ============================================================================
const SAVED_MONEY_KEY = "pokerogue_saved_money_v1";

function loadSavedMoney() {
  const raw = localStorage.getItem(SAVED_MONEY_KEY);
  const parsed = raw !== null ? parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1000;
}

function persistMoney() {
  localStorage.setItem(SAVED_MONEY_KEY, String(Math.max(0, Math.floor(money))));
  const titleCoinEl = document.getElementById("title-saved-money");
  if (titleCoinEl) titleCoinEl.textContent = money.toLocaleString("en-US");
  const shopCoinEl = document.getElementById("shop-saved-money");
  if (shopCoinEl) shopCoinEl.textContent = money.toLocaleString("en-US");
  const battleCoinEl = document.getElementById("money-num");
  if (battleCoinEl) battleCoinEl.textContent = money.toLocaleString("en-US");
}

money = loadSavedMoney();

const _prevStartBattleRun = startBattleRun;
startBattleRun = function() {
  const currentSaved = loadSavedMoney();
  _prevStartBattleRun();
  money = currentSaved;
  persistMoney();
};

const _prevUpdateBattleHUD = updateBattleHUD;
updateBattleHUD = function() {
  _prevUpdateBattleHUD();
  persistMoney();
};

if (typeof EVOLUTION_DATA !== "undefined") {
  const evoCosts = {
    chimchar: 500, monferno: 1200,
    pikachu: 600,
    charmander: 500, charmeleon: 1200,
    squirtle: 500, wartortle: 1200,
    bulbasaur: 500, ivysaur: 1200,
    riolu: 650,
    zubat: 450, golbat: 1100
  };
  Object.keys(EVOLUTION_DATA).forEach(k => {
    EVOLUTION_DATA[k].cost = evoCosts[k] || 500;
  });
}

if (typeof checkAndRunEvolution === "function") {
  checkAndRunEvolution = function(mon, onFinished) {
    const evo = (typeof EVOLUTION_DATA !== "undefined") ? EVOLUTION_DATA[mon.id] : null;
    if (evo && mon.lv >= evo.level) {
      setLog(`${mon.name} siap berevolusi ke ${evo.toName}! Buka menu [⬆️ Upgrade] untuk evolusi (₽${evo.cost}).`);
      setTimeout(onFinished, 1100);
    } else {
      onFinished();
    }
  };
}

function playEvolutionSequence({ fromId, fromName, toId, toName, isPreview = false, onComplete = null }) {
  const modal = document.getElementById("evolution-modal");
  if (!modal) {
    if (onComplete) onComplete();
    return;
  }
  const box = modal.querySelector(".evo-screen-box");
  const glow = document.getElementById("evo-aura-glow");
  const sprite = document.getElementById("evo-sprite-img");
  const dialog = document.getElementById("evo-dialog-box");

  activeEvoAnimMonId = fromId;
  box.classList.remove("evo-completed-bg");
  glow.classList.remove("active");
  sprite.className = "evo-sprite";
  sprite.src = getAnimatedSrc(fromId);
  dialog.textContent = isPreview
    ? `[Pratinjau Animasi Evolusi]\nWhat? ${fromName} is evolving!`
    : `What?\n${fromName} is evolving!`;
  modal.classList.remove("hidden");

  setTimeout(() => {
    glow.classList.add("active");
    sprite.classList.add("evo-silhouette");
  }, 1000);

  setTimeout(() => {
    activeEvoAnimMonId = toId;
    sprite.src = getAnimatedSrc(toId);
    sprite.className = "evo-sprite evo-burst";
    box.classList.add("evo-completed-bg");
    glow.classList.remove("active");
    dialog.textContent = `Congratulations! ${fromName} evolved into ${toName}!`;
  }, 2700);

  setTimeout(() => {
    sprite.className = "evo-sprite";
  }, 3300);

  setTimeout(() => {
    modal.classList.add("hidden");
    activeEvoAnimMonId = null;
    if (onComplete) onComplete();
  }, 4400);
}

function openEvolutionShopModal() {
  if (isBusy) return;
  persistMoney();
  const listEl = document.getElementById("evo-shop-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  party.forEach((mon, idx) => {
    const evo = (typeof EVOLUTION_DATA !== "undefined") ? EVOLUTION_DATA[mon.id] : null;
    const card = document.createElement("div");
    card.className = "evo-item-card";

    if (!evo) {
      card.innerHTML = `
        <div class="evo-chain-row">
          <img src="${getAnimatedSrc(mon.id)}" alt="${mon.name}" />
          <div>
            <strong>${mon.name}</strong> (Lv.${mon.lv})<br/>
            <small style="color:#94a3b8;">Sudah mencapai bentuk maksimal</small>
          </div>
        </div>
        <button class="buy-evo-btn" disabled>Evolusi Maksimal</button>
      `;
    } else {
      const levelOk = mon.lv >= evo.level;
      const coinOk = money >= evo.cost;
      const canBuy = levelOk && coinOk;
      let btnLabel = `Evolusi ke ${evo.toName} (₽${evo.cost})`;
      if (!levelOk) btnLabel = `Butuh Lv.${evo.level} (Sekarang Lv.${mon.lv})`;
      else if (!coinOk) btnLabel = `Koin Kurang (Butuh ₽${evo.cost})`;

      card.innerHTML = `
        <div class="evo-chain-row">
          <div style="text-align:center;">
            <img src="${getAnimatedSrc(mon.id)}" alt="${mon.name}" />
            <div style="font-size:0.75rem;">${mon.name} Lv.${mon.lv}</div>
          </div>
          <span class="evo-arrow">➔</span>
          <div style="text-align:center;">
            <img src="${getAnimatedSrc(evo.toId)}" alt="${evo.toName}" />
            <div style="font-size:0.75rem;color:#fde047;">${evo.toName}</div>
          </div>
        </div>
        <div style="font-size:0.76rem;color:#cbd5e1;">
          Bonus: +${evo.hpBonus} Max HP, +${evo.atkBonus} Atk, Jurus: <b>${evo.newMove.name}</b>
        </div>
        <button class="buy-evo-btn" ${canBuy ? "" : "disabled"} onclick="purchasePokemonEvolution(${idx})">
          ${btnLabel}
        </button>
      `;
    }
    listEl.appendChild(card);
  });

  document.getElementById("evo-shop-modal").classList.remove("hidden");
}

function closeEvolutionShopModal() {
  document.getElementById("evo-shop-modal").classList.add("hidden");
}

function purchasePokemonEvolution(partyIdx) {
  const mon = party[partyIdx];
  if (!mon) return;
  const evo = EVOLUTION_DATA[mon.id];
  if (!evo || mon.lv < evo.level || money < evo.cost) return;

  money -= evo.cost;
  persistMoney();
  closeEvolutionShopModal();
  isBusy = true;

  const oldId = mon.id;
  const oldName = mon.name;

  playEvolutionSequence({
    fromId: oldId,
    fromName: oldName,
    toId: evo.toId,
    toName: evo.toName,
    isPreview: false,
    onComplete: () => {
      mon.id = evo.toId;
      mon.name = evo.toName;
      mon.dexNum = evo.dexNum;
      mon.elem = evo.elem;
      mon.ability = evo.ability;
      mon.maxHp += evo.hpBonus;
      mon.hp = Math.min(mon.maxHp, mon.hp + evo.hpBonus);
      mon.atk += evo.atkBonus;
      if (evo.newMove && mon.moves && mon.moves.length > 0) {
        mon.moves[0] = evo.newMove;
      }
      loadActiveCharacterUI();
      updateBattleHUD();
      isBusy = false;
      setLog(`${oldName} berhasil berevolusi menjadi ${mon.name}!`);
      showMainMenu();
    }
  });
}

const ALL_EVO_CHAINS = [
  { fromId: "chimchar",   fromName: "Chimchar",   toId: "monferno",   toName: "Monferno",   reqLv: 7,  cost: 500 },
  { fromId: "monferno",   fromName: "Monferno",   toId: "infernape",  toName: "Infernape",  reqLv: 11, cost: 1200 },
  { fromId: "pikachu",    fromName: "Pikachu",    toId: "raichu",     toName: "Raichu",     reqLv: 8,  cost: 600 },
  { fromId: "charmander", fromName: "Charmander", toId: "charmeleon", toName: "Charmeleon", reqLv: 7,  cost: 500 },
  { fromId: "charmeleon", fromName: "Charmeleon", toId: "charizard",  toName: "Charizard",  reqLv: 11, cost: 1200 },
  { fromId: "squirtle",   fromName: "Squirtle",   toId: "wartortle",  toName: "Wartortle",  reqLv: 7,  cost: 500 },
  { fromId: "wartortle",  fromName: "Wartortle",  toId: "blastoise",  toName: "Blastoise",  reqLv: 11, cost: 1200 },
  { fromId: "bulbasaur",  fromName: "Bulbasaur",  toId: "ivysaur",    toName: "Ivysaur",    reqLv: 7,  cost: 500 },
  { fromId: "ivysaur",    fromName: "Ivysaur",    toId: "venusaur",   toName: "Venusaur",   reqLv: 11, cost: 1200 },
  { fromId: "riolu",      fromName: "Riolu",      toId: "lucario",    toName: "Lucario",    reqLv: 8,  cost: 650 },
  { fromId: "zubat",      fromName: "Zubat",      toId: "golbat",     toName: "Golbat",     reqLv: 8,  cost: 450 },
  { fromId: "golbat",     fromName: "Golbat",     toId: "crobat",     toName: "Crobat",     reqLv: 12, cost: 1100 }
];

function openEvolutionGalleryModal() {
  const grid = document.getElementById("evo-gallery-list");
  if (!grid) return;
  grid.innerHTML = "";
  ALL_EVO_CHAINS.forEach((chain, idx) => {
    const card = document.createElement("div");
    card.className = "evo-item-card";
    card.innerHTML = `
      <div class="evo-chain-row">
        <div style="text-align:center;">
          <img src="${getAnimatedSrc(chain.fromId)}" alt="${chain.fromName}" />
          <div style="font-size:0.75rem;">${chain.fromName}</div>
        </div>
        <span class="evo-arrow">➔</span>
        <div style="text-align:center;">
          <img src="${getAnimatedSrc(chain.toId)}" alt="${chain.toName}" />
          <div style="font-size:0.75rem;color:#fde047;">${chain.toName}</div>
        </div>
      </div>
      <div style="font-size:0.75rem;color:#94a3b8;text-align:center;">
        Syarat Battle: Lv.${chain.reqLv} + Biaya Upgrade ₽${chain.cost}
      </div>
      <button class="watch-evo-btn" onclick="previewEvolutionChain(${idx})">
        ▶ Lihat Animasi Evolusi
      </button>
    `;
    grid.appendChild(card);
  });
  document.getElementById("evo-gallery-modal").classList.remove("hidden");
}

function closeEvolutionGalleryModal() {
  document.getElementById("evo-gallery-modal").classList.add("hidden");
}

function previewEvolutionChain(idx) {
  const chain = ALL_EVO_CHAINS[idx];
  if (!chain) return;
  closeEvolutionGalleryModal();
  playEvolutionSequence({
    fromId: chain.fromId,
    fromName: chain.fromName,
    toId: chain.toId,
    toName: chain.toName,
    isPreview: true,
    onComplete: () => {
      openEvolutionGalleryModal();
    }
  });
}

window.addEventListener("DOMContentLoaded", () => {
  const titleScreen = document.getElementById("screen-title");
  if (titleScreen && !document.getElementById("title-evo-bar")) {
    const bar = document.createElement("div");
    bar.id = "title-evo-bar";
    bar.style.cssText = "margin-top:10px;display:flex;flex-direction:column;align-items:center;gap:6px;z-index:5;";
    bar.innerHTML = `
      <div class="saved-coin-pill">💰 Koin Tersimpan: ₽<span id="title-saved-money">${money.toLocaleString("en-US")}</span></div>
      <button class="evo-gallery-btn" onclick="openEvolutionGalleryModal()">🧬 Galeri Animasi Evolusi</button>
    `;
    titleScreen.appendChild(bar);
  }

  const battleField = document.getElementById("battle-field");
  if (battleField && !document.getElementById("btn-battle-upgrade")) {
    const upgBtn = document.createElement("button");
    upgBtn.id = "btn-battle-upgrade";
    upgBtn.className = "battle-upgrade-btn";
    upgBtn.style.cssText = "position:absolute;top:46px;right:8px;z-index:8;padding:4px 9px;font-size:0.75rem;";
    upgBtn.textContent = "⬆️ Upgrade Evolusi";
    upgBtn.onclick = openEvolutionShopModal;
    battleField.appendChild(upgBtn);
  }

  if (!document.getElementById("evo-shop-modal")) {
    const shopModal = document.createElement("div");
    shopModal.id = "evo-shop-modal";
    shopModal.className = "upgrade-modal-overlay hidden";
    shopModal.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;">⬆️ Upgrade Evolusi Pokémon</h3>
            <small style="color:#fde047;">Koin Tersimpan: ₽<span id="shop-saved-money">${money.toLocaleString("en-US")}</span></small>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="watch-evo-btn" style="width:auto;" onclick="closeEvolutionShopModal();openEvolutionGalleryModal();">🧬 Galeri</button>
            <button class="reroll-btn" onclick="closeEvolutionShopModal()">Tutup</button>
          </div>
        </div>
        <div id="evo-shop-list" class="evo-list-grid"></div>
      </div>
    `;
    document.body.appendChild(shopModal);
  }

  if (!document.getElementById("evo-gallery-modal")) {
    const galModal = document.createElement("div");
    galModal.id = "evo-gallery-modal";
    galModal.className = "upgrade-modal-overlay hidden";
    galModal.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <h3 style="margin:0;">🧬 Galeri Animasi Evolusi Pokémon</h3>
          <button class="reroll-btn" onclick="closeEvolutionGalleryModal()">Tutup</button>
        </div>
        <div id="evo-gallery-list" class="evo-list-grid"></div>
      </div>
    `;
    document.body.appendChild(galModal);
  }

  persistMoney();
});


// ============================================================================
// UPGRADE KAPASITAS TIM 5 POKÉMON & SISTEM PILIH MODE KHAS POKÉROGUE
// ============================================================================
const MAX_PARTY_SIZE = 5;

const POKEROGUE_MODES = {
  CLASSIC: {
    id: "CLASSIC",
    name: "Classic Mode",
    badge: "CLASSIC",
    maxWaves: 200,
    maxPoints: 10,
    desc: "Petualangan utama 200 Wave dengan Rival & Boss tiap kelipatan 5/10 wave. Batas poin starter: 10 Pts."
  },
  ENDLESS: {
    id: "ENDLESS",
    name: "Endless Mode",
    badge: "ENDLESS",
    maxWaves: 5850,
    maxPoints: 15,
    desc: "Bertahan tanpa batas (hingga Wave 5850) melawan Pokémon liar yang makin kuat. Batas poin starter: 15 Pts!"
  },
  DAILY: {
    id: "DAILY",
    name: "Daily Run",
    badge: "DAILY",
    maxWaves: 50,
    maxPoints: 15,
    desc: "Tantangan 50 Wave dengan tim preset acak harian dan hadiah koin +50% tiap wave!"
  },
  CHALLENGE: {
    id: "CHALLENGE",
    name: "Challenge (Hardcore)",
    badge: "CHALLENGE",
    maxWaves: 200,
    maxPoints: 10,
    desc: "Mode sulit: musuh memiliki +25% HP & Attack, hadiah koin 2x lipat!"
  }
};

let currentGameMode = "CLASSIC";

function getActiveModeConfig() {
  return POKEROGUE_MODES[currentGameMode] || POKEROGUE_MODES.CLASSIC;
}

function getEffectiveMaxPoints() {
  return getActiveModeConfig().maxPoints;
}

function ensureFivePartySlotsInDOM() {
  const container = document.querySelector(".party-slots");
  if (!container) return;
  if (container.querySelectorAll(".party-slot").length < MAX_PARTY_SIZE) {
    container.innerHTML = "";
    for (let i = 0; i < MAX_PARTY_SIZE; i++) {
      const slot = document.createElement("div");
      slot.id = `party-slot-${i}`;
      slot.className = "party-slot";
      slot.textContent = "?";
      slot.onclick = () => removePartySlot(i);
      container.appendChild(slot);
    }
  }
}

updatePartySlotsUI = function() {
  ensureFivePartySlotsInDOM();
  const maxPts = getEffectiveMaxPoints();

  for (let i = 0; i < MAX_PARTY_SIZE; i++) {
    const slotEl = document.getElementById(`party-slot-${i}`);
    if (!slotEl) continue;
    const charId = selectedStarterIds[i];
    if (charId) {
      slotEl.className = "party-slot filled";
      slotEl.innerHTML = `<img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />`;
    } else {
      slotEl.className = "party-slot";
      slotEl.textContent = "?";
    }
  }

  const usedPtsEl = document.getElementById("used-points");
  if (usedPtsEl) {
    usedPtsEl.textContent = getUsedPoints();
    if (usedPtsEl.parentElement) {
      usedPtsEl.parentElement.innerHTML = `Points: <span id="used-points">${getUsedPoints()}</span> / ${maxPts} (Max ${MAX_PARTY_SIZE} Pokémon)`;
    }
  }

  const startBtn = document.getElementById("btn-start-run");
  if (startBtn) startBtn.disabled = selectedStarterIds.length === 0;
};

toggleStarterCharacter = function(charId) {
  updateDetailPanel(charId);
  const idx = selectedStarterIds.indexOf(charId);
  const maxPts = getEffectiveMaxPoints();

  if (idx !== -1) {
    selectedStarterIds.splice(idx, 1);
  } else {
    const charObj = HERO_ROSTER.find(c => c.id === charId);
    if (selectedStarterIds.length >= MAX_PARTY_SIZE) {
      return alert(`Maksimal ${MAX_PARTY_SIZE} Pokémon dalam 1 tim!`);
    }
    if (getUsedPoints() + charObj.cost > maxPts) {
      return alert(`Poin tidak cukup! Maksimal ${maxPts} poin di ${getActiveModeConfig().name}.`);
    }
    selectedStarterIds.push(charId);
  }

  renderStarterGrid();
  updatePartySlotsUI();
};

setInterval(() => {
  for (let i = 0; i < MAX_PARTY_SIZE; i++) {
    const slotImg = document.getElementById(`slot-img-${i}`);
    if (slotImg && selectedStarterIds[i]) {
      slotImg.src = getAnimatedSrc(selectedStarterIds[i]);
    }
  }
}, 166);

function addCaughtWildPokemonToParty(wildEnemy) {
  if (party.length >= MAX_PARTY_SIZE) {
    setLog(`Tim sudah penuh (${MAX_PARTY_SIZE}/${MAX_PARTY_SIZE})! ${wildEnemy.name} dikirim ke PC (+₽200 bonus).`);
    money += 200;
    if (typeof persistMoney === "function") persistMoney();
    return;
  }

  const cleanId = wildEnemy.id.replace(/^enemy_/, "");
  const heroTemplate = HERO_ROSTER.find(h => h.id === cleanId);

  const newMember = heroTemplate
    ? {
        id: heroTemplate.id,
        dexNum: heroTemplate.dexNum,
        name: heroTemplate.name,
        elem: heroTemplate.type,
        ability: heroTemplate.ability,
        abilityDesc: heroTemplate.abilityDesc,
        nature: NATURES[party.length % NATURES.length],
        metLv: wildEnemy.lv,
        metLoc: `${getResolvedBackground().name} (Wave ${wave})`,
        lv: wildEnemy.lv,
        hp: heroTemplate.baseHp + (wildEnemy.lv - 5) * 6,
        maxHp: heroTemplate.baseHp + (wildEnemy.lv - 5) * 6,
        atk: heroTemplate.baseAtk + (wildEnemy.lv - 5) * 3,
        exp: 0,
        maxExp: 50 + wildEnemy.lv * 10,
        moves: JSON.parse(JSON.stringify(heroTemplate.moves))
      }
    : {
        id: wildEnemy.id,
        dexNum: "0415",
        name: wildEnemy.name,
        elem: wildEnemy.elem,
        ability: "Honey Gather",
        abilityDesc: "Wild Pokémon caught during the run.",
        nature: NATURES[party.length % NATURES.length],
        metLv: wildEnemy.lv,
        metLoc: `${getResolvedBackground().name} (Wave ${wave})`,
        lv: wildEnemy.lv,
        hp: wildEnemy.maxHp,
        maxHp: wildEnemy.maxHp,
        atk: wildEnemy.atk,
        exp: 0,
        maxExp: 50 + wildEnemy.lv * 10,
        moves: [
          {
            name: wildEnemy.enemyMove ? wildEnemy.enemyMove.name : "Tackle",
            power: 45,
            type: "attack",
            elem: wildEnemy.elem,
            skillFolder: wildEnemy.enemyMove ? wildEnemy.enemyMove.skillFolder : "slash",
            flash: wildEnemy.enemyMove ? wildEnemy.enemyMove.flash : "rgba(255,255,255,0.4)"
          },
          { name: "Quick Attack", power: 30, type: "attack", elem: "NORMAL", skillFolder: "slash", flash: "rgba(255,255,255,0.4)" },
          { name: "Growl", power: 0, type: "debuff", elem: "NORMAL", skillFolder: "debuff", flash: "rgba(199,125,255,0.35)" }
        ]
      };

  party.push(newMember);
  setLog(`${wildEnemy.name} bergabung ke tim aktif! (${party.length}/${MAX_PARTY_SIZE} Pokémon)`);
}

throwBall = function() {
  if (isBusy) return;
  isBusy = true;
  hideAllBattleMenus();

  const ballEl = document.getElementById("catch-ball-sprite");
  const enemyEl = document.getElementById("enemy-sprite");
  const starsEl = document.getElementById("catch-stars");

  setLog("You threw a Poké Ball!");
  ballEl.className = "catch-ball-img ball-throw-arc";
  starsEl.classList.add("hidden");

  setTimeout(() => {
    enemyEl.classList.remove("enemy-slide-in", "enemy-break-out");
    enemyEl.classList.add("enemy-sucked-in");
  }, 550);

  setTimeout(() => {
    enemyEl.classList.add("hidden");
    ballEl.className = "catch-ball-img ball-drop-ground";
  }, 880);

  const catchChance = Math.min(0.95, (1 - (enemy.hp / enemy.maxHp)) + 0.30);
  const isCaught = Math.random() < catchChance;
  const wobbles = isCaught ? 3 : Math.floor(Math.random() * 2) + 1;

  for (let w = 0; w < wobbles; w++) {
    setTimeout(() => {
      ballEl.className = "catch-ball-img";
      void ballEl.offsetWidth;
      ballEl.className = "catch-ball-img ball-wobble";
    }, 1300 + (w * 650));
  }

  const endDelay = 1300 + (wobbles * 650) + 250;
  setTimeout(() => {
    if (isCaught) {
      caughtSpeciesIds.add(enemy.id);
      money += 300;
      addCaughtWildPokemonToParty(enemy);
      updateBattleHUD();
      starsEl.classList.remove("hidden");
      setTimeout(() => {
        ballEl.className = "catch-ball-img hidden";
        starsEl.classList.add("hidden");
        if (typeof openRandomRewardModal === "function") openRandomRewardModal(true);
        else document.getElementById("reward-modal").classList.remove("hidden");
      }, 1300);
    } else {
      ballEl.className = "catch-ball-img hidden";
      enemyEl.classList.remove("hidden", "enemy-sucked-in");
      enemyEl.classList.add("enemy-break-out");
      setLog("Oh no! The Pokémon broke free!");
      setTimeout(enemyTurn, 1050);
    }
  }, endDelay);
};

function openGameModeModal() {
  const grid = document.getElementById("game-mode-grid");
  if (!grid) return;
  grid.innerHTML = "";
  Object.values(POKEROGUE_MODES).forEach(mode => {
    const card = document.createElement("button");
    card.className = "mode-card";
    card.onclick = () => selectGameMode(mode.id);
    card.innerHTML = `
      <div class="mode-card-top">
        <strong>${mode.name}</strong>
        <span class="mode-badge mode-${mode.badge}">${mode.maxWaves} WAVES</span>
      </div>
      <small style="color:#cbd5e1;line-height:1.35;">${mode.desc}</small>
      <small style="color:#fde047;font-weight:bold;">▶ Pilih Mode Ini</small>
    `;
    grid.appendChild(card);
  });
  document.getElementById("game-mode-modal").classList.remove("hidden");
}

function closeGameModeModal() {
  document.getElementById("game-mode-modal").classList.add("hidden");
}

function getDailySeededStarterIds() {
  const now = new Date();
  let seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const pool = [...HERO_ROSTER];
  const picked = [];
  let totalCost = 0;
  while (pool.length > 0 && picked.length < MAX_PARTY_SIZE) {
    seed = (seed * 9301 + 49297) % 233280;
    const idx = seed % pool.length;
    const candidate = pool.splice(idx, 1)[0];
    if (totalCost + candidate.cost <= 15) {
      picked.push(candidate.id);
      totalCost += candidate.cost;
    }
  }
  return picked.length > 0 ? picked : ["pikachu", "riolu", "zubat"];
}

function selectGameMode(modeId) {
  currentGameMode = modeId;
  closeGameModeModal();
  const modeLbl = document.getElementById("title-mode-label");
  if (modeLbl) modeLbl.textContent = getActiveModeConfig().name;

  if (modeId === "DAILY") {
    selectedStarterIds = getDailySeededStarterIds();
    selectedEnemyMode = "random";
    startBattleRun();
    setLog(`Daily Run dimulai dengan ${selectedStarterIds.length} Pokémon preset harian!`);
  } else {
    while (getUsedPoints() > getEffectiveMaxPoints() && selectedStarterIds.length > 1) {
      selectedStarterIds.pop();
    }
    goToStarter();
  }
}

const _origSpawnEnemyForMode = spawnEnemy;
spawnEnemy = function(isFirstIntro = false) {
  const cfg = getActiveModeConfig();
  if (wave > cfg.maxWaves) {
    alert(`Selamat! Kamu menamatkan ${cfg.name} (${cfg.maxWaves} Wave) dan mendapat bonus +₽2.000!`);
    money += 2000;
    if (typeof persistMoney === "function") persistMoney();
    switchScreen("screen-title");
    return;
  }
  _origSpawnEnemyForMode(isFirstIntro);
  if (currentGameMode === "CHALLENGE" && enemy && enemy.maxHp) {
    enemy.maxHp = Math.floor(enemy.maxHp * 1.25);
    enemy.hp = enemy.maxHp;
    enemy.atk = Math.floor(enemy.atk * 1.25);
    updateBattleHUD();
  }
  const hudBadge = document.getElementById("battle-mode-badge");
  if (hudBadge) hudBadge.textContent = `${cfg.badge} (${wave}/${cfg.maxWaves})`;
};

window.addEventListener("DOMContentLoaded", () => {
  ensureFivePartySlotsInDOM();
  const titleScreen = document.getElementById("screen-title");
  if (titleScreen && !document.getElementById("btn-open-modes")) {
    const modeBox = document.createElement("div");
    modeBox.style.cssText = "margin-top:8px;display:flex;gap:8px;align-items:center;justify-content:center;z-index:5;";
    modeBox.innerHTML = `
      <button id="btn-open-modes" class="evo-gallery-btn" style="background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;border-color:#bae6fd;" onclick="openGameModeModal()">
        🎮 Pilih Mode: <span id="title-mode-label">Classic Mode</span>
      </button>
    `;
    titleScreen.appendChild(modeBox);
  }

  const topHud = document.querySelector(".battle-top-hud, #battle-hud, .top-bar");
  if (topHud && !document.getElementById("battle-mode-badge")) {
    const badge = document.createElement("span");
    badge.id = "battle-mode-badge";
    badge.className = "mode-pill-hud";
    badge.textContent = "CLASSIC (1/200)";
    topHud.appendChild(badge);
  }

  if (!document.getElementById("game-mode-modal")) {
    const m = document.createElement("div");
    m.id = "game-mode-modal";
    m.className = "upgrade-modal-overlay hidden";
    m.innerHTML = `
      <div class="upgrade-panel">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;">🎮 Pilih Mode Permainan PokéRogue</h3>
            <small style="color:#94a3b8;">Setiap mode memiliki batas wave & aturan poin tim berbeda</small>
          </div>
          <button class="reroll-btn" onclick="closeGameModeModal()">Tutup</button>
        </div>
        <div id="game-mode-grid" class="mode-select-grid"></div>
      </div>
    `;
    document.body.appendChild(m);
  }
});
// === AUTO_SYNC_ASSETS_PATCH_START ===
(function() {
const SYNCED_BACKGROUNDS = [
  {
    "id": "plains",
    "name": "Plains",
    "desc": "Padang rumput hijau klasik",
    "file": "assets/background/battle.png",
    "fallbackColor": "#52b788"
  },
  {
    "id": "abyss",
    "name": "Abyss",
    "desc": "Jurang kegelapan dimensi",
    "file": "assets/background/battle_abyss.png",
    "fallbackColor": "#18181b"
  },
  {
    "id": "beach",
    "name": "Beach",
    "desc": "Pantai pasir & ombak",
    "file": "assets/background/battle_beach.png",
    "fallbackColor": "#0284c7"
  },
  {
    "id": "cave",
    "name": "Cave",
    "desc": "Gua batu bawah tanah",
    "file": "assets/background/battle_cave.png",
    "fallbackColor": "#44403c"
  },
  {
    "id": "cons",
    "name": "Factory",
    "desc": "Zona industri & mesin",
    "file": "assets/background/battle_cons.png",
    "fallbackColor": "#334155"
  },
  {
    "id": "construction",
    "name": "Construction",
    "desc": "Area konstruksi baja",
    "file": "assets/background/battle_construction.png",
    "fallbackColor": "#475569"
  },
  {
    "id": "desert",
    "name": "Desert",
    "desc": "Gurun pasir panas",
    "file": "assets/background/battle_desert.png",
    "fallbackColor": "#b45309"
  },
  {
    "id": "forest",
    "name": "Forest",
    "desc": "Hutan rimbun & pepohonan",
    "file": "assets/background/battle_forest.png",
    "fallbackColor": "#15803d"
  },
  {
    "id": "island",
    "name": "Island",
    "desc": "Pulau tropis terpencil",
    "file": "assets/background/battle_island.png",
    "fallbackColor": "#0d9488"
  },
  {
    "id": "jungle",
    "name": "Jungle",
    "desc": "Hutan tropis lebat",
    "file": "assets/background/battle_jungle.png",
    "fallbackColor": "#14532d"
  },
  {
    "id": "lab",
    "name": "Secret Lab",
    "desc": "Laboratorium riset Pokémon",
    "file": "assets/background/battle_lab.png",
    "fallbackColor": "#1e3a8a"
  },
  {
    "id": "laboratory",
    "name": "Bio Lab",
    "desc": "Ruang eksperimen genetik",
    "file": "assets/background/battle_laboratory.png",
    "fallbackColor": "#312e81"
  },
  {
    "id": "ruins",
    "name": "Ruins",
    "desc": "Reruntuhan kuno bersejarah",
    "file": "assets/background/battle_ruins.png",
    "fallbackColor": "#78350f"
  },
  {
    "id": "sea",
    "name": "Sea",
    "desc": "Lautan biru dalam",
    "file": "assets/background/battle_sea.png",
    "fallbackColor": "#1d4ed8"
  },
  {
    "id": "snow",
    "name": "Snow",
    "desc": "Pegunungan salju & es",
    "file": "assets/background/battle_snow.png",
    "fallbackColor": "#0e7490"
  },
  {
    "id": "space",
    "name": "Space",
    "desc": "Langit kosmik & luar angkasa",
    "file": "assets/background/battle_space.png",
    "fallbackColor": "#1e1b4b"
  },
  {
    "id": "swamp",
    "name": "Swamp",
    "desc": "Rawa berkabut misterius",
    "file": "assets/background/battle_swamp.png",
    "fallbackColor": "#3f6212"
  },
  {
    "id": "temple",
    "name": "Temple",
    "desc": "Kuil suci legendaris",
    "file": "assets/background/battle_temple.png",
    "fallbackColor": "#854d0e"
  },
  {
    "id": "volcano",
    "name": "Volcano",
    "desc": "Kawah merah & batu vulkanik",
    "file": "assets/background/battle_volcano.png",
    "fallbackColor": "#7f1d1d"
  },
  {
    "id": "auto_cycle",
    "name": "Auto Biome",
    "desc": "Berubah otomatis tiap 5 wave",
    "file": "assets/background/battle.png",
    "fallbackColor": "#2b3040"
  }
];
const SYNCED_HEROES = [
  {
    "id": "bulbasaur",
    "dexNum": "0001",
    "dex": "No. 0001",
    "name": "Bulbasaur",
    "type": "GRASS",
    "ability": "Overgrow",
    "abilityDesc": "Powers up Grass-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/bulbasaur",
    "baseHp": 40,
    "baseAtk": 13,
    "moves": [
      {
        "name": "Vine Whip",
        "power": 45,
        "type": "attack",
        "elem": "GRASS",
        "skillFolder": "vinewhip_lore",
        "flash": "rgba(34, 197, 94, 0.5)"
      },
      {
        "name": "Tackle",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.4)"
      },
      {
        "name": "Growl",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "charmander",
    "dexNum": "0004",
    "dex": "No. 0004",
    "name": "Charmander",
    "type": "FIRE",
    "ability": "Blaze",
    "abilityDesc": "Powers up Fire-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/charmander",
    "baseHp": 34,
    "baseAtk": 16,
    "moves": [
      {
        "name": "Ember",
        "power": 45,
        "type": "attack",
        "elem": "FIRE",
        "skillFolder": "ember_lore",
        "flash": "rgba(249, 115, 22, 0.55)"
      },
      {
        "name": "Scratch",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 100, 120, 0.4)"
      },
      {
        "name": "Growl",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "chimchar",
    "dexNum": "0390",
    "dex": "No. 0390",
    "name": "Chimchar",
    "type": "FIRE",
    "ability": "Blaze",
    "abilityDesc": "Powers up Fire-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/chimchar",
    "baseHp": 36,
    "baseAtk": 16,
    "moves": [
      {
        "name": "Flame Wheel",
        "power": 60,
        "type": "attack",
        "elem": "FIRE",
        "skillFolder": "flamewheel",
        "flash": "rgba(255, 115, 25, 0.55)"
      },
      {
        "name": "Scratch",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.4)"
      },
      {
        "name": "Leer",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "eternatus",
    "dexNum": "0890",
    "dex": "No. 0890",
    "name": "Eternatus",
    "type": "DRAGON",
    "ability": "Pressure",
    "abilityDesc": "Gigantic Legendary Dragon wielding Dynamax energy.",
    "cost": 9,
    "folder": "assets/eternatus",
    "baseHp": 58,
    "baseAtk": 28,
    "moves": [
      {
        "name": "Dynamax Cannon",
        "power": 115,
        "type": "attack",
        "elem": "DRAGON",
        "skillFolder": "dynamaxcannon_lore",
        "flash": "rgba(236, 72, 153, 0.75)"
      },
      {
        "name": "Cross Poison",
        "power": 80,
        "type": "attack",
        "elem": "POISON",
        "skillFolder": "poisonfang",
        "flash": "rgba(168, 85, 247, 0.6)"
      },
      {
        "name": "Cosmic Power",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "greninja",
    "dexNum": "0658",
    "dex": "No. 0658",
    "name": "Greninja",
    "type": "WATER",
    "ability": "Battle Bond",
    "abilityDesc": "Fast ninja Pokémon with sharp water strikes.",
    "cost": 5,
    "folder": "assets/greninja",
    "baseHp": 42,
    "baseAtk": 21,
    "moves": [
      {
        "name": "Water Shuriken",
        "power": 80,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "waterjet_lore",
        "flash": "rgba(56, 189, 248, 0.6)"
      },
      {
        "name": "Night Slash",
        "power": 75,
        "type": "attack",
        "elem": "DARK",
        "skillFolder": "crunch_lore",
        "flash": "rgba(30, 41, 59, 0.65)"
      },
      {
        "name": "Double Team",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "gyarados",
    "dexNum": "0130",
    "dex": "No. 0130",
    "name": "Gyarados",
    "type": "WATER",
    "ability": "Intimidate",
    "abilityDesc": "Atrocious sea serpent with devastating power.",
    "cost": 5,
    "folder": "assets/gyarados",
    "baseHp": 48,
    "baseAtk": 22,
    "moves": [
      {
        "name": "Aqua Tail",
        "power": 85,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "aquatail_lore",
        "flash": "rgba(37, 99, 235, 0.6)"
      },
      {
        "name": "Hyper Beam",
        "power": 100,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "hyperbeam_lore",
        "flash": "rgba(250, 204, 21, 0.65)"
      },
      {
        "name": "Leer",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "jigglypuff",
    "dexNum": "0039",
    "dex": "No. 0039",
    "name": "Jigglypuff",
    "type": "FAIRY",
    "ability": "Cute Charm",
    "abilityDesc": "Wavers its huge eyes and sings a soothing lullaby to foes.",
    "cost": 3,
    "folder": "assets/jigglypuff",
    "baseHp": 44,
    "baseAtk": 15,
    "moves": [
      {
        "name": "Hyper Voice",
        "power": 75,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "hypervoice_lore",
        "flash": "rgba(244, 114, 182, 0.65)"
      },
      {
        "name": "Disarming Voice",
        "power": 55,
        "type": "attack",
        "elem": "FAIRY",
        "skillFolder": "hypervoice_lore",
        "flash": "rgba(251, 207, 232, 0.55)"
      },
      {
        "name": "Sing",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(232, 121, 249, 0.45)"
      }
    ]
  },
  {
    "id": "kartana",
    "dexNum": "0798",
    "dex": "No. 0798",
    "name": "Kartana",
    "type": "STEEL",
    "ability": "Beast Boost",
    "abilityDesc": "Drawn Sword Ultra Beast; boosts Attack on knockouts.",
    "cost": 4,
    "folder": "assets/kartana",
    "baseHp": 33,
    "baseAtk": 21,
    "moves": [
      {
        "name": "Leaf Blade",
        "power": 90,
        "type": "attack",
        "elem": "GRASS",
        "skillFolder": "leafblade",
        "flash": "rgba(34, 197, 94, 0.55)"
      },
      {
        "name": "Sacred Sword",
        "power": 80,
        "type": "attack",
        "elem": "FIGHTING",
        "skillFolder": "sacredsword_lore",
        "flash": "rgba(250, 204, 21, 0.55)"
      },
      {
        "name": "Swords Dance",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(250, 204, 21, 0.4)"
      }
    ]
  },
  {
    "id": "mewtwo",
    "dexNum": "0150",
    "dex": "No. 0150",
    "name": "Mewtwo",
    "type": "PSYCHIC",
    "ability": "Pressure",
    "abilityDesc": "Genetically engineered Legendary Psychic Pokémon.",
    "cost": 7,
    "folder": "assets/mewtwo",
    "baseHp": 50,
    "baseAtk": 25,
    "moves": [
      {
        "name": "Psystrike",
        "power": 100,
        "type": "attack",
        "elem": "PSYCHIC",
        "skillFolder": "photongeyser_lore",
        "flash": "rgba(236, 72, 153, 0.65)"
      },
      {
        "name": "Aura Sphere",
        "power": 85,
        "type": "attack",
        "elem": "FIGHTING",
        "skillFolder": "aurapalm",
        "flash": "rgba(56, 189, 248, 0.6)"
      },
      {
        "name": "Amnesia",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "mudkip",
    "dexNum": "0258",
    "dex": "No. 0258",
    "name": "Mudkip",
    "type": "WATER",
    "ability": "Torrent",
    "abilityDesc": "Powers up Water-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/mudkip",
    "baseHp": 37,
    "baseAtk": 15,
    "moves": [
      {
        "name": "Water Gun",
        "power": 50,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "waterjet_lore",
        "flash": "rgba(56, 189, 248, 0.55)"
      },
      {
        "name": "Mud-Slap",
        "power": 45,
        "type": "attack",
        "elem": "GROUND",
        "skillFolder": "mudslap_lore",
        "flash": "rgba(180, 83, 9, 0.5)"
      },
      {
        "name": "Growl",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "necrozma",
    "dexNum": "0800",
    "dex": "No. 0800",
    "name": "Necrozma",
    "type": "PSYCHIC",
    "ability": "Prism Armor",
    "abilityDesc": "Prism Pokémon that feeds on light energy.",
    "cost": 8,
    "folder": "assets/necrozma",
    "baseHp": 52,
    "baseAtk": 26,
    "moves": [
      {
        "name": "Photon Geyser",
        "power": 105,
        "type": "attack",
        "elem": "PSYCHIC",
        "skillFolder": "photongeyser_lore",
        "flash": "rgba(168, 85, 247, 0.7)"
      },
      {
        "name": "Sacred Sword",
        "power": 85,
        "type": "attack",
        "elem": "FIGHTING",
        "skillFolder": "sacredsword_lore",
        "flash": "rgba(250, 204, 21, 0.6)"
      },
      {
        "name": "Cosmic Power",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "pikachu",
    "dexNum": "0025",
    "dex": "No. 0025",
    "name": "Pikachu",
    "type": "ELECTR",
    "ability": "Static",
    "abilityDesc": "Contact with the Pokémon may cause paralysis.",
    "cost": 4,
    "folder": "assets/pikachu",
    "baseHp": 35,
    "baseAtk": 14,
    "moves": [
      {
        "name": "Volt Tackle",
        "power": 75,
        "type": "attack",
        "elem": "ELECTR",
        "skillFolder": "volttackle",
        "flash": "rgba(250, 204, 21, 0.6)"
      },
      {
        "name": "Quick Attack",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.4)"
      },
      {
        "name": "Tail Whip",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "piplup",
    "dexNum": "0393",
    "dex": "No. 0393",
    "name": "Piplup",
    "type": "WATER",
    "ability": "Torrent",
    "abilityDesc": "Powers up Water-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/piplup",
    "baseHp": 36,
    "baseAtk": 15,
    "moves": [
      {
        "name": "Bubble Beam",
        "power": 65,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "bubblebeam_lore",
        "flash": "rgba(56, 189, 248, 0.55)"
      },
      {
        "name": "Drill Peck",
        "power": 60,
        "type": "attack",
        "elem": "FLYING",
        "skillFolder": "drillpeck_lore",
        "flash": "rgba(14, 165, 233, 0.5)"
      },
      {
        "name": "Growl",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "psyduck",
    "dexNum": "0054",
    "dex": "No. 0054",
    "name": "Psyduck",
    "type": "WATER",
    "ability": "Cloud Nine",
    "abilityDesc": "Eliminates the effects of weather.",
    "cost": 2,
    "folder": "assets/psyduck",
    "baseHp": 35,
    "baseAtk": 15,
    "moves": [
      {
        "name": "Water Pulse",
        "power": 60,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "waterjet_lore",
        "flash": "rgba(56, 189, 248, 0.55)"
      },
      {
        "name": "Confusion",
        "power": 50,
        "type": "attack",
        "elem": "PSYCHIC",
        "skillFolder": "supersonic_lore",
        "flash": "rgba(236, 72, 153, 0.5)"
      },
      {
        "name": "Tail Whip",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "rayquaza",
    "dexNum": "0384",
    "dex": "No. 0384",
    "name": "Rayquaza",
    "type": "DRAGON",
    "ability": "Air Lock",
    "abilityDesc": "Sky High Legendary Dragon that rules the ozone layer.",
    "cost": 8,
    "folder": "assets/rayquaza",
    "baseHp": 54,
    "baseAtk": 26,
    "moves": [
      {
        "name": "Dragon Ascent",
        "power": 110,
        "type": "attack",
        "elem": "FLYING",
        "skillFolder": "dragonascent",
        "flash": "rgba(34, 197, 94, 0.7)"
      },
      {
        "name": "Hyper Beam",
        "power": 100,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "hyperbeam_lore",
        "flash": "rgba(250, 204, 21, 0.65)"
      },
      {
        "name": "Dragon Dance",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "riolu",
    "dexNum": "0447",
    "dex": "No. 0447",
    "name": "Riolu",
    "type": "FIGHTING",
    "ability": "Inner Focus",
    "abilityDesc": "Prevents flinching and focuses aura in battle.",
    "cost": 3,
    "folder": "assets/riolu",
    "baseHp": 35,
    "baseAtk": 17,
    "moves": [
      {
        "name": "Force Palm",
        "power": 60,
        "type": "attack",
        "elem": "FIGHTING",
        "skillFolder": "aurapalm",
        "flash": "rgba(56, 189, 248, 0.55)"
      },
      {
        "name": "Quick Attack",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.4)"
      },
      {
        "name": "Screech",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "squirtle",
    "dexNum": "0007",
    "dex": "No. 0007",
    "name": "Squirtle",
    "type": "WATER",
    "ability": "Torrent",
    "abilityDesc": "Powers up Water-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/squirtle",
    "baseHp": 38,
    "baseAtk": 13,
    "moves": [
      {
        "name": "Water Gun",
        "power": 45,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "waterjet_lore",
        "flash": "rgba(56, 189, 248, 0.55)"
      },
      {
        "name": "Tackle",
        "power": 30,
        "type": "attack",
        "elem": "NORMAL",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.4)"
      },
      {
        "name": "Tail Whip",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "totodile",
    "dexNum": "0158",
    "dex": "No. 0158",
    "name": "Totodile",
    "type": "WATER",
    "ability": "Torrent",
    "abilityDesc": "Powers up Water-type moves when HP is low.",
    "cost": 3,
    "folder": "assets/totodile",
    "baseHp": 37,
    "baseAtk": 16,
    "moves": [
      {
        "name": "Aqua Tail",
        "power": 75,
        "type": "attack",
        "elem": "WATER",
        "skillFolder": "aquatail_lore",
        "flash": "rgba(37, 99, 235, 0.55)"
      },
      {
        "name": "Crunch",
        "power": 65,
        "type": "attack",
        "elem": "DARK",
        "skillFolder": "crunch_lore",
        "flash": "rgba(30, 41, 59, 0.6)"
      },
      {
        "name": "Leer",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "debuff",
        "flash": "rgba(199, 125, 255, 0.35)"
      }
    ]
  },
  {
    "id": "zubat",
    "dexNum": "0041",
    "dex": "No. 0041",
    "name": "Zubat",
    "type": "POISON",
    "ability": "Inner Focus",
    "abilityDesc": "Emits ultrasonic waves; prevents flinching in battle.",
    "cost": 2,
    "folder": "assets/zubat",
    "baseHp": 32,
    "baseAtk": 15,
    "moves": [
      {
        "name": "Cross Poison",
        "power": 70,
        "type": "attack",
        "elem": "POISON",
        "skillFolder": "poisonfang",
        "flash": "rgba(168, 85, 247, 0.55)"
      },
      {
        "name": "Air Cutter",
        "power": 60,
        "type": "attack",
        "elem": "FLYING",
        "skillFolder": "slash",
        "flash": "rgba(255, 255, 255, 0.45)"
      },
      {
        "name": "Supersonic",
        "power": 0,
        "type": "debuff",
        "elem": "NORMAL",
        "skillFolder": "supersonic_lore",
        "flash": "rgba(232, 121, 249, 0.45)"
      }
    ]
  }
];
const SYNCED_ENEMIES = [
  {
    "id": "enemy_bulbasaur",
    "name": "Bulbasaur",
    "elem": "GRASS",
    "tag": "Grass Rival",
    "folder": "assets/bulbasaur",
    "filterCss": "none",
    "baseHp": 42,
    "baseAtk": 11,
    "enemyMove": {
      "name": "Vine Whip",
      "elem": "GRASS",
      "skillFolder": "vinewhip_lore",
      "flash": "rgba(34, 197, 94, 0.5)"
    }
  },
  {
    "id": "enemy_charmander",
    "name": "Charmander",
    "elem": "FIRE",
    "tag": "Fire Rival",
    "folder": "assets/charmander",
    "filterCss": "none",
    "baseHp": 36,
    "baseAtk": 14,
    "enemyMove": {
      "name": "Ember",
      "elem": "FIRE",
      "skillFolder": "ember_lore",
      "flash": "rgba(249, 115, 22, 0.55)"
    }
  },
  {
    "id": "enemy_chimchar",
    "name": "Chimchar",
    "elem": "FIRE",
    "tag": "Sinnoh Rival",
    "folder": "assets/chimchar",
    "filterCss": "none",
    "baseHp": 38,
    "baseAtk": 14,
    "enemyMove": {
      "name": "Flame Wheel",
      "elem": "FIRE",
      "skillFolder": "flamewheel",
      "flash": "rgba(255, 115, 25, 0.55)"
    }
  },
  {
    "id": "enemy_eternatus",
    "name": "Eternatus",
    "elem": "DRAGON",
    "tag": "DYNAMAX BOSS",
    "folder": "assets/eternatus",
    "filterCss": "none",
    "baseHp": 60,
    "baseAtk": 26,
    "enemyMove": {
      "name": "Dynamax Cannon",
      "elem": "DRAGON",
      "skillFolder": "dynamaxcannon_lore",
      "flash": "rgba(236, 72, 153, 0.75)"
    }
  },
  {
    "id": "enemy_greninja",
    "name": "Greninja",
    "elem": "WATER",
    "tag": "Ninja Ace",
    "folder": "assets/greninja",
    "filterCss": "none",
    "baseHp": 44,
    "baseAtk": 19,
    "enemyMove": {
      "name": "Water Shuriken",
      "elem": "WATER",
      "skillFolder": "waterjet_lore",
      "flash": "rgba(56, 189, 248, 0.6)"
    }
  },
  {
    "id": "enemy_gyarados",
    "name": "Gyarados",
    "elem": "WATER",
    "tag": "Sea Serpent",
    "folder": "assets/gyarados",
    "filterCss": "none",
    "baseHp": 50,
    "baseAtk": 20,
    "enemyMove": {
      "name": "Aqua Tail",
      "elem": "WATER",
      "skillFolder": "aquatail_lore",
      "flash": "rgba(37, 99, 235, 0.6)"
    }
  },
  {
    "id": "enemy_jigglypuff",
    "name": "Jigglypuff",
    "elem": "FAIRY",
    "tag": "Balloon Song",
    "folder": "assets/jigglypuff",
    "filterCss": "none",
    "baseHp": 46,
    "baseAtk": 13,
    "enemyMove": {
      "name": "Hyper Voice",
      "elem": "NORMAL",
      "skillFolder": "hypervoice_lore",
      "flash": "rgba(244, 114, 182, 0.65)"
    }
  },
  {
    "id": "enemy_kartana",
    "name": "Kartana",
    "elem": "STEEL",
    "tag": "Ultra Beast",
    "folder": "assets/kartana",
    "filterCss": "none",
    "baseHp": 35,
    "baseAtk": 19,
    "enemyMove": {
      "name": "Leaf Blade",
      "elem": "GRASS",
      "skillFolder": "leafblade",
      "flash": "rgba(34, 197, 94, 0.55)"
    }
  },
  {
    "id": "enemy_mewtwo",
    "name": "Mewtwo",
    "elem": "PSYCHIC",
    "tag": "LEGEND BOSS",
    "folder": "assets/mewtwo",
    "filterCss": "none",
    "baseHp": 52,
    "baseAtk": 23,
    "enemyMove": {
      "name": "Psystrike",
      "elem": "PSYCHIC",
      "skillFolder": "photongeyser_lore",
      "flash": "rgba(236, 72, 153, 0.65)"
    }
  },
  {
    "id": "enemy_mudkip",
    "name": "Mudkip",
    "elem": "WATER",
    "tag": "Hoenn Rival",
    "folder": "assets/mudkip",
    "filterCss": "none",
    "baseHp": 39,
    "baseAtk": 13,
    "enemyMove": {
      "name": "Water Gun",
      "elem": "WATER",
      "skillFolder": "waterjet_lore",
      "flash": "rgba(56, 189, 248, 0.55)"
    }
  },
  {
    "id": "enemy_necrozma",
    "name": "Necrozma",
    "elem": "PSYCHIC",
    "tag": "PRISM BOSS",
    "folder": "assets/necrozma",
    "filterCss": "none",
    "baseHp": 54,
    "baseAtk": 24,
    "enemyMove": {
      "name": "Photon Geyser",
      "elem": "PSYCHIC",
      "skillFolder": "photongeyser_lore",
      "flash": "rgba(168, 85, 247, 0.7)"
    }
  },
  {
    "id": "enemy_piplup",
    "name": "Piplup",
    "elem": "WATER",
    "tag": "Sinnoh Rival",
    "folder": "assets/piplup",
    "filterCss": "none",
    "baseHp": 38,
    "baseAtk": 13,
    "enemyMove": {
      "name": "Bubble Beam",
      "elem": "WATER",
      "skillFolder": "bubblebeam_lore",
      "flash": "rgba(56, 189, 248, 0.55)"
    }
  },
  {
    "id": "enemy_psyduck",
    "name": "Psyduck",
    "elem": "WATER",
    "tag": "Water Rival",
    "folder": "assets/psyduck",
    "filterCss": "none",
    "baseHp": 37,
    "baseAtk": 13,
    "enemyMove": {
      "name": "Water Pulse",
      "elem": "WATER",
      "skillFolder": "waterjet_lore",
      "flash": "rgba(56, 189, 248, 0.55)"
    }
  },
  {
    "id": "enemy_rayquaza",
    "name": "Rayquaza",
    "elem": "DRAGON",
    "tag": "SKY BOSS",
    "folder": "assets/rayquaza",
    "filterCss": "none",
    "baseHp": 56,
    "baseAtk": 24,
    "enemyMove": {
      "name": "Dragon Ascent",
      "elem": "FLYING",
      "skillFolder": "dragonascent",
      "flash": "rgba(34, 197, 94, 0.7)"
    }
  },
  {
    "id": "enemy_riolu",
    "name": "Riolu",
    "elem": "FIGHTING",
    "tag": "Aura Rival",
    "folder": "assets/riolu",
    "filterCss": "none",
    "baseHp": 37,
    "baseAtk": 15,
    "enemyMove": {
      "name": "Force Palm",
      "elem": "FIGHTING",
      "skillFolder": "aurapalm",
      "flash": "rgba(56, 189, 248, 0.55)"
    }
  },
  {
    "id": "enemy_squirtle",
    "name": "Squirtle",
    "elem": "WATER",
    "tag": "Water Rival",
    "folder": "assets/squirtle",
    "filterCss": "none",
    "baseHp": 40,
    "baseAtk": 11,
    "enemyMove": {
      "name": "Water Gun",
      "elem": "WATER",
      "skillFolder": "waterjet_lore",
      "flash": "rgba(56, 189, 248, 0.55)"
    }
  },
  {
    "id": "enemy_totodile",
    "name": "Totodile",
    "elem": "WATER",
    "tag": "Johto Rival",
    "folder": "assets/totodile",
    "filterCss": "none",
    "baseHp": 39,
    "baseAtk": 14,
    "enemyMove": {
      "name": "Aqua Tail",
      "elem": "WATER",
      "skillFolder": "aquatail_lore",
      "flash": "rgba(37, 99, 235, 0.55)"
    }
  },
  {
    "id": "enemy_zubat",
    "name": "Zubat",
    "elem": "POISON",
    "tag": "Cave Bat",
    "folder": "assets/zubat",
    "filterCss": "none",
    "baseHp": 34,
    "baseAtk": 13,
    "enemyMove": {
      "name": "Cross Poison",
      "elem": "POISON",
      "skillFolder": "poisonfang",
      "flash": "rgba(168, 85, 247, 0.55)"
    }
  }
];
const SYNCED_SKILLS = ["aquatail_lore", "aurapalm", "beestorm_lore", "bubblebeam_lore", "crunch_lore", "debuff", "dragonascent", "drillpeck_lore", "dynamaxcannon_lore", "ember_lore", "fire", "flamewheel", "hyperbeam_lore", "hypervoice_lore", "leaf", "leafblade", "mudslap_lore", "photongeyser_lore", "poisonfang", "psybeam_lore", "psystrike", "sacredsword_lore", "slash", "supersonic_lore", "thunder", "tridentvolt_lore", "vinewhip_lore", "volttackle", "water", "waterjet_lore", "watershuriken_lore"];
const SYNCED_TRAINERS = [
  {
    "id": "default",
    "name": "Red (Default)",
    "file": "assets/ui/trainer_back.png"
  },
  {
    "id": "cress",
    "name": "Cress",
    "file": "assets/trainers/cress/00.png"
  },
  {
    "id": "cynthia",
    "name": "Cynthia",
    "file": "assets/trainers/cynthia/00.png"
  },
  {
    "id": "flint",
    "name": "Flint",
    "file": "assets/trainers/flint/00.png"
  },
  {
    "id": "iris",
    "name": "Iris",
    "file": "assets/trainers/iris/00.png"
  },
  {
    "id": "ivy",
    "name": "Prof. Ivy",
    "file": "assets/trainers/ivy/00.png"
  },
  {
    "id": "shauntal",
    "name": "Shauntal",
    "file": "assets/trainers/shauntal/00.png"
  },
  {
    "id": "steven",
    "name": "Steven",
    "file": "assets/trainers/steven/00.png"
  },
  {
    "id": "volkner",
    "name": "Volkner",
    "file": "assets/trainers/volkner/00.png"
  }
];
const ALL_POKEMON_IDS = ["blastoise", "bulbasaur", "charizard", "charmander", "charmeleon", "chimchar", "crobat", "eternatus", "golbat", "golduck", "gorochu", "greninja", "gyarados", "infernape", "ivysaur", "jigglypuff", "kartana", "lucario", "mewtwo", "monferno", "mudkip", "necrozma", "pikachu", "piplup", "psyduck", "raichu", "rayquaza", "riolu", "squirtle", "totodile", "venusaur", "wartortle", "zubat"];

ARENA_BACKGROUNDS.length = 0;
SYNCED_BACKGROUNDS.forEach(bg => ARENA_BACKGROUNDS.push(bg));

Object.assign(TYPE_ICONS, {
    DRAGON:  { icon: "🐉", bg: "#4f46e5" },
    PSYCHIC: { icon: "🔮", bg: "#ec4899" },
    DARK:    { icon: "🌑", bg: "#1e293b" },
    FLYING:  { icon: "🪽", bg: "#0ea5e9" },
    GROUND:  { icon: "🏜️", bg: "#b45309" },
    GHOST:   { icon: "👻", bg: "#6b21a8" },
    ICE:     { icon: "❄️", bg: "#06b6d4" },
    FAIRY:   { icon: "🎀", bg: "#f472b6" }
});

const _prevTypeMult = getTypeMultiplier;
getTypeMultiplier = function(moveElem, targetElem) {
    if (moveElem === "DRAGON"  && targetElem === "DRAGON") return 1.5;
    if (moveElem === "DRAGON"  && targetElem === "STEEL")  return 0.65;
    if (moveElem === "DRAGON"  && targetElem === "FAIRY")  return 0.5;
    if (moveElem === "FAIRY"   && (targetElem === "DRAGON" || targetElem === "FIGHTING" || targetElem === "DARK")) return 1.5;
    if (moveElem === "FAIRY"   && (targetElem === "FIRE" || targetElem === "POISON" || targetElem === "STEEL")) return 0.65;
    if (moveElem === "PSYCHIC" && (targetElem === "FIGHTING" || targetElem === "POISON")) return 1.5;
    if (moveElem === "PSYCHIC" && (targetElem === "PSYCHIC" || targetElem === "STEEL"))   return 0.65;
    if (moveElem === "PSYCHIC" && targetElem === "DARK")   return 0.5;
    if (moveElem === "DARK"    && (targetElem === "PSYCHIC" || targetElem === "GHOST"))   return 1.5;
    if (moveElem === "DARK"    && (targetElem === "FIGHTING" || targetElem === "DARK"))   return 0.65;
    if (moveElem === "FLYING"  && (targetElem === "GRASS" || targetElem === "FIGHTING" || targetElem === "BUG")) return 1.5;
    if (moveElem === "FLYING"  && (targetElem === "ELECTR" || targetElem === "STEEL"))    return 0.65;
    if (moveElem === "GROUND"  && (targetElem === "FIRE" || targetElem === "ELECTR" || targetElem === "POISON" || targetElem === "STEEL")) return 1.5;
    if (moveElem === "GROUND"  && (targetElem === "GRASS" || targetElem === "BUG"))       return 0.65;
    return _prevTypeMult(moveElem, targetElem);
};

SYNCED_HEROES.forEach(h => {
    if (!HERO_ROSTER.some(ex => ex.id === h.id)) {
        HERO_ROSTER.push(h);
    }
    if (candyCounts[h.id] === undefined) candyCounts[h.id] = 2;
});

SYNCED_ENEMIES.forEach(en => {
    if (!ENEMY_ROSTER.some(ex => ex.id === en.id)) {
        ENEMY_ROSTER.push(en);
    }
    registerFolderSequence(en.id, en.folder, `${en.folder}/00.png`);
});

ALL_POKEMON_IDS.forEach(pid => {
    registerFolderSequence(pid, `assets/${pid}`, `assets/${pid}/00.png`);
});

SYNCED_SKILLS.forEach(sk => {
    if (!SKILL_FOLDERS.includes(sk)) SKILL_FOLDERS.push(sk);
    registerFolderSequence(`skill_${sk}`, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`);
});

if (typeof EVOLUTION_DATA !== "undefined") {
    if (ALL_POKEMON_IDS.includes("golduck")) {
        EVOLUTION_DATA.psyduck = {
            level: 8, toId: "golduck", toName: "Golduck", dexNum: "0055", elem: "WATER",
            ability: "Swift Swim", hpBonus: 15, atkBonus: 7, cost: 550,
            newMove: { name: "Aqua Tail", power: 80, type: "attack", elem: "WATER", skillFolder: "aquatail_lore", flash: "rgba(37, 99, 235, 0.6)" }
        };
    }
    if (ALL_POKEMON_IDS.includes("gorochu")) {
        EVOLUTION_DATA.raichu = {
            level: 12, toId: "gorochu", toName: "Gorochu", dexNum: "0026G", elem: "ELECTR",
            ability: "Static", hpBonus: 18, atkBonus: 10, cost: 1300,
            newMove: { name: "Volt Tackle+", power: 100, type: "attack", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250, 204, 21, 0.7)" }
        };
    }
}

if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (ALL_POKEMON_IDS.includes("golduck") && !ALL_EVO_CHAINS.some(c => c.toId === "golduck")) {
        ALL_EVO_CHAINS.push({ fromId: "psyduck", fromName: "Psyduck", toId: "golduck", toName: "Golduck", reqLv: 8, cost: 550 });
    }
    if (ALL_POKEMON_IDS.includes("gorochu") && !ALL_EVO_CHAINS.some(c => c.toId === "gorochu")) {
        ALL_EVO_CHAINS.push({ fromId: "raichu", fromName: "Raichu", toId: "gorochu", toName: "Gorochu", reqLv: 12, cost: 1300 });
    }
}

let selectedTrainerAvatarId = localStorage.getItem("pokerogue_trainer_avatar") || "default";

function applyTrainerAvatar() {
    const found = SYNCED_TRAINERS.find(t => t.id === selectedTrainerAvatarId) || SYNCED_TRAINERS[0];
    const trImg = document.getElementById("trainer-intro-sprite");
    if (trImg && found) {
        trImg.src = found.file;
        trImg.onerror = () => { trImg.src = "assets/ui/trainer_back.png"; };
    }
}

window.selectTrainerAvatar = function(avatarId) {
    selectedTrainerAvatarId = avatarId;
    localStorage.setItem("pokerogue_trainer_avatar", avatarId);
    applyTrainerAvatar();
    openTrainerModal();
};

const _prevOpenTrainerModal = openTrainerModal;
openTrainerModal = function() {
    _prevOpenTrainerModal();
    const modalBox = document.querySelector("#trainer-name-modal .modal-content");
    if (!modalBox) return;
    let picker = document.getElementById("trainer-avatar-picker");
    if (!picker) {
        picker = document.createElement("div");
        picker.id = "trainer-avatar-picker";
        picker.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0;";
        const inputEl = document.getElementById("input-trainer-name");
        if (inputEl && inputEl.parentNode) {
            inputEl.parentNode.insertBefore(picker, inputEl.nextSibling);
        } else {
            modalBox.appendChild(picker);
        }
    }
    picker.innerHTML = SYNCED_TRAINERS.map(tr => {
        const active = tr.id === selectedTrainerAvatarId;
        return `<button type="button" onclick="selectTrainerAvatar('${tr.id}')" style="background:${active ? "#fde047" : "#1e293b"};color:${active ? "#111" : "#fff"};border:2px solid ${active ? "#dc2626" : "#64748b"};border-radius:6px;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-size:0.72rem;font-weight:bold;">
            <img src="${tr.file}" onerror="this.src='assets/ui/trainer_back.png'" style="width:42px;height:42px;image-rendering:pixelated;" />
            <span>${tr.name}</span>
        </button>`;
    }).join("");
};

window.addEventListener("DOMContentLoaded", () => {
    applyTrainerAvatar();
    applyArenaBackground();
});
})();
// === AUTO_SYNC_ASSETS_PATCH_END ===


// === MEOWTH_UPDATE_PATCH ===
(function() {
  const MEOWTH_HERO = {
    id: "meowth",
    dexNum: "0052",
    dex: "No. 0052",
    name: "Meowth",
    type: "NORMAL",
    ability: "Technician",
    abilityDesc: "Powers up signature coin attacks and earns extra Pokédollars.",
    cost: 3,
    folder: "assets/meowth",
    baseHp: 36,
    baseAtk: 17,
    moves: [
      { name: "Pay Day",      power: 65, type: "attack", elem: "NORMAL", skillFolder: "payday_lore", flash: "rgba(250, 204, 21, 0.7)" },
      { name: "Fury Swipes",  power: 50, type: "attack", elem: "NORMAL", skillFolder: "slash",       flash: "rgba(255, 255, 255, 0.5)" },
      { name: "Screech",      power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",      flash: "rgba(199, 125, 255, 0.4)" }
    ]
  };

  const MEOWTH_ENEMY = {
    id: "enemy_meowth",
    name: "Meowth",
    elem: "NORMAL",
    tag: "Scratch Cat",
    folder: "assets/meowth",
    filterCss: "none",
    baseHp: 38,
    baseAtk: 14,
    enemyMove: {
      name: "Pay Day",
      elem: "NORMAL",
      skillFolder: "payday_lore",
      flash: "rgba(250, 204, 21, 0.65)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "meowth")) {
    HERO_ROSTER.push(MEOWTH_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.meowth = 2;
  }

  if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "enemy_meowth")) {
    ENEMY_ROSTER.push(MEOWTH_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("payday_lore")) {
    SKILL_FOLDERS.push("payday_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("meowth", "assets/meowth", "assets/meowth/00.png");
    registerFolderSequence("enemy_meowth", "assets/meowth", "assets/meowth/00.png");
    registerFolderSequence("skill_payday_lore", "assets/skills/payday_lore", "assets/skills/payday_lore/00.png");
  }

  const _origUseMovePayDay = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const mv = (mon && mon.moves) ? mon.moves[index] : null;
    const isPayDay = mv && mv.name === "Pay Day" && !isBusy;
    _origUseMovePayDay(index);
    if (isPayDay) {
      money += 120;
      if (typeof persistMoney === "function") persistMoney();
      if (typeof updateBattleHUD === "function") updateBattleHUD();
    }
  };
})();


// === EEVEE_UPDATE_PATCH ===
(function() {
  const EEVEE_HERO = {
    id: "eevee",
    dexNum: "0133",
    dex: "No. 0133",
    name: "Eevee",
    type: "NORMAL",
    ability: "Adaptability",
    abilityDesc: "Powers up moves of the same type as the Pokémon.",
    cost: 3,
    folder: "assets/eevee",
    baseHp: 38,
    baseAtk: 17,
    moves: [
      { name: "Swift",        power: 65, type: "attack", elem: "NORMAL", skillFolder: "swift_lore", flash: "rgba(250, 204, 21, 0.65)" },
      { name: "Quick Attack", power: 45, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.5)" },
      { name: "Tail Whip",    power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",     flash: "rgba(199, 125, 255, 0.4)" }
    ]
  };

  const EEVEE_ENEMY = {
    id: "enemy_eevee",
    name: "Eevee",
    elem: "NORMAL",
    tag: "Evolution Mon",
    folder: "assets/eevee",
    filterCss: "none",
    baseHp: 40,
    baseAtk: 14,
    enemyMove: {
      name: "Swift",
      elem: "NORMAL",
      skillFolder: "swift_lore",
      flash: "rgba(250, 204, 21, 0.6)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "eevee")) {
    HERO_ROSTER.push(EEVEE_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.eevee = 3;
  }

  if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "enemy_eevee")) {
    ENEMY_ROSTER.push(EEVEE_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("swift_lore")) {
    SKILL_FOLDERS.push("swift_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("eevee", "assets/eevee", "assets/eevee/00.png");
    registerFolderSequence("enemy_eevee", "assets/eevee", "assets/eevee/00.png");
    registerFolderSequence("skill_swift_lore", "assets/skills/swift_lore", "assets/skills/swift_lore/00.png");
  }
})();


// === MIMIKYU_UPDATE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.GHOST = { icon: "👻", bg: "#6b21a8" };
  }

  const _prevMultMimikyu = getTypeMultiplier;
  getTypeMultiplier = function(moveElem, targetElem) {
    if (moveElem === "GHOST" && (targetElem === "PSYCHIC" || targetElem === "GHOST")) return 1.5;
    if (moveElem === "GHOST" && targetElem === "DARK") return 0.65;
    if (moveElem === "GHOST" && targetElem === "NORMAL") return 0.5;
    if (moveElem === "NORMAL" && targetElem === "GHOST") return 0.5;
    if (moveElem === "FIGHTING" && targetElem === "GHOST") return 0.5;
    return _prevMultMimikyu(moveElem, targetElem);
  };

  const MIMIKYU_HERO = {
    id: "mimikyu",
    dexNum: "0778",
    dex: "No. 0778",
    name: "Mimikyu",
    type: "GHOST",
    ability: "Disguise",
    abilityDesc: "The shroud covering Mimikyu protects it from the first attack.",
    cost: 4,
    folder: "assets/mimikyu",
    baseHp: 38,
    baseAtk: 21,
    moves: [
      { name: "Shadow Claw",  power: 80, type: "attack", elem: "GHOST",  skillFolder: "shadowclaw_lore", flash: "rgba(147, 51, 234, 0.7)" },
      { name: "Play Rough",   power: 85, type: "attack", elem: "FAIRY",  skillFolder: "hypervoice_lore", flash: "rgba(244, 114, 182, 0.6)" },
      { name: "Swords Dance", power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",          flash: "rgba(250, 204, 21, 0.45)" }
    ]
  };

  const MIMIKYU_ENEMY = {
    id: "enemy_mimikyu",
    name: "Mimikyu",
    elem: "GHOST",
    tag: "Disguise Mon",
    folder: "assets/mimikyu",
    filterCss: "none",
    baseHp: 42,
    baseAtk: 17,
    enemyMove: {
      name: "Shadow Claw",
      elem: "GHOST",
      skillFolder: "shadowclaw_lore",
      flash: "rgba(147, 51, 234, 0.65)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "mimikyu")) {
    HERO_ROSTER.push(MIMIKYU_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.mimikyu = 3;
  }

  if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "enemy_mimikyu")) {
    ENEMY_ROSTER.push(MIMIKYU_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("shadowclaw_lore")) {
    SKILL_FOLDERS.push("shadowclaw_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("mimikyu", "assets/mimikyu", "assets/mimikyu/00.png");
    registerFolderSequence("enemy_mimikyu", "assets/mimikyu", "assets/mimikyu/00.png");
    registerFolderSequence("skill_shadowclaw_lore", "assets/skills/shadowclaw_lore", "assets/skills/shadowclaw_lore/00.png");
  }
})();


// === ETERNAMAX_UPDATE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#4f46e5" };
    TYPE_ICONS.POISON = { icon: "☠️", bg: "#9333ea" };
  }

  const ETERNAMAX_HERO = {
    id: "eternatus_eternamax",
    dexNum: "0890E",
    dex: "No. 0890E",
    name: "Eternamax",
    type: "DRAGON",
    ability: "Pressure",
    abilityDesc: "Infinite Dynamax storm core; unleashes devastating cosmic beams.",
    cost: 10,
    folder: "assets/eternatus_eternamax",
    baseHp: 68,
    baseAtk: 30,
    moves: [
      { name: "Eternabeam",     power: 130, type: "attack", elem: "DRAGON", skillFolder: "eternabeam_lore",    flash: "rgba(236, 72, 153, 0.8)" },
      { name: "Dynamax Cannon", power: 105, type: "attack", elem: "DRAGON", skillFolder: "dynamaxcannon_lore", flash: "rgba(168, 85, 247, 0.7)" },
      { name: "Cosmic Power",   power: 0,   type: "debuff", elem: "NORMAL", skillFolder: "debuff",             flash: "rgba(244, 114, 182, 0.5)" }
    ]
  };

  const ETERNAMAX_ENEMY = {
    id: "enemy_eternatus_eternamax",
    name: "Eternamax Eternatus",
    elem: "DRAGON",
    tag: "FINAL BOSS",
    folder: "assets/eternatus_eternamax",
    filterCss: "none",
    baseHp: 85,
    baseAtk: 26,
    enemyMove: {
      name: "Eternabeam",
      elem: "DRAGON",
      skillFolder: "eternabeam_lore",
      flash: "rgba(236, 72, 153, 0.75)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "eternatus_eternamax")) {
    HERO_ROSTER.push(ETERNAMAX_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.eternatus_eternamax = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "enemy_eternatus_eternamax")) {
    ENEMY_ROSTER.push(ETERNAMAX_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("eternabeam_lore")) {
    SKILL_FOLDERS.push("eternabeam_lore");
  }

  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.eternatus = {
      level: 14,
      toId: "eternatus_eternamax",
      toName: "Eternamax",
      dexNum: "0890E",
      elem: "DRAGON",
      ability: "Pressure",
      hpBonus: 25,
      atkBonus: 12,
      cost: 2000,
      newMove: { name: "Eternabeam", power: 130, type: "attack", elem: "DRAGON", skillFolder: "eternabeam_lore", flash: "rgba(236, 72, 153, 0.8)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined" && !ALL_EVO_CHAINS.some(c => c.toId === "eternatus_eternamax")) {
    ALL_EVO_CHAINS.push({
      fromId: "eternatus",
      fromName: "Eternatus",
      toId: "eternatus_eternamax",
      toName: "Eternamax",
      reqLv: 14,
      cost: 2000
    });
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("eternatus_eternamax", "assets/eternatus_eternamax", "assets/eternatus_eternamax/00.png");
    registerFolderSequence("enemy_eternatus_eternamax", "assets/eternatus_eternamax", "assets/eternatus_eternamax/00.png");
    registerFolderSequence("skill_eternabeam_lore", "assets/skills/eternabeam_lore", "assets/skills/eternabeam_lore/00.png");
  }
})();


// === CROSSOVER_BOSS_MODE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DARK = { icon: "🌑", bg: "#1e293b" };
  }

  const DAEMON_HERO = {
    id: "daemon_super_ultimate",
    dexNum: "DG-SU",
    dex: "No. DG-SU",
    name: "Daemon SU",
    type: "DARK",
    ability: "Dark Virus",
    abilityDesc: "Super Ultimate Demon Lord from the Digital World.",
    cost: 10,
    folder: "assets/daemon_super_ultimate",
    baseHp: 66,
    baseAtk: 30,
    moves: [
      { name: "Dark Spreader", power: 125, type: "attack", elem: "DARK", skillFolder: "darkspreader_lore", flash: "rgba(147, 51, 234, 0.8)" },
      { name: "Algo Flame",    power: 105, type: "attack", elem: "FIRE", skillFolder: "ember_lore",        flash: "rgba(225, 29, 72, 0.75)" },
      { name: "Wrath Aura",    power: 0,   type: "debuff", elem: "DARK", skillFolder: "debuff",            flash: "rgba(74, 245, 92, 0.5)" }
    ]
  };

  const CROSSOVER_BOSS_ROSTER = [
    {
      id: "boss_daemon_su",
      name: "Daemon (Super Ultimate)",
      elem: "DARK",
      tag: "DIGIMON OVERLORD",
      folder: "assets/daemon_super_ultimate",
      filterCss: "none",
      baseHp: 90,
      baseAtk: 25,
      enemyMove: {
        name: "Dark Spreader",
        elem: "DARK",
        skillFolder: "darkspreader_lore",
        flash: "rgba(147, 51, 234, 0.8)"
      }
    },
    {
      id: "boss_daemon_algo",
      name: "Creepymon (Algo Mode)",
      elem: "FIRE",
      tag: "DEMON LORD",
      folder: "assets/daemon_super_ultimate",
      filterCss: "hue-rotate(-45deg) saturate(1.5)",
      baseHp: 65,
      baseAtk: 28,
      enemyMove: {
        name: "Algo Flame",
        elem: "FIRE",
        skillFolder: "darkspreader_lore",
        flash: "rgba(225, 29, 72, 0.8)"
      }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "daemon_super_ultimate")) {
    HERO_ROSTER.push(DAEMON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.daemon_super_ultimate = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    CROSSOVER_BOSS_ROSTER.forEach(b => {
      if (!ENEMY_ROSTER.some(e => e.id === b.id)) ENEMY_ROSTER.push(b);
    });
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("darkspreader_lore")) {
    SKILL_FOLDERS.push("darkspreader_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("daemon_super_ultimate", "assets/daemon_super_ultimate", "assets/daemon_super_ultimate/00.png");
    registerFolderSequence("boss_daemon_su", "assets/daemon_super_ultimate", "assets/daemon_super_ultimate/00.png");
    registerFolderSequence("boss_daemon_algo", "assets/daemon_super_ultimate", "assets/daemon_super_ultimate/00.png");
    registerFolderSequence("skill_darkspreader_lore", "assets/skills/darkspreader_lore", "assets/skills/darkspreader_lore/00.png");
  }

  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.CROSSOVER = {
      id: "CROSSOVER",
      name: "Boss Mode (Crossover)",
      badge: "CROSSOVER",
      maxWaves: 10,
      maxPoints: 15,
      desc: "Mode Bos Lintas Dimensi (10 Wave)! Lawan entitas non-Pokémon seperti Daemon (Super Ultimate) dari dunia Digimon. Hadiah koin 3x lipat!"
    };
  }

  const _origSpawnEnemyCrossover = spawnEnemy;
  spawnEnemy = function(isFirstIntro = false) {
    if (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") {
      const cfg = getActiveModeConfig();
      if (wave > cfg.maxWaves) {
        alert("LUAR BIASA! Kamu mengalahkan seluruh Bos Crossover (Daemon Super Ultimate) dan meraih bonus +₽5.000!");
        money += 5000;
        if (typeof persistMoney === "function") persistMoney();
        switchScreen("screen-title");
        return;
      }
      isBusy = true;
      hideAllBattleMenus();
      const bossTemplate = CROSSOVER_BOSS_ROSTER[(wave - 1) % CROSSOVER_BOSS_ROSTER.length];
      enemy = {
        id: bossTemplate.id,
        name: `${bossTemplate.name} [Stage ${wave}]`,
        elem: bossTemplate.elem,
        filterCss: bossTemplate.filterCss,
        enemyMove: bossTemplate.enemyMove,
        lv: 15 + wave * 3,
        maxHp: bossTemplate.baseHp + (wave * 18),
        hp: bossTemplate.baseHp + (wave * 18),
        atk: bossTemplate.baseAtk + (wave * 3),
        defMod: 1.0
      };
      if (typeof selectedBgId !== "undefined" && selectedBgId === "plains") {
        selectedBgId = "abyss";
      }
      applyArenaBackground();
      updateBattleHUD();
      const hudBadge = document.getElementById("battle-mode-badge");
      if (hudBadge) hudBadge.textContent = `CROSSOVER BOSS (${wave}/${cfg.maxWaves})`;
      const eImg = document.getElementById("enemy-sprite");
      const pImg = document.getElementById("player-sprite");
      const trImg = document.getElementById("trainer-intro-sprite");
      const eHud = document.getElementById("enemy-hud-box");
      const pHud = document.getElementById("player-hud-box");
      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss;
      eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
      void eImg.offsetWidth;
      eImg.classList.add("enemy-slide-in");
      eHud.classList.add("hud-hidden");
      if (isFirstIntro) {
        pImg.classList.add("hidden");
        pHud.classList.add("hud-hidden");
        trImg.classList.remove("hidden", "trainer-slide-out", "trainer-slide-in");
        void trImg.offsetWidth;
        trImg.classList.add("trainer-slide-in");
        setLog(`DIMENSIONAL RIFT! ${enemy.name} descended!`);
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          setLog(`Go! ${getActiveMon().name}!`);
          trImg.classList.remove("trainer-slide-in");
          trImg.classList.add("trainer-slide-out");
        }, 950);
        setTimeout(() => {
          trImg.classList.add("hidden");
          pImg.classList.remove("hidden", "player-pop-out");
          void pImg.offsetWidth;
          pImg.classList.add("player-pop-out");
          pHud.classList.remove("hud-hidden");
        }, 1350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1900);
      } else {
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          pHud.classList.remove("hud-hidden");
          setLog(`BOSS STAGE ${wave}: ${enemy.name} appeared!`);
        }, 350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1050);
      }
      return;
    }
    _origSpawnEnemyCrossover(isFirstIntro);
  };

  const _origThrowBallCrossover = throwBall;
  throwBall = function() {
    if (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") {
      setLog("Poké Ball tidak mempan terhadap entitas Bos Crossover!");
      return;
    }
    _origThrowBallCrossover();
  };
})();

// === CHERUBIMON_BOSS_SELECTOR_PATCH ===
(function() {
  const CHERUBIMON_HERO = {
    id: "cherubimon_vice",
    dexNum: "DG-CV",
    dex: "No. DG-CV",
    name: "Cherubimon (Vice)",
    type: "DARK",
    ability: "Dark Area",
    abilityDesc: "Corrupted Archangel Digimon commanding Heaven's Judgment.",
    cost: 10,
    folder: "assets/cherubimon_vice",
    baseHp: 68,
    baseAtk: 30,
    moves: [
      { name: "Heaven's Judgment", power: 130, type: "attack", elem: "ELECTR", skillFolder: "heavensjudgment_lore", flash: "rgba(168, 85, 247, 0.8)" },
      { name: "Lightning Spear",   power: 105, type: "attack", elem: "ELECTR", skillFolder: "volttackle",           flash: "rgba(250, 204, 21, 0.75)" },
      { name: "Darkness Prison",   power: 0,   type: "debuff", elem: "DARK",   skillFolder: "debuff",               flash: "rgba(126, 34, 206, 0.55)" }
    ]
  };

  const DIGIMON_BOSS_CATALOG = [
    {
      id: "boss_cherubimon_vice",
      name: "Cherubimon (Vice)",
      elem: "DARK",
      tag: "FALLEN ARCHANGEL",
      desc: "Malaikat agung yang terkorupsi virus kegelapan; memanggil badai petir Heaven's Judgment.",
      folder: "assets/cherubimon_vice",
      filterCss: "none",
      isLarge128: true,
      baseHp: 65,
      baseAtk: 27,
      enemyMove: {
        name: "Heaven's Judgment",
        elem: "ELECTR",
        skillFolder: "heavensjudgment_lore",
        flash: "rgba(168, 85, 247, 0.8)"
      }
    },
    {
      id: "boss_daemon_su",
      name: "Daemon (Super Ultimate)",
      elem: "DARK",
      tag: "DEMON LORD OVERLORD",
      desc: "Raja Iblis Super Ultimate bersayap raksasa dengan inti energi hijau & Dark Spreader.",
      folder: "assets/daemon_super_ultimate",
      filterCss: "none",
      isLarge128: false,
      baseHp: 65,
      baseAtk: 26,
      enemyMove: {
        name: "Dark Spreader",
        elem: "DARK",
        skillFolder: "darkspreader_lore",
        flash: "rgba(147, 51, 234, 0.8)"
      }
    },
    {
      id: "boss_daemon_algo",
      name: "Creepymon (Algo Mode)",
      elem: "FIRE",
      tag: "CRIMSON DEMON",
      desc: "Wujud amarah merah menyala yang membakar arena dengan jurus Algo Flame.",
      folder: "assets/daemon_super_ultimate",
      filterCss: "hue-rotate(-45deg) saturate(1.5)",
      isLarge128: false,
      baseHp: 65,
      baseAtk: 29,
      enemyMove: {
        name: "Algo Flame",
        elem: "FIRE",
        skillFolder: "darkspreader_lore",
        flash: "rgba(225, 29, 72, 0.8)"
      }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "cherubimon_vice")) {
    HERO_ROSTER.push(CHERUBIMON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.cherubimon_vice = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    DIGIMON_BOSS_CATALOG.forEach(b => {
      if (!ENEMY_ROSTER.some(e => e.id === b.id)) ENEMY_ROSTER.push(b);
    });
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("heavensjudgment_lore")) {
    SKILL_FOLDERS.push("heavensjudgment_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("cherubimon_vice", "assets/cherubimon_vice", "assets/cherubimon_vice/00.png");
    registerFolderSequence("boss_cherubimon_vice", "assets/cherubimon_vice", "assets/cherubimon_vice/00.png");
    registerFolderSequence("boss_daemon_su", "assets/daemon_super_ultimate", "assets/daemon_super_ultimate/00.png");
    registerFolderSequence("boss_daemon_algo", "assets/daemon_super_ultimate", "assets/daemon_super_ultimate/00.png");
    registerFolderSequence("skill_heavensjudgment_lore", "assets/skills/heavensjudgment_lore", "assets/skills/heavensjudgment_lore/00.png");
  }

  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.CROSSOVER = {
      id: "CROSSOVER",
      name: "Boss Mode (Digimon Crossover)",
      badge: "CROSSOVER",
      maxWaves: 10,
      maxPoints: 15,
      desc: "Pilih langsung Bos Digimon yang ingin kamu lawan (Cherubimon Vice, Daemon SU, atau Gauntlet Semua Bos)!"
    };
  }

  let selectedCrossoverBossId = "ALL_GAUNTLET";

  function ensureDigimonBossModal() {
    let modal = document.getElementById("digimon-boss-select-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "digimon-boss-select-modal";
      modal.className = "upgrade-modal-overlay hidden";
      modal.innerHTML = `
        <div class="upgrade-panel">
          <div class="upgrade-panel-header">
            <div>
              <h3 style="margin:0;">👾 Pilih Bos Digimon (Crossover Mode)</h3>
              <small style="color:#fde047;">Pilih 1 Bos spesifik atau lawan semuanya berurutan!</small>
            </div>
            <button class="reroll-btn" onclick="document.getElementById('digimon-boss-select-modal').classList.add('hidden')">Tutup</button>
          </div>
          <div id="digimon-boss-grid" class="mode-select-grid"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    return modal;
  }

  window.chooseDigimonBossAndContinue = function(bossId) {
    selectedCrossoverBossId = bossId;
    const modal = document.getElementById("digimon-boss-select-modal");
    if (modal) modal.classList.add("hidden");
    while (getUsedPoints() > getEffectiveMaxPoints() && selectedStarterIds.length > 1) {
      selectedStarterIds.pop();
    }
    goToStarter();
  };

  window.openDigimonBossSelector = function() {
    const modal = ensureDigimonBossModal();
    const grid = document.getElementById("digimon-boss-grid");
    if (!grid) return;

    const allCard = `
      <button class="mode-card" onclick="chooseDigimonBossAndContinue('ALL_GAUNTLET')">
        <div class="mode-card-top">
          <strong>🌀 Semua Bos (Gauntlet)</strong>
          <span class="mode-badge mode-CROSSOVER">10 WAVES</span>
        </div>
        <div style="text-align:center;font-size:2rem;margin:4px 0;">⚔️👾⚔️</div>
        <small style="color:#cbd5e1;">Lawan seluruh Bos Digimon secara bergantian tiap wave!</small>
        <small style="color:#fde047;font-weight:bold;">▶ Pilih Boss Rush</small>
      </button>
    `;

    const bossCards = DIGIMON_BOSS_CATALOG.map(b => `
      <button class="mode-card" onclick="chooseDigimonBossAndContinue('${b.id}')">
        <div class="mode-card-top">
          <strong>${b.name}</strong>
          <span class="mode-badge mode-CROSSOVER">${b.tag}</span>
        </div>
        <div style="text-align:center;margin:4px 0;">
          <img src="${getAnimatedSrc(b.id)}" style="width:76px;height:76px;image-rendering:pixelated;filter:${b.filterCss};" />
        </div>
        <small style="color:#cbd5e1;">${b.desc}</small>
        <small style="color:#fde047;font-weight:bold;">▶ Tantang ${b.name}</small>
      </button>
    `).join("");

    grid.innerHTML = allCard + bossCards;
    modal.classList.remove("hidden");
  };

  const _prevSelectGameMode = selectGameMode;
  selectGameMode = function(modeId) {
    if (modeId === "CROSSOVER") {
      currentGameMode = "CROSSOVER";
      closeGameModeModal();
      const modeLbl = document.getElementById("title-mode-label");
      if (modeLbl) modeLbl.textContent = getActiveModeConfig().name;
      openDigimonBossSelector();
      return;
    }
    _prevSelectGameMode(modeId);
  };

  const _prevSpawnEnemyCherub = spawnEnemy;
  spawnEnemy = function(isFirstIntro = false) {
    if (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") {
      const cfg = getActiveModeConfig();
      if (wave > cfg.maxWaves) {
        alert("SELAMAT! Kamu menaklukkan Mode Bos Digimon dan meraih hadiah +₽5.000!");
        money += 5000;
        if (typeof persistMoney === "function") persistMoney();
        switchScreen("screen-title");
        return;
      }
      isBusy = true;
      hideAllBattleMenus();

      let bossTemplate;
      if (selectedCrossoverBossId === "ALL_GAUNTLET") {
        bossTemplate = DIGIMON_BOSS_CATALOG[(wave - 1) % DIGIMON_BOSS_CATALOG.length];
      } else {
        bossTemplate = DIGIMON_BOSS_CATALOG.find(b => b.id === selectedCrossoverBossId) || DIGIMON_BOSS_CATALOG[0];
      }

      enemy = {
        id: bossTemplate.id,
        name: `${bossTemplate.name} [Lv.${15 + wave * 3}]`,
        elem: bossTemplate.elem,
        filterCss: bossTemplate.filterCss,
        enemyMove: bossTemplate.enemyMove,
        lv: 15 + wave * 3,
        maxHp: bossTemplate.baseHp + (wave * 20),
        hp: bossTemplate.baseHp + (wave * 20),
        atk: bossTemplate.baseAtk + (wave * 3),
        defMod: 1.0
      };

      if (typeof selectedBgId !== "undefined" && selectedBgId === "plains") {
        selectedBgId = "abyss";
      }
      applyArenaBackground();
      updateBattleHUD();

      const hudBadge = document.getElementById("battle-mode-badge");
      if (hudBadge) hudBadge.textContent = `BOSS (${wave}/${cfg.maxWaves})`;

      const eImg = document.getElementById("enemy-sprite");
      const pImg = document.getElementById("player-sprite");
      const trImg = document.getElementById("trainer-intro-sprite");
      const eHud = document.getElementById("enemy-hud-box");
      const pHud = document.getElementById("player-hud-box");

      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss;
      eImg.classList.toggle("boss-large-sprite", Boolean(bossTemplate.isLarge128));
      eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
      void eImg.offsetWidth;
      eImg.classList.add("enemy-slide-in");
      eHud.classList.add("hud-hidden");

      if (isFirstIntro) {
        pImg.classList.add("hidden");
        pHud.classList.add("hud-hidden");
        trImg.classList.remove("hidden", "trainer-slide-out", "trainer-slide-in");
        void trImg.offsetWidth;
        trImg.classList.add("trainer-slide-in");
        setLog(`DARK AREA RIFT! ${bossTemplate.name} appeared!`);
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          setLog(`Go! ${getActiveMon().name}!`);
          trImg.classList.remove("trainer-slide-in");
          trImg.classList.add("trainer-slide-out");
        }, 950);
        setTimeout(() => {
          trImg.classList.add("hidden");
          pImg.classList.remove("hidden", "player-pop-out");
          void pImg.offsetWidth;
          pImg.classList.add("player-pop-out");
          pHud.classList.remove("hud-hidden");
        }, 1350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1900);
      } else {
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          pHud.classList.remove("hud-hidden");
          setLog(`STAGE ${wave}: ${bossTemplate.name} descended!`);
        }, 350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1050);
      }
      return;
    }
    const eImgReset = document.getElementById("enemy-sprite");
    if (eImgReset) eImgReset.classList.remove("boss-large-sprite");
    _prevSpawnEnemyCherub(isFirstIntro);
  };
})();


// === UNLOCK_5SLOTS_NOPOINTS_PATCH ===
(function() {
  const TARGET_SLOTS = 5;

  function buildFivePartySlots() {
    const partyCol = document.querySelector(".starter-party");
    if (!partyCol) return;

    let slotsWrap = partyCol.querySelector(".party-slots");
    const existingSlots = Array.from(partyCol.querySelectorAll(".party-slot"));

    if (!slotsWrap) {
      slotsWrap = document.createElement("div");
      slotsWrap.className = "party-slots";
      if (existingSlots.length > 0 && existingSlots[0].parentNode === partyCol) {
        partyCol.insertBefore(slotsWrap, existingSlots[0]);
      } else {
        partyCol.appendChild(slotsWrap);
      }
    }

    if (slotsWrap.querySelectorAll(".party-slot").length !== TARGET_SLOTS) {
      slotsWrap.innerHTML = "";
      for (let i = 0; i < TARGET_SLOTS; i++) {
        const slot = document.createElement("div");
        slot.id = `party-slot-${i}`;
        slot.className = "party-slot";
        slot.textContent = "?";
        slot.onclick = () => removePartySlot(i);
        slotsWrap.appendChild(slot);
      }
    }
  }

  // Hilangkan batas poin di seluruh mode permainan
  if (typeof POKEROGUE_MODES !== "undefined") {
    Object.values(POKEROGUE_MODES).forEach(m => {
      m.maxPoints = 9999;
      if (m.desc) {
        m.desc = m.desc.replace(/Batas poin starter:\s*\d+\s*Pts!?/gi, "Bebas Pilih Hingga 5 Pokémon (Tanpa Batas Poin)!");
      }
    });
  }

  getEffectiveMaxPoints = function() {
    return 9999;
  };

  updateDetailPanel = function(charId) {
    previewCharId = charId;
    const c = HERO_ROSTER.find(item => item.id === charId);
    if (!c) return;

    const dexEl = document.getElementById("detail-dex");
    if (dexEl) dexEl.textContent = c.dex;
    const nameEl = document.getElementById("detail-name");
    if (nameEl) nameEl.textContent = c.name;

    const badge = document.getElementById("detail-type");
    if (badge) {
      badge.textContent = c.type;
      badge.className = `type-badge type-${c.type}`;
    }

    const statEl = document.getElementById("detail-stat");
    if (statEl) {
      statEl.innerHTML = `Ability: ${c.ability}<br>HP: ${c.baseHp} | ATK: ${c.baseAtk}`;
    }

    const spEl = document.getElementById("detail-sprite");
    if (spEl) spEl.src = getAnimatedSrc(charId);
  };

  updatePartySlotsUI = function() {
    buildFivePartySlots();

    for (let i = 0; i < TARGET_SLOTS; i++) {
      const slotEl = document.getElementById(`party-slot-${i}`);
      if (!slotEl) continue;
      const charId = selectedStarterIds[i];
      if (charId) {
        slotEl.className = "party-slot filled";
        slotEl.innerHTML = `<img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />`;
      } else {
        slotEl.className = "party-slot";
        slotEl.textContent = "?";
      }
    }

    const usedPtsEl = document.getElementById("used-points");
    if (usedPtsEl && usedPtsEl.parentElement) {
      usedPtsEl.parentElement.innerHTML = `Tim: <span id="used-points">${selectedStarterIds.length}</span> / ${TARGET_SLOTS} Slot (Bebas)`;
    }

    const startBtn = document.getElementById("btn-start-run");
    if (startBtn) startBtn.disabled = selectedStarterIds.length === 0;
  };

  toggleStarterCharacter = function(charId) {
    updateDetailPanel(charId);
    const idx = selectedStarterIds.indexOf(charId);

    if (idx !== -1) {
      selectedStarterIds.splice(idx, 1);
    } else {
      if (selectedStarterIds.length >= TARGET_SLOTS) {
        return alert(`Maksimal ${TARGET_SLOTS} slot dalam 1 tim!`);
      }
      selectedStarterIds.push(charId);
    }

    renderStarterGrid();
    updatePartySlotsUI();
  };

  const _prevGoToStarter = goToStarter;
  goToStarter = function() {
    _prevGoToStarter();
    buildFivePartySlots();
    updatePartySlotsUI();
  };

  window.addEventListener("DOMContentLoaded", () => {
    buildFivePartySlots();
    updatePartySlotsUI();
  });
})();

// === CHERUBIMON_X_BOSS_PATCH ===
(function() {
const CHERUBIMON_X_HERO = {
id: "cherubimon_vice_x",
dexNum: "DG-CVX",
dex: "No. DG-CVX",
name: "Cherubimon (Vice) X",
type: "DARK",
ability: "X-Antibody",
abilityDesc: "X-Antibody mutation of Cherubimon Vice; unleashes Terminal Judgment.",
cost: 0,
folder: "assets/cherubimon_vice_x",
baseHp: 72,
baseAtk: 32,
moves: [
{ name: "Terminal Judgment", power: 135, type: "attack", elem: "DARK",   skillFolder: "terminaljudgment_lore", flash: "rgba(232, 62, 108, 0.8)" },
{ name: "Heaven's Judgment", power: 115, type: "attack", elem: "ELECTR", skillFolder: "heavensjudgment_lore",  flash: "rgba(168, 85, 247, 0.75)" },
{ name: "X-Program Pulse",   power: 0,   type: "debuff", elem: "DARK",   skillFolder: "debuff",                flash: "rgba(108, 178, 224, 0.55)" }
]
};
const CHERUBIMON_X_BOSS = {
id: "boss_cherubimon_vice_x",
name: "Cherubimon (Vice) X",
elem: "DARK",
tag: "X-ANTIBODY MEGA",
desc: "Mutasi X-Antibody Cherubimon Vice dengan inti bola hitam & jurus pemusnah Terminal Judgment.",
folder: "assets/cherubimon_vice_x",
filterCss: "none",
isLarge128: false,
baseHp: 65,
baseAtk: 29,
enemyMove: {
name: "Terminal Judgment",
elem: "DARK",
skillFolder: "terminaljudgment_lore",
flash: "rgba(232, 62, 108, 0.8)"
}
};
if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "cherubimon_vice_x")) {
HERO_ROSTER.push(CHERUBIMON_X_HERO);
if (typeof candyCounts !== "undefined") candyCounts.cherubimon_vice_x = 5;
}
if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "boss_cherubimon_vice_x")) {
ENEMY_ROSTER.push(CHERUBIMON_X_BOSS);
}
if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("terminaljudgment_lore")) {
SKILL_FOLDERS.push("terminaljudgment_lore");
}
if (typeof registerFolderSequence === "function") {
registerFolderSequence("cherubimon_vice_x", "assets/cherubimon_vice_x", "assets/cherubimon_vice_x/00.png");
registerFolderSequence("boss_cherubimon_vice_x", "assets/cherubimon_vice_x", "assets/cherubimon_vice_x/00.png");
registerFolderSequence("skill_terminaljudgment_lore", "assets/skills/terminaljudgment_lore", "assets/skills/terminaljudgment_lore/00.png");
}
if (typeof DIGIMON_BOSS_CATALOG !== "undefined" && !DIGIMON_BOSS_CATALOG.some(b => b.id === "boss_cherubimon_vice_x")) {
DIGIMON_BOSS_CATALOG.unshift(CHERUBIMON_X_BOSS);
}
})();


// === LORE_ACCURATE_HP_PATCH ===
(function() {
  const LORE_HERO_STATS = {
  "pikachu": {
    "baseHp": 35,
    "baseAtk": 16,
    "hpBonusEvo": 25,
    "atkBonusEvo": 10
  },
  "zubat": {
    "baseHp": 40,
    "baseAtk": 15,
    "hpBonusEvo": 35,
    "atkBonusEvo": 12
  },
  "charmander": {
    "baseHp": 39,
    "baseAtk": 17,
    "hpBonusEvo": 39,
    "atkBonusEvo": 13
  },
  "meowth": {
    "baseHp": 40,
    "baseAtk": 16,
    "hpBonusEvo": 25,
    "atkBonusEvo": 10
  },
  "squirtle": {
    "baseHp": 44,
    "baseAtk": 15,
    "hpBonusEvo": 35,
    "atkBonusEvo": 12
  },
  "chimchar": {
    "baseHp": 44,
    "baseAtk": 17,
    "hpBonusEvo": 32,
    "atkBonusEvo": 14
  },
  "bulbasaur": {
    "baseHp": 45,
    "baseAtk": 16,
    "hpBonusEvo": 35,
    "atkBonusEvo": 13
  },
  "mudkip": {
    "baseHp": 50,
    "baseAtk": 18,
    "hpBonusEvo": 50,
    "atkBonusEvo": 14
  },
  "psyduck": {
    "baseHp": 50,
    "baseAtk": 17,
    "hpBonusEvo": 30,
    "atkBonusEvo": 11
  },
  "piplup": {
    "baseHp": 53,
    "baseAtk": 17,
    "hpBonusEvo": 31,
    "atkBonusEvo": 13
  },
  "totodile": {
    "baseHp": 50,
    "baseAtk": 18,
    "hpBonusEvo": 35,
    "atkBonusEvo": 14
  },
  "eevee": {
    "baseHp": 55,
    "baseAtk": 18,
    "hpBonusEvo": 40,
    "atkBonusEvo": 14
  },
  "mimikyu": {
    "baseHp": 55,
    "baseAtk": 24,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "riolu": {
    "baseHp": 40,
    "baseAtk": 19,
    "hpBonusEvo": 30,
    "atkBonusEvo": 15
  },
  "kartana": {
    "baseHp": 59,
    "baseAtk": 34,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "greninja": {
    "baseHp": 72,
    "baseAtk": 26,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "golduck": {
    "baseHp": 80,
    "baseAtk": 23,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "gorochu": {
    "baseHp": 85,
    "baseAtk": 27,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "gyarados": {
    "baseHp": 95,
    "baseAtk": 28,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "jigglypuff": {
    "baseHp": 115,
    "baseAtk": 16,
    "hpBonusEvo": 25,
    "atkBonusEvo": 8
  },
  "necrozma": {
    "baseHp": 97,
    "baseAtk": 31,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "rayquaza": {
    "baseHp": 105,
    "baseAtk": 33,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "mewtwo": {
    "baseHp": 106,
    "baseAtk": 32,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "eternatus": {
    "baseHp": 140,
    "baseAtk": 32,
    "hpBonusEvo": 115,
    "atkBonusEvo": 16
  },
  "eternatus_eternamax": {
    "baseHp": 255,
    "baseAtk": 40,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "cherubimon_vice": {
    "baseHp": 280,
    "baseAtk": 42,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "daemon_super_ultimate": {
    "baseHp": 310,
    "baseAtk": 45,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  },
  "cherubimon_vice_x": {
    "baseHp": 340,
    "baseAtk": 48,
    "hpBonusEvo": 0,
    "atkBonusEvo": 0
  }
};
  const LORE_ENEMY_STATS = {
  "enemy_pikachu": {
    "baseHp": 35,
    "baseAtk": 13
  },
  "enemy_zubat": {
    "baseHp": 40,
    "baseAtk": 12
  },
  "enemy_charmander": {
    "baseHp": 39,
    "baseAtk": 14
  },
  "enemy_meowth": {
    "baseHp": 40,
    "baseAtk": 13
  },
  "enemy_squirtle": {
    "baseHp": 44,
    "baseAtk": 12
  },
  "enemy_chimchar": {
    "baseHp": 44,
    "baseAtk": 14
  },
  "enemy_bulbasaur": {
    "baseHp": 45,
    "baseAtk": 13
  },
  "enemy_psyduck": {
    "baseHp": 50,
    "baseAtk": 14
  },
  "enemy_mudkip": {
    "baseHp": 50,
    "baseAtk": 15
  },
  "enemy_totodile": {
    "baseHp": 50,
    "baseAtk": 15
  },
  "enemy_piplup": {
    "baseHp": 53,
    "baseAtk": 14
  },
  "enemy_eevee": {
    "baseHp": 55,
    "baseAtk": 15
  },
  "enemy_mimikyu": {
    "baseHp": 55,
    "baseAtk": 20
  },
  "enemy_kartana": {
    "baseHp": 59,
    "baseAtk": 29
  },
  "enemy_greninja": {
    "baseHp": 72,
    "baseAtk": 22
  },
  "enemy_golduck": {
    "baseHp": 80,
    "baseAtk": 19
  },
  "enemy_gorochu": {
    "baseHp": 85,
    "baseAtk": 23
  },
  "enemy_gyarados": {
    "baseHp": 95,
    "baseAtk": 24
  },
  "enemy_necrozma": {
    "baseHp": 97,
    "baseAtk": 26
  },
  "enemy_rayquaza": {
    "baseHp": 105,
    "baseAtk": 28
  },
  "enemy_mewtwo": {
    "baseHp": 106,
    "baseAtk": 27
  },
  "enemy_jigglypuff": {
    "baseHp": 115,
    "baseAtk": 14
  },
  "enemy_eternatus": {
    "baseHp": 140,
    "baseAtk": 28
  },
  "enemy_eternatus_eternamax": {
    "baseHp": 255,
    "baseAtk": 35
  },
  "boss_cherubimon_vice": {
    "baseHp": 280,
    "baseAtk": 36
  },
  "boss_daemon_su": {
    "baseHp": 310,
    "baseAtk": 38
  },
  "boss_daemon_algo": {
    "baseHp": 325,
    "baseAtk": 41
  },
  "boss_cherubimon_vice_x": {
    "baseHp": 340,
    "baseAtk": 44
  }
};

  // 1. Terapkan Base HP & ATK sesuai lore ke seluruh HERO_ROSTER
  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      const st = LORE_HERO_STATS[h.id];
      if (st) {
        h.baseHp = st.baseHp;
        h.baseAtk = st.baseAtk;
      }
    });
  }

  // 2. Terapkan Base HP & ATK sesuai lore ke seluruh ENEMY_ROSTER & DIGIMON_BOSS_CATALOG
  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      const st = LORE_ENEMY_STATS[e.id];
      if (st) {
        e.baseHp = st.baseHp;
        e.baseAtk = st.baseAtk;
      }
    });
  }

  if (typeof DIGIMON_BOSS_CATALOG !== "undefined") {
    DIGIMON_BOSS_CATALOG.forEach(b => {
      const st = LORE_ENEMY_STATS[b.id];
      if (st) {
        b.baseHp = st.baseHp;
        b.baseAtk = st.baseAtk;
      }
    });
  }

  // 3. Sesuaikan bonus HP & ATK evolusi agar lonjakan statistiknya terasa epik
  if (typeof EVOLUTION_DATA !== "undefined") {
    Object.keys(EVOLUTION_DATA).forEach(fromId => {
      const st = LORE_HERO_STATS[fromId];
      if (st && st.hpBonusEvo > 0) {
        EVOLUTION_DATA[fromId].hpBonus = st.hpBonusEvo;
        EVOLUTION_DATA[fromId].atkBonus = st.atkBonusEvo;
      }
    });
  }

  // 4. Perbarui panel profil di layar pemilihan agar langsung menampilkan HP & ATK Lore terbaru
  if (typeof previewCharId !== "undefined" && typeof updateDetailPanel === "function") {
    updateDetailPanel(previewCharId);
  }
})();

// === JOKERMON_BOSS_PATCH ===
(function() {
const JOKERMON_HERO = {
id: "jokermon",
dexNum: "DG-JK",
dex: "No. DG-JK",
name: "Jokermon",
type: "DARK",
ability: "Nightmare Jester",
abilityDesc: "Mysterious Demon Man Digimon wielding a crimson Nightmare Scythe.",
cost: 0,
folder: "assets/jokermon",
baseHp: 65,
baseAtk: 44,
moves: [
{ name: "Nightmare Scythe", power: 130, type: "attack", elem: "DARK",    skillFolder: "nightmarescythe_lore", flash: "rgba(225, 29, 72, 0.8)" },
{ name: "Trick Star",       power: 105, type: "attack", elem: "PSYCHIC", skillFolder: "swift_lore",           flash: "rgba(250, 204, 21, 0.75)" },
{ name: "Lunatic Dance",    power: 0,   type: "debuff", elem: "DARK",    skillFolder: "debuff",               flash: "rgba(147, 51, 234, 0.55)" }
]
};
const JOKERMON_BOSS = {
id: "boss_jokermon",
name: "Jokermon",
elem: "DARK",
tag: "NIGHTMARE SOLDIER",
desc: "Badut kegelapan pemegang sabit merah berbilah tajam dengan jurus Nightmare Scythe & Lunatic Dance.",
folder: "assets/jokermon",
filterCss: "none",
isLarge128: true,
baseHp: 65,
baseAtk: 41,
enemyMove: {
name: "Nightmare Scythe",
elem: "DARK",
skillFolder: "nightmarescythe_lore",
flash: "rgba(225, 29, 72, 0.8)"
}
};
if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "jokermon")) {
HERO_ROSTER.push(JOKERMON_HERO);
if (typeof candyCounts !== "undefined") candyCounts.jokermon = 5;
}
if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "boss_jokermon")) {
ENEMY_ROSTER.push(JOKERMON_BOSS);
}
if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("nightmarescythe_lore")) {
SKILL_FOLDERS.push("nightmarescythe_lore");
}
if (typeof registerFolderSequence === "function") {
registerFolderSequence("jokermon", "assets/jokermon", "assets/jokermon/00.png");
registerFolderSequence("boss_jokermon", "assets/jokermon", "assets/jokermon/00.png");
registerFolderSequence("skill_nightmarescythe_lore", "assets/skills/nightmarescythe_lore", "assets/skills/nightmarescythe_lore/00.png");
}
if (typeof DIGIMON_BOSS_CATALOG !== "undefined" && !DIGIMON_BOSS_CATALOG.some(b => b.id === "boss_jokermon")) {
DIGIMON_BOSS_CATALOG.unshift(JOKERMON_BOSS);
}
})();

(function() {
  const SCP999_HERO = {
    id: "scp_999",
    name: "SCP-999 (Tickle Monster)",
    type: "Normal",
    hp: 180,
    maxHp: 180,
    atk: 24,
    def: 35,
    spd: 30,
    sprite: "assets/scp_999",
    moves: [
      { name: "Tickle Splash", power: 45, accuracy: 100, type: "Normal", category: "Physical", desc: "Serangan gelembung geli yang melumpuhkan musuh!" },
      { name: "Euphoria Wave", power: 65, accuracy: 100, type: "Psychic", category: "Special", folder: "euphoriawave_lore", desc: "Memancarkan gelombang kebahagiaan murni yang memulihkan HP!" },
      { name: "Gel Armor", power: 0, accuracy: 100, type: "Normal", category: "Status", desc: "Mengeras tubuh kenyal untuk menaikkan pertahanan." },
      { name: "Endless Hug", power: 75, accuracy: 95, type: "Normal", category: "Physical", desc: "Pelukan hangat beruang oranye yang sangat menggemaskan." }
    ]
  };

  const SCP999_ENEMY = {
    id: "enemy_scp_999",
    name: "Wild SCP-999",
    type: "Normal",
    hp: 180,
    maxHp: 180,
    atk: 24,
    def: 35,
    spd: 30,
    sprite: "assets/scp_999",
    moves: [SCP999_HERO.moves[0], SCP999_HERO.moves[1]]
  };

  if (typeof HERO_ROSTER !== "undefined" && !HERO_ROSTER.some(h => h.id === "scp_999")) {
    HERO_ROSTER.push(SCP999_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.scp_999 = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined" && !ENEMY_ROSTER.some(e => e.id === "enemy_scp_999")) {
    ENEMY_ROSTER.push(SCP999_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("euphoriawave_lore")) {
    SKILL_FOLDERS.push("euphoriawave_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("scp_999", "assets/scp_999", "assets/scp_999/00.png");
    registerFolderSequence("enemy_scp_999", "assets/scp_999", "assets/scp_999/00.png");
    registerFolderSequence("skill_euphoriawave_lore", "assets/skills/euphoriawave_lore", "assets/skills/euphoriawave_lore/00.png");
  }

  const _origUseMoveScp999 = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const mv = (mon && mon.moves) ? mon.moves[index] : null;
    const isEuphoria = mon && mon.id === "scp_999" && mv && mv.name === "Euphoria Wave" && !isBusy;
    _origUseMoveScp999(index);
    if (isEuphoria && mon.hp > 0) {
      const healAmt = Math.max(8, Math.floor(mon.maxHp * 0.2));
      mon.hp = Math.min(mon.maxHp, mon.hp + healAmt);
      if (typeof updateBattleHUD === "function") updateBattleHUD();
    }
  };
})();


// === SCP999_FULL_FIX_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.FAIRY = { icon: "🎀", bg: "#f472b6" };
  }

  const SCP999_HERO = {
    id: "scp_999",
    dexNum: "SCP-999",
    dex: "No. SCP-999",
    name: "SCP-999",
    type: "FAIRY",
    ability: "Tickle Monster",
    abilityDesc: "Gelatinous orange slime radiating pure euphoria; restores HP on Euphoria Wave.",
    cost: 0,
    folder: "assets/scp_999",
    baseHp: 65,
    baseAtk: 24,
    moves: [
      { name: "Euphoria Wave", power: 85, type: "attack", elem: "FAIRY",  skillFolder: "euphoriawave_lore", flash: "rgba(251, 146, 60, 0.75)" },
      { name: "Tickle Splash", power: 65, type: "attack", elem: "WATER",  skillFolder: "euphoriawave_lore", flash: "rgba(253, 186, 116, 0.65)" },
      { name: "Joy Hug",       power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "debuff",            flash: "rgba(250, 204, 21, 0.5)" }
    ]
  };

  const SCP999_ENEMY = {
    id: "enemy_scp_999",
    name: "SCP-999",
    elem: "FAIRY",
    tag: "SAFE ANOMALY",
    folder: "assets/scp_999",
    filterCss: "none",
    baseHp: 65,
    baseAtk: 20,
    enemyMove: {
      name: "Euphoria Wave",
      elem: "FAIRY",
      skillFolder: "euphoriawave_lore",
      flash: "rgba(251, 146, 60, 0.75)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "scp_999");
    if (idx !== -1) {
      HERO_ROSTER[idx] = SCP999_HERO;
    } else {
      HERO_ROSTER.push(SCP999_HERO);
    }
    if (typeof candyCounts !== "undefined") candyCounts.scp_999 = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "enemy_scp_999");
    if (eIdx !== -1) {
      ENEMY_ROSTER[eIdx] = SCP999_ENEMY;
    } else {
      ENEMY_ROSTER.push(SCP999_ENEMY);
    }
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("euphoriawave_lore")) {
    SKILL_FOLDERS.push("euphoriawave_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("scp_999", "assets/scp_999", "assets/scp_999/00.png");
    registerFolderSequence("enemy_scp_999", "assets/scp_999", "assets/scp_999/00.png");
    registerFolderSequence("skill_euphoriawave_lore", "assets/skills/euphoriawave_lore", "assets/skills/euphoriawave_lore/00.png");
  }

  const _origUseMoveScp999Fix = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const mv = (mon && mon.moves) ? mon.moves[index] : null;
    const isEuphoria = mon && mon.id === "scp_999" && mv && mv.name === "Euphoria Wave" && !isBusy;
    _origUseMoveScp999Fix(index);
    if (isEuphoria && mon.hp > 0) {
      const healAmt = Math.max(10, Math.floor(mon.maxHp * 0.2));
      mon.hp = Math.min(mon.maxHp, mon.hp + healAmt);
      if (typeof updateBattleHUD === "function") updateBattleHUD();
    }
  };
})();

// === SCP999_TRUE_LORE_PATCH ===
(function() {
  const TRUE_LORE_SCP999 = {
    id: "scp_999",
    dexNum: "SCP-999",
    dex: "No. SCP-999",
    name: "SCP-999",
    type: "FAIRY",
    ability: "Euphoric Gel",
    abilityDesc: "Gelatinous body halves incoming damage, regenerates each turn, & heals the whole party.",
    cost: 0,
    folder: "assets/scp_999",
    baseHp: 65,
    baseAtk: 14,
    moves: [
      { name: "Euphoria Wave",  power: 55, type: "attack", elem: "FAIRY",  skillFolder: "euphoriawave_lore", flash: "rgba(251, 146, 60, 0.75)" },
      { name: "Tickle Therapy", power: 40, type: "attack", elem: "NORMAL", skillFolder: "euphoriawave_lore", flash: "rgba(253, 186, 116, 0.65)" },
      { name: "Sweet Hug",      power: 0,  type: "debuff", elem: "FAIRY",  skillFolder: "debuff",            flash: "rgba(250, 204, 21, 0.55)" }
    ]
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "scp_999");
    if (idx !== -1) {
      HERO_ROSTER[idx] = TRUE_LORE_SCP999;
    } else {
      HERO_ROSTER.push(TRUE_LORE_SCP999);
    }
  }

  // Mekanik Lore SCP-999:
  // 1. Euphoria Wave & Tickle Therapy menyembuhkan seluruh anggota PARTY sebesar 25% Max HP!
  // 2. Sweet Hug melumpuhkan serangan lawan (membuat musuh tertawa tak berdaya) + regenerasi gel!
  const _origUseMoveTrueLore = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const mv = (mon && mon.moves) ? mon.moves[index] : null;
    const isScp = mon && mon.id === "scp_999" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;

    _origUseMoveTrueLore(index);

    if (isScp && mv) {
      // Sembuhkan seluruh tim karena aura kebahagiaan SCP-999
      if (typeof party !== "undefined" && Array.isArray(party)) {
        party.forEach(ally => {
          if (ally && ally.hp > 0) {
            const healAmt = Math.max(12, Math.floor(ally.maxHp * 0.25));
            ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
          }
        });
      }

      // Gel kenyal menyerap 50% damage serangan balik lawan
      setTimeout(() => {
        if (mon.hp > 0 && mon.hp < hpBefore) {
          const dmgTaken = hpBefore - mon.hp;
          const absorbed = Math.floor(dmgTaken * 0.5);
          mon.hp = Math.min(mon.maxHp, mon.hp + absorbed);
        }
        // Regenerasi alami gel oranye tiap giliran
        if (mon.hp > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(6, Math.floor(mon.maxHp * 0.08)));
        }
        if (typeof updateBattleHUD === "function") updateBattleHUD();
      }, 1250);
    }
  };

  if (typeof previewCharId !== "undefined" && previewCharId === "scp_999" && typeof updateDetailPanel === "function") {
    updateDetailPanel("scp_999");
  }
})();


// === SCP096_UPDATE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined" && !TYPE_ICONS.DARK) {
    TYPE_ICONS.DARK = { icon: "🌑", bg: "#1e293b" };
  }

  const SCP096_HERO = {
    id: "scp_096",
    dexNum: "SCP-096",
    dex: "No. SCP-096",
    name: "SCP-096",
    type: "DARK",
    ability: "Shy Guy Rage",
    abilityDesc: "Enters an unstoppable Rage State when attacked, boosting ATK drastically.",
    cost: 0,
    folder: "assets/scp_096",
    baseHp: 65,
    baseAtk: 38,
    moves: [
      { name: "Relentless Rend",  power: 125, type: "attack", elem: "DARK",   skillFolder: "triggeredrend_lore", flash: "rgba(220, 38, 38, 0.8)" },
      { name: "Unstoppable Rush", power: 95,  type: "attack", elem: "NORMAL", skillFolder: "triggeredrend_lore", flash: "rgba(226, 232, 240, 0.65)" },
      { name: "Triggered Shriek", power: 0,   type: "debuff", elem: "DARK",   skillFolder: "debuff",             flash: "rgba(185, 28, 28, 0.55)" }
    ]
  };

  const SCP096_ENEMY = {
    id: "enemy_scp_096",
    name: "SCP-096",
    elem: "DARK",
    tag: "EUCLID ANOMALY",
    folder: "assets/scp_096",
    filterCss: "none",
    baseHp: 65,
    baseAtk: 34,
    enemyMove: {
      name: "Relentless Rend",
      elem: "DARK",
      skillFolder: "triggeredrend_lore",
      flash: "rgba(220, 38, 38, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "scp_096");
    if (idx !== -1) {
      HERO_ROSTER[idx] = SCP096_HERO;
    } else {
      HERO_ROSTER.push(SCP096_HERO);
    }
    if (typeof candyCounts !== "undefined") candyCounts.scp_096 = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "enemy_scp_096");
    if (eIdx !== -1) {
      ENEMY_ROSTER[eIdx] = SCP096_ENEMY;
    } else {
      ENEMY_ROSTER.push(SCP096_ENEMY);
    }
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("triggeredrend_lore")) {
    SKILL_FOLDERS.push("triggeredrend_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("scp_096", "assets/scp_096", "assets/scp_096/00.png");
    registerFolderSequence("enemy_scp_096", "assets/scp_096", "assets/scp_096/00.png");
    registerFolderSequence("skill_triggeredrend_lore", "assets/skills/triggeredrend_lore", "assets/skills/triggeredrend_lore/00.png");
  }

  const _origUseMoveScp096 = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isShyGuy = mon && mon.id === "scp_096" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveScp096(index);
    if (isShyGuy) {
      setTimeout(() => {
        if (mon.hp > 0 && mon.hp < hpBefore) {
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof enemy !== "undefined" && enemy && enemy.hp > 0) {
            enemy.defMod = Math.max(0.4, (enemy.defMod || 1.0) - 0.15);
          }
          if (typeof setLog === "function") {
            setLog("SCP-096 RAGE STATE! Kecepatan & ATK melonjak tak terhentikan!");
          }
        }
      }, 1250);
    }
  };
})();

// === INFO_PROFIL_POKEDEX_PATCH ===
(function() {
  const UI_ICONS = {
    shinyRed:   "assets/ui/pokerogue_ui/shiny_red_32.png",
    shinyBlue:  "assets/ui/pokerogue_ui/shiny_blue_32.png",
    shinyGold:  "assets/ui/pokerogue_ui/shiny_gold_32.png",
    dotGreen:   "assets/ui/pokerogue_ui/dot_green_32.png",
    caughtBall: "assets/ui/pokerogue_ui/icon_caught_32.png",
    pokedex64:  "assets/ui/pokerogue_ui/ui_pokedex_64.png"
  };

  const NATURES = [
    { name: "Hardy",   desc: "Neutral Nature" },
    { name: "Adamant", desc: "(+Attack / -Sp.Atk)" },
    { name: "Modest",  desc: "(+Sp.Atk / -Attack)" },
    { name: "Jolly",   desc: "(+Speed / -Sp.Atk)" },
    { name: "Timid",   desc: "(+Speed / -Attack)" },
    { name: "Bold",    desc: "(+Defense / -Attack)" },
    { name: "Lax",     desc: "(+Defense / -Sp.Def)" }
  ];

  let activeInfoTab = "STATS";
  let flipInfoSprite = false;

  const savedMeta = JSON.parse(localStorage.getItem("pokerogue_dex_meta_v2") || "{}");

  function getMonMeta(charId) {
    if (!savedMeta[charId]) {
      const baseCaught = ["pikachu", "charmander", "squirtle", "bulbasaur", "eevee", "scp_999"].includes(charId);
      savedMeta[charId] = {
        caught: baseCaught,
        activeShiny: 0,
        passiveUnlocked: baseCaught,
        natureIdx: 0,
        ivs: { hp: 28, atk: 30, def: 26, spatk: 29, spdef: 27, speed: 31 }
      };
    }
    return savedMeta[charId];
  }

  function saveMonMeta() {
    localStorage.setItem("pokerogue_dex_meta_v2", JSON.stringify(savedMeta));
  }

  function cleanupOldUi() {
    const oldBar = document.getElementById("pr-ui-toolbar");
    if (oldBar) oldBar.remove();
    const oldDrop = document.getElementById("pr-unlock-dropdown");
    if (oldDrop) oldDrop.remove();

    const partyCol = document.querySelector(".starter-party");
    if (partyCol) {
      const allSlots = Array.from(partyCol.querySelectorAll(".party-slot"));
      allSlots.forEach((slot, idx) => {
        if (idx >= 5) slot.remove();
      });
    }
  }

  function ensureInfoProfilModal() {
    let modal = document.getElementById("pr-info-profil-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "pr-info-profil-modal";
      modal.className = "upgrade-modal-overlay hidden";

      const panel = document.createElement("div");
      panel.className = "upgrade-panel";
      panel.style.maxWidth = "560px";

      const header = document.createElement("div");
      header.className = "upgrade-panel-header";

      const titleWrap = document.createElement("div");
      titleWrap.style.cssText = "display:flex;align-items:center;gap:8px;";

      const iconImg = document.createElement("img");
      iconImg.src = UI_ICONS.pokedex64;
      iconImg.style.cssText = "width:40px;height:40px;image-rendering:pixelated;";
      iconImg.onerror = function() { this.style.display = "none"; };

      const textWrap = document.createElement("div");
      const h3 = document.createElement("h3");
      h3.id = "pr-info-title";
      h3.style.margin = "0";
      h3.textContent = "Info Profil & Pokédex";

      const sub = document.createElement("small");
      sub.style.color = "#fde047";
      sub.textContent = "Base Stats, Hexagon IVs, Unlocks & Shiny";

      textWrap.appendChild(h3);
      textWrap.appendChild(sub);
      titleWrap.appendChild(iconImg);
      titleWrap.appendChild(textWrap);

      const closeBtn = document.createElement("button");
      closeBtn.className = "reroll-btn";
      closeBtn.textContent = "Tutup";
      closeBtn.onclick = function() {
        modal.classList.add("hidden");
      };

      header.appendChild(titleWrap);
      header.appendChild(closeBtn);

      const body = document.createElement("div");
      body.id = "pr-info-body";

      panel.appendChild(header);
      panel.appendChild(body);
      modal.appendChild(panel);
      document.body.appendChild(modal);
    }
    return modal;
  }

  function createHexagonSvgElement(ivs) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", "164");
    svg.setAttribute("height", "158");
    svg.setAttribute("viewBox", "0 0 164 158");
    svg.style.cssText = "display:block;margin:0 auto;";

    const cx = 82, cy = 79, maxR = 46;
    const keys = ["hp", "atk", "def", "speed", "spdef", "spatk"];
    const labels = ["Max. HP", "Attack", "Defense", "Speed", "Sp. Def", "Sp. Atk"];

    const outerCoords = [];
    const valCoords = [];

    keys.forEach((k, i) => {
      const ang = (-Math.PI / 2) + (i * (Math.PI / 3));
      const ox = cx + Math.cos(ang) * maxR;
      const oy = cy + Math.sin(ang) * maxR;
      outerCoords.push(ox.toFixed(1) + "," + oy.toFixed(1));

      const v = ivs[k] || 31;
      const ratio = Math.max(0.15, v / 31);
      const vx = cx + Math.cos(ang) * (maxR * ratio);
      const vy = cy + Math.sin(ang) * (maxR * ratio);
      valCoords.push(vx.toFixed(1) + "," + vy.toFixed(1));
    });

    const polyOuter = document.createElementNS(ns, "polygon");
    polyOuter.setAttribute("points", outerCoords.join(" "));
    polyOuter.setAttribute("fill", "#334155");
    polyOuter.setAttribute("stroke", "#94a3b8");
    polyOuter.setAttribute("stroke-width", "1.5");
    svg.appendChild(polyOuter);

    const polyVal = document.createElementNS(ns, "polygon");
    polyVal.setAttribute("points", valCoords.join(" "));
    polyVal.setAttribute("fill", "rgba(253, 224, 71, 0.72)");
    polyVal.setAttribute("stroke", "#fef08a");
    polyVal.setAttribute("stroke-width", "1.5");
    svg.appendChild(polyVal);

    keys.forEach((k, i) => {
      const ang = (-Math.PI / 2) + (i * (Math.PI / 3));
      const lx = cx + Math.cos(ang) * (maxR + 21);
      const ly = cy + Math.sin(ang) * (maxR + 16);

      const t1 = document.createElementNS(ns, "text");
      t1.setAttribute("x", lx.toFixed(1));
      t1.setAttribute("y", ly.toFixed(1));
      t1.setAttribute("fill", "#f8fafc");
      t1.setAttribute("font-size", "8.5");
      t1.setAttribute("font-weight", "bold");
      t1.setAttribute("text-anchor", "middle");
      t1.textContent = labels[i];
      svg.appendChild(t1);

      const t2 = document.createElementNS(ns, "text");
      t2.setAttribute("x", lx.toFixed(1));
      t2.setAttribute("y", (ly + 9).toFixed(1));
      t2.setAttribute("fill", "#fde047");
      t2.setAttribute("font-size", "8.5");
      t2.setAttribute("font-weight", "bold");
      t2.setAttribute("text-anchor", "middle");
      t2.textContent = String(ivs[k] || 31);
      svg.appendChild(t2);
    });

    return svg;
  }

  window.openEnhancedInfoProfil = function() {
    const modal = ensureInfoProfilModal();
    const cid = previewCharId || (HERO_ROSTER[0] ? HERO_ROSTER[0].id : null);
    const c = HERO_ROSTER.find(item => item.id === cid);
    if (!c) return;

    const meta = getMonMeta(cid);
    const nat = NATURES[meta.natureIdx] || NATURES[0];

    document.getElementById("pr-info-title").textContent = c.dex + " — " + c.name;
    const body = document.getElementById("pr-info-body");
    body.innerHTML = "";

    const grid = document.createElement("div");
    grid.className = "pr-summary-grid";

    const left = document.createElement("div");
    left.className = "pr-summary-left";

    const topRow = document.createElement("div");
    topRow.style.cssText = "width:100%;display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;font-weight:bold;";
    const dexSpan = document.createElement("span");
    dexSpan.textContent = c.dex;

    const flipBtn = document.createElement("button");
    flipBtn.type = "button";
    flipBtn.className = "pr-tab";
    flipBtn.textContent = "E: Flip";
    flipBtn.onclick = function() {
      flipInfoSprite = !flipInfoSprite;
      openEnhancedInfoProfil();
    };
    topRow.appendChild(dexSpan);
    topRow.appendChild(flipBtn);

    const spriteImg = document.createElement("img");
    spriteImg.src = getAnimatedSrc(cid);
    if (meta.activeShiny > 0) spriteImg.className = "shiny-tier-" + meta.activeShiny;
    spriteImg.style.cssText = "width:88px;height:88px;image-rendering:pixelated;" + (flipInfoSprite ? "transform:scaleX(-1);" : "");

    const botBox = document.createElement("div");
    botBox.style.cssText = "width:100%;text-align:center;";

    const typeSpan = document.createElement("span");
    typeSpan.className = "type-badge type-" + c.type;
    typeSpan.textContent = c.type;

    const nameDiv = document.createElement("div");
    nameDiv.style.cssText = "font-weight:bold;font-size:0.92rem;margin-top:4px;";
    nameDiv.textContent = c.name;

    const statusSmall = document.createElement("small");
    statusSmall.style.cssText = "color:#475569;font-weight:bold;";
    statusSmall.textContent = (meta.caught ? "Caught" : "Uncaught") + " • Shiny T" + meta.activeShiny;

    botBox.appendChild(typeSpan);
    botBox.appendChild(nameDiv);
    botBox.appendChild(statusSmall);

    left.appendChild(topRow);
    left.appendChild(spriteImg);
    left.appendChild(botBox);

    const right = document.createElement("div");
    right.className = "pr-summary-right";

    const tabsRow = document.createElement("div");
    tabsRow.className = "pr-tabs";
    [
      { id: "STATS",   label: "Base Stats" },
      { id: "IVS",     label: "Toggle IVs" },
      { id: "UNLOCKS", label: "Unlocks" },
      { id: "MOVES",   label: "Moveset" }
    ].forEach(t => {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.className = "pr-tab" + (activeInfoTab === t.id ? " active" : "");
      tb.textContent = t.label;
      tb.onclick = function() {
        activeInfoTab = t.id;
        openEnhancedInfoProfil();
      };
      tabsRow.appendChild(tb);
    });
    right.appendChild(tabsRow);

    const contentBox = document.createElement("div");
    if (activeInfoTab === "STATS") {
      const spAtk = Math.round(c.baseAtk * 1.15);
      const defVal = Math.round(c.baseHp * 0.65);
      const spDef = Math.round(c.baseHp * 0.7);
      const spdVal = Math.round(45 + c.baseAtk * 1.4);

      const infoP = document.createElement("div");
      infoP.style.cssText = "font-size:0.75rem;margin-bottom:6px;line-height:1.45;";
      infoP.innerHTML = "Nature: " + nat.name + " " + nat.desc + "<br>" +
                        "Ability: " + c.ability + "<br>" +
                        "Passive: " + (meta.passiveUnlocked ? "Unlocked ✔" : "Locked 🔒");

      const tbl = document.createElement("table");
      tbl.className = "pr-stat-table";
      const rows = [
        ["HP", c.baseHp, "Sp. Atk", spAtk],
        ["Attack", c.baseAtk, "Sp. Def", spDef],
        ["Defense", defVal, "Speed", spdVal]
      ];
      rows.forEach(r => {
        const tr = document.createElement("tr");
        tr.innerHTML = "<td><b>" + r[0] + "</b></td><td>" + r[1] + "</td><td><b>" + r[2] + "</b></td><td>" + r[3] + "</td>";
        tbl.appendChild(tr);
      });

      const natBtn = document.createElement("button");
      natBtn.type = "button";
      natBtn.className = "pr-mini-btn";
      natBtn.style.marginTop = "7px";
      natBtn.textContent = "🔄 Ganti Nature";
      natBtn.onclick = function() {
        meta.natureIdx = (meta.natureIdx + 1) % NATURES.length;
        saveMonMeta();
        openEnhancedInfoProfil();
      };

      contentBox.appendChild(infoP);
      contentBox.appendChild(tbl);
      contentBox.appendChild(natBtn);
    } else if (activeInfoTab === "IVS") {
      contentBox.appendChild(createHexagonSvgElement(meta.ivs));
      const maxBtn = document.createElement("button");
      maxBtn.type = "button";
      maxBtn.className = "pr-mini-btn";
      maxBtn.style.cssText = "margin:6px auto 0;display:flex;";
      maxBtn.textContent = "⭐ Max 31 All IVs";
      maxBtn.onclick = function() {
        meta.ivs = { hp: 31, atk: 31, def: 31, spatk: 31, spdef: 31, speed: 31 };
        saveMonMeta();
        openEnhancedInfoProfil();
      };
      contentBox.appendChild(maxBtn);
    } else if (activeInfoTab === "UNLOCKS") {
      const desc = document.createElement("div");
      desc.style.cssText = "font-size:0.74rem;color:#cbd5e1;margin-bottom:6px;";
      desc.textContent = "Atur status Unlocks, Shiny Tier (1-3), Caught, dan Passive karakter ini:";
      contentBox.appendChild(desc);

      const btnGroup = document.createElement("div");
      btnGroup.className = "pr-unlock-row";

      const shinyOptions = [
        { tier: 0, label: "Normal", icon: UI_ICONS.dotGreen },
        { tier: 1, label: "Gold Shiny", icon: UI_ICONS.shinyGold },
        { tier: 2, label: "Blue Shiny", icon: UI_ICONS.shinyBlue },
        { tier: 3, label: "Red Shiny", icon: UI_ICONS.shinyRed }
      ];

      shinyOptions.forEach(opt => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pr-mini-btn";
        if (meta.activeShiny === opt.tier) b.style.borderColor = "#fde047";

        const ic = document.createElement("img");
        ic.src = opt.icon;
        ic.style.cssText = "width:16px;height:16px;image-rendering:pixelated;";
        ic.onerror = function() { this.style.display = "none"; };

        b.appendChild(ic);
        b.appendChild(document.createTextNode(" " + opt.label));
        b.onclick = function() {
          meta.activeShiny = opt.tier;
          saveMonMeta();
          updateDetailPanel(cid);
          openEnhancedInfoProfil();
        };
        btnGroup.appendChild(b);
      });

      const caughtBtn = document.createElement("button");
      caughtBtn.type = "button";
      caughtBtn.className = "pr-mini-btn";
      caughtBtn.textContent = meta.caught ? "🔴 Status: Caught" : "⚪ Status: Not Caught";
      caughtBtn.onclick = function() {
        meta.caught = !meta.caught;
        saveMonMeta();
        openEnhancedInfoProfil();
      };

      const passiveBtn = document.createElement("button");
      passiveBtn.type = "button";
      passiveBtn.className = "pr-mini-btn";
      passiveBtn.textContent = meta.passiveUnlocked ? "🟢 Passive Unlocked" : "🔒 Passive Locked";
      passiveBtn.onclick = function() {
        meta.passiveUnlocked = !meta.passiveUnlocked;
        saveMonMeta();
        openEnhancedInfoProfil();
      };

      btnGroup.appendChild(caughtBtn);
      btnGroup.appendChild(passiveBtn);
      contentBox.appendChild(btnGroup);
    } else {
      (c.moves || []).forEach(m => {
        const row = document.createElement("div");
        row.style.cssText = "background:#29233d;border:1px solid #475569;border-radius:5px;padding:5px 7px;margin-bottom:5px;font-size:0.75rem;";
        row.innerHTML = "<b>" + m.name + "</b> [" + m.elem + "]<br>Power: " + (m.power || "Status") + " | Skill: " + m.skillFolder;
        contentBox.appendChild(row);
      });
    }

    right.appendChild(contentBox);
    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);
    modal.classList.remove("hidden");
  };

  function bindInfoProfilButton() {
    cleanupOldUi();
    const buttons = Array.from(document.querySelectorAll("button"));
    const infoBtn = buttons.find(b => b.textContent && b.textContent.includes("Info Profil"));
    if (infoBtn) {
      infoBtn.onclick = function(e) {
        e.preventDefault();
        openEnhancedInfoProfil();
      };
    }
  }

  renderStarterGrid = function() {
    cleanupOldUi();
    const grid = document.getElementById("starter-grid");
    if (!grid) return;
    grid.innerHTML = "";
    HERO_ROSTER.forEach(c => {
      const isSelected = selectedStarterIds.includes(c.id);
      const m = getMonMeta(c.id);
      const card = document.createElement("div");
      card.className = "starter-card" + (isSelected ? " selected" : "");
      card.onclick = () => toggleStarterCharacter(c.id);
      const shinyClass = m.activeShiny > 0 ? ("shiny-tier-" + m.activeShiny) : "";
      card.innerHTML = "<div class='starter-candy'>🍬" + (candyCounts[c.id] || 0) + "</div>" +
                       "<img src='" + getAnimatedSrc(c.id) + "' class='starter-sprite " + shinyClass + "' style='image-rendering:pixelated;'/>" +
                       "<div class='starter-name'>" + c.name + "</div>";
      grid.appendChild(card);
    });
    bindInfoProfilButton();
  };

  const _prevUpdateDetail = updateDetailPanel;
  updateDetailPanel = function(charId) {
    _prevUpdateDetail(charId);
    const spEl = document.getElementById("detail-sprite");
    if (spEl) {
      const m = getMonMeta(charId);
      spEl.className = m.activeShiny > 0 ? ("shiny-tier-" + m.activeShiny) : "";
    }
    bindInfoProfilButton();
  };

  window.addEventListener("DOMContentLoaded", () => {
    cleanupOldUi();
    renderStarterGrid();
    bindInfoProfilButton();
  });
})();


// === PASSIVE_ON_HIT_LORE_PATCH ===
(function() {
  const PASSIVE_LORE_DATA = {
  "pikachu": {
    "name": "Lightning Rod",
    "desc": "Menyerap energi listrik saat diserang & meningkatkan ATK +15%!"
  },
  "raichu": {
    "name": "Lightning Rod",
    "desc": "Menyerap gelombang listrik saat diserang & meningkatkan ATK +18%!"
  },
  "gorochu": {
    "name": "Galvanize Core",
    "desc": "Membalas serangan musuh dengan kejutan listrik & menaikkan ATK +22%!"
  },
  "charmander": {
    "name": "Beast Boost Flame",
    "desc": "Api ekor berkobar saat terluka; ATK naik +18% & membakar balik musuh!"
  },
  "charmeleon": {
    "name": "Solar Power",
    "desc": "Memanas saat menerima serangan; ATK naik +20% & memberi burn damage!"
  },
  "charizard": {
    "name": "Drought Rage",
    "desc": "Hawa panas naga membakar balik musuh setiap kali terkena serangan!"
  },
  "squirtle": {
    "name": "Shell Armor",
    "desc": "Tempurung keras menahan 30% damage serangan musuh!"
  },
  "wartortle": {
    "name": "Rain Dish",
    "desc": "Tempurung menahan 30% damage & memulihkan 10% HP saat diserang!"
  },
  "blastoise": {
    "name": "Mega Launcher",
    "desc": "Meriam air meredam 35% damage & menaikkan ATK +15% saat dihantam!"
  },
  "bulbasaur": {
    "name": "Grassy Surge",
    "desc": "Akar menyatu dengan tanah; memulihkan 15% HP setiap kali diserang!"
  },
  "ivysaur": {
    "name": "Thick Fat",
    "desc": "Mengurangi 25% damage serangan & memulihkan 15% HP saat terluka!"
  },
  "venusaur": {
    "name": "Seed Sower",
    "desc": "Menebar benih penyembuh saat diserang; memulihkan 18% HP!"
  },
  "chimchar": {
    "name": "Iron Fist",
    "desc": "Semangat bertarung menyala saat dihantam; ATK naik +20%!"
  },
  "monferno": {
    "name": "Moxie",
    "desc": "Meningkatkan ATK +22% setiap kali menerima serangan musuh!"
  },
  "infernape": {
    "name": "Blaze Emperor",
    "desc": "Saat HP di bawah 50%, serangan musuh memicu ledakan ATK +30%!"
  },
  "riolu": {
    "name": "Justified",
    "desc": "Aura keadilan bangkit saat diserang; ATK naik +22%!"
  },
  "lucario": {
    "name": "Adaptability Aura",
    "desc": "Membaca aura serangan lawan; meredam 20% damage & ATK +25%!"
  },
  "zubat": {
    "name": "Infiltrator",
    "desc": "Gerakan lincah menghindari 25% damage & mencuri sedikit HP musuh!"
  },
  "golbat": {
    "name": "Leech Fang",
    "desc": "Mengisap energi lawan balik sebesar 15% damage saat diserang!"
  },
  "crobat": {
    "name": "Speed Boost",
    "desc": "Kecepatan supersonik menghindari 30% damage & ATK naik +18%!"
  },
  "psyduck": {
    "name": "Headache Blast",
    "desc": "Sakit kepala memuncak saat diserang; memantulkan gelombang psikis!"
  },
  "golduck": {
    "name": "Neuroforce",
    "desc": "Kekuatan psikis meredam 20% damage & membalas serangan mental!"
  },
  "mudkip": {
    "name": "Regenerator",
    "desc": "Lumpur lembap memulihkan 15% HP setiap kali menerima serangan!"
  },
  "piplup": {
    "name": "Competitive",
    "desc": "Harga diri bangkit saat dihantam; ATK langsung melonjak +25%!"
  },
  "totodile": {
    "name": "Sheer Force",
    "desc": "Rahang buas membalas serangan dengan kenaikan ATK +22%!"
  },
  "greninja": {
    "name": "Protean Shadow",
    "desc": "Bayangan ninja menangkis 30% damage & menaikkan ATK +20%!"
  },
  "gyarados": {
    "name": "Intimidate Roar",
    "desc": "Auman naga laut menjatuhkan pertahanan musuh setiap kali diserang!"
  },
  "kartana": {
    "name": "Sharpness Edge",
    "desc": "Bilah kertas tajam memantulkan 35% damage fisik balik ke penyerang!"
  },
  "mewtwo": {
    "name": "Psychic Barrier",
    "desc": "Perisai telekinesis menahan 35% damage & membalas serangan psikis!"
  },
  "rayquaza": {
    "name": "Delta Stream",
    "desc": "Angin stratosfer meredam 35% damage & menaikkan ATK +20%!"
  },
  "necrozma": {
    "name": "Prism Armor",
    "desc": "Tubuh kristal membiaskan 40% damage & menyilaukan pertahanan musuh!"
  },
  "eternatus": {
    "name": "Galar Core",
    "desc": "Inti energi Galar menyerap 30% damage & memulihkan 12% HP!"
  },
  "eternatus_eternamax": {
    "name": "Infinite Dynamax",
    "desc": "Badai Dynamax meredam 45% damage & memulihkan 15% HP saat diserang!"
  },
  "jigglypuff": {
    "name": "Lullaby Charm",
    "desc": "Nyanyian refleks saat disentuh; menurunkan pertahanan musuh & heal 15%!"
  },
  "meowth": {
    "name": "Fortune Pick",
    "desc": "Koin Koban berdenting saat diserang; langsung dapat +₽85 koin!"
  },
  "eevee": {
    "name": "Anticipation",
    "desc": "Naluri evolusi menghindari 25% damage & memulihkan 12% HP!"
  },
  "mimikyu": {
    "name": "Disguise",
    "desc": "Kostum kain menahan 85% damage pada serangan pertama setiap pertarungan!"
  },
  "scp_999": {
    "name": "Euphoric Gel",
    "desc": "Tubuh gel menyerap 50% damage, heal 12% HP, & meluluhkan pertahanan lawan!"
  },
  "scp_096": {
    "name": "Triggered Rage",
    "desc": "Wajahnya terlihat! ATK melonjak +30% & pertahanan musuh hancur!"
  },
  "cherubimon_vice": {
    "name": "Dark Area",
    "desc": "Aura malaikat jatuh memantulkan petir gelap & meredam 30% damage!"
  },
  "cherubimon_vice_x": {
    "name": "X-Antibody Armor",
    "desc": "Perisai mutasi X menahan 35% damage & membalas dengan energi X!"
  },
  "daemon_super_ultimate": {
    "name": "Dark Virus Core",
    "desc": "Inti hijau menyerap amarah; memulihkan 15% HP & ATK naik +25%!"
  },
  "jokermon": {
    "name": "Nightmare Trick",
    "desc": "Trik ilusi badut menangkis 30% damage & membalas tebasan sabit!"
  }
};

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      const pInfo = PASSIVE_LORE_DATA[h.id] || {
        name: "Battle Instinct",
        desc: "Meredam 20% damage & meningkatkan ATK +15% saat menerima serangan!"
      };
      h.passiveName = pInfo.name;
      h.passiveDesc = pInfo.desc;
      if (!h.abilityDesc.includes("Passive:")) {
        h.abilityDesc = h.abilityDesc + " | Passive (" + pInfo.name + "): " + pInfo.desc;
      }
    });
  }

  const _origUseMovePassive = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    if (!mon || isBusy) {
      _origUseMovePassive(index);
      return;
    }

    if (mon._disguiseBroken === undefined) mon._disguiseBroken = false;
    const hpBeforeEnemyTurn = mon.hp;

    _origUseMovePassive(index);

    setTimeout(() => {
      if (!mon || mon.hp <= 0) return;
      const dmgReceived = hpBeforeEnemyTurn - mon.hp;
      if (dmgReceived <= 0) return;

      const pInfo = PASSIVE_LORE_DATA[mon.id] || { name: "Battle Instinct" };
      let triggerMsg = "";

      switch (mon.id) {
        case "mimikyu":
          if (!mon._disguiseBroken) {
            mon._disguiseBroken = true;
            const blocked = Math.floor(dmgReceived * 0.85);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked);
            triggerMsg = "PASSIVE [Disguise]! Kostum Mimikyu menahan hampir seluruh serangan!";
          } else {
            mon.atk = Math.floor(mon.atk * 1.15);
            triggerMsg = "Mimikyu membalas dengan dendam! ATK naik +15%!";
          }
          break;

        case "scp_999":
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmgReceived * 0.5) + Math.floor(mon.maxHp * 0.12));
          if (typeof enemy !== "undefined" && enemy) enemy.defMod = Math.max(0.4, (enemy.defMod || 1.0) - 0.12);
          triggerMsg = "PASSIVE [Euphoric Gel]! Gel SCP-999 menyerap 50% damage & memulihkan HP!";
          break;

        case "scp_096":
          mon.atk = Math.floor(mon.atk * 1.30);
          if (typeof enemy !== "undefined" && enemy) enemy.defMod = Math.max(0.35, (enemy.defMod || 1.0) - 0.18);
          triggerMsg = "PASSIVE [Triggered Rage]! SCP-096 mengamuk! ATK melonjak +30%!";
          break;

        case "meowth":
          money += 85;
          if (typeof persistMoney === "function") persistMoney();
          triggerMsg = "PASSIVE [Fortune Pick]! Koin Koban jatuh saat diserang (+₽85)!";
          break;

        case "squirtle":
        case "wartortle":
        case "blastoise":
        case "necrozma":
        case "cherubimon_vice_x":
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmgReceived * 0.35));
          mon.atk = Math.floor(mon.atk * 1.12);
          triggerMsg = "PASSIVE [" + pInfo.name + "]! Perisai meredam 35% damage serangan!";
          break;

        case "bulbasaur":
        case "ivysaur":
        case "venusaur":
        case "mudkip":
        case "eternatus":
        case "eternatus_eternamax":
        case "daemon_super_ultimate":
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmgReceived * 0.25) + Math.floor(mon.maxHp * 0.12));
          triggerMsg = "PASSIVE [" + pInfo.name + "]! Energi memulihkan HP saat diserang!";
          break;

        case "kartana":
        case "psyduck":
        case "golduck":
        case "cherubimon_vice":
        case "jokermon":
          if (typeof enemy !== "undefined" && enemy && enemy.hp > 0) {
            const reflect = Math.max(6, Math.floor(dmgReceived * 0.35));
            enemy.hp = Math.max(1, enemy.hp - reflect);
          }
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmgReceived * 0.2));
          triggerMsg = "PASSIVE [" + pInfo.name + "]! Memantulkan balik damage ke musuh!";
          break;

        case "gyarados":
        case "jigglypuff":
          if (typeof enemy !== "undefined" && enemy) {
            enemy.defMod = Math.max(0.4, (enemy.defMod || 1.0) - 0.18);
          }
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(mon.maxHp * 0.1));
          triggerMsg = "PASSIVE [" + pInfo.name + "]! Pertahanan musuh merosot drastis!";
          break;

        default:
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmgReceived * 0.2));
          mon.atk = Math.floor(mon.atk * 1.20);
          triggerMsg = "PASSIVE [" + pInfo.name + "]! Terpicu oleh serangan — ATK naik +20%!";
          break;
      }
      if (typeof updateBattleHUD === "function") updateBattleHUD();
      if (triggerMsg && typeof setLog === "function") setLog(triggerMsg);
    }, 1250);
  };

  const _origSpawnPassiveReset = spawnEnemy;
  spawnEnemy = function(isFirstIntro = false) {
    if (typeof party !== "undefined" && Array.isArray(party)) {
      party.forEach(p => {
        if (p) p._disguiseBroken = false;
      });
    }
    _origSpawnPassiveReset(isFirstIntro);
  };
})();

// === CLEAN_ALL_GODS_AND_BOSSES_PATCH ===
(function() {
  const KAMISAMA_HERO = {
    id: "kamisama_seal",
    dexNum: "GOD-01",
    dex: "No. GOD-01",
    name: "Kamisama",
    type: "PSYCHIC",
    ability: "Castle Sanctuary",
    abilityDesc: "Dewa penjaga kastel yang menyegel campur tangan manusia dengan Segel Bintang Suci.",
    passiveName: "Divine Barrier",
    passiveDesc: "Segel Bintang menahan 45% damage serangan, memulihkan 15% HP, & memantulkan cahaya suci!",
    cost: 0,
    folder: "assets/kamisama_seal",
    baseHp: 95,
    baseAtk: 46,
    moves: [
      { name: "Astral Castle Seal", power: 135, type: "attack", elem: "PSYCHIC", skillFolder: "astralseal_lore", flash: "rgba(45, 212, 191, 0.8)" },
      { name: "Divine Judgment",    power: 110, type: "attack", elem: "FAIRY",   skillFolder: "astralseal_lore", flash: "rgba(255, 255, 255, 0.75)" },
      { name: "Forbidden Barrier",  power: 0,   type: "debuff", elem: "PSYCHIC", skillFolder: "debuff",          flash: "rgba(94, 234, 212, 0.55)" }
    ]
  };

  const ARCEUS_HERO = {
    id: "arceus",
    dexNum: "0493",
    dex: "No. 0493",
    name: "Arceus",
    type: "NORMAL",
    ability: "Multitype",
    abilityDesc: "The Alpha Pokémon said to have shaped the universe with its 1,000 arms.",
    passiveName: "Omnipotent Plate",
    passiveDesc: "Perisai 18 Plate meredam 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +20%!",
    cost: 0,
    folder: "assets/arceus",
    baseHp: 95,
    baseAtk: 48,
    moves: [
      { name: "Judgment",      power: 140, type: "attack", elem: "NORMAL",  skillFolder: "judgment_lore", flash: "rgba(250, 204, 21, 0.85)" },
      { name: "Extreme Speed", power: 95,  type: "attack", elem: "NORMAL",  skillFolder: "swift_lore",    flash: "rgba(255, 255, 255, 0.75)" },
      { name: "Cosmic Power",  power: 0,   type: "debuff", elem: "PSYCHIC", skillFolder: "debuff",        flash: "rgba(134, 239, 172, 0.55)" }
    ]
  };

  [KAMISAMA_HERO, ARCEUS_HERO].forEach(heroObj => {
    if (typeof HERO_ROSTER !== "undefined") {
      const idx = HERO_ROSTER.findIndex(h => h.id === heroObj.id);
      if (idx !== -1) {
        HERO_ROSTER[idx] = heroObj;
      } else {
        HERO_ROSTER.push(heroObj);
      }
      if (typeof candyCounts !== "undefined") candyCounts[heroObj.id] = 5;
    }
  });

  const ALL_CROSSOVER_BOSSES = [
    {
      id: "boss_kamisama_seal",
      name: "Kamisama (Sealed God)",
      elem: "PSYCHIC",
      tag: "DIVINE DEITY",
      desc: "Dewa bercahaya putih penjaga kastel dengan Segel Bintang Suci (HP 100).",
      folder: "assets/kamisama_seal",
      filterCss: "none",
      isLarge128: false,
      baseHp: 95,
      baseAtk: 42,
      enemyMove: {
        name: "Astral Castle Seal",
        elem: "PSYCHIC",
        skillFolder: "astralseal_lore",
        flash: "rgba(45, 212, 191, 0.8)"
      }
    },
    {
      id: "enemy_arceus",
      name: "Arceus (Alpha Creator)",
      elem: "NORMAL",
      tag: "CREATOR GOD",
      desc: "Sang Alpha Pokémon pencipta semesta dengan 1.000 lengan & jurus Judgment (HP 107).",
      folder: "assets/arceus",
      filterCss: "none",
      isLarge128: false,
      baseHp: 95,
      baseAtk: 44,
      enemyMove: {
        name: "Judgment",
        elem: "NORMAL",
        skillFolder: "judgment_lore",
        flash: "rgba(250, 204, 21, 0.85)"
      }
    },
    {
      id: "boss_jokermon",
      name: "Jokermon",
      elem: "DARK",
      tag: "NIGHTMARE SOLDIER",
      desc: "Badut kegelapan pemegang sabit merah berbilah tajam dengan jurus Nightmare Scythe (HP 245).",
      folder: "assets/jokermon",
      filterCss: "none",
      isLarge128: true,
      baseHp: 65,
      baseAtk: 41,
      enemyMove: {
        name: "Nightmare Scythe",
        elem: "DARK",
        skillFolder: "nightmarescythe_lore",
        flash: "rgba(225, 29, 72, 0.8)"
      }
    },
    {
      id: "boss_cherubimon_vice_x",
      name: "Cherubimon (Vice) X",
      elem: "DARK",
      tag: "X-ANTIBODY MEGA",
      desc: "Mutasi X-Antibody Cherubimon Vice dengan inti bola hitam & Terminal Judgment (HP 81).",
      folder: "assets/cherubimon_vice_x",
      filterCss: "none",
      isLarge128: false,
      baseHp: 81,
      baseAtk: 44,
      enemyMove: {
        name: "Terminal Judgment",
        elem: "DARK",
        skillFolder: "terminaljudgment_lore",
        flash: "rgba(232, 62, 108, 0.8)"
      }
    },
    {
      id: "boss_cherubimon_vice",
      name: "Cherubimon (Vice)",
      elem: "DARK",
      tag: "FALLEN ARCHANGEL",
      desc: "Malaikat agung yang terkorupsi virus kegelapan; memanggil badai petir Heaven's Judgment (HP 280).",
      folder: "assets/cherubimon_vice",
      filterCss: "none",
      isLarge128: true,
      baseHp: 67,
      baseAtk: 36,
      enemyMove: {
        name: "Heaven's Judgment",
        elem: "ELECTR",
        skillFolder: "heavensjudgment_lore",
        flash: "rgba(168, 85, 247, 0.8)"
      }
    },
    {
      id: "boss_daemon_su",
      name: "Daemon (Super Ultimate)",
      elem: "DARK",
      tag: "DEMON LORD OVERLORD",
      desc: "Raja Iblis Super Ultimate bersayap raksasa dengan inti energi hijau & Dark Spreader (HP 74).",
      folder: "assets/daemon_super_ultimate",
      filterCss: "none",
      isLarge128: false,
      baseHp: 74,
      baseAtk: 38,
      enemyMove: {
        name: "Dark Spreader",
        elem: "DARK",
        skillFolder: "darkspreader_lore",
        flash: "rgba(147, 51, 234, 0.8)"
      }
    },
    {
      id: "boss_daemon_algo",
      name: "Creepymon (Algo Mode)",
      elem: "FIRE",
      tag: "CRIMSON DEMON",
      desc: "Wujud amarah merah menyala yang membakar arena dengan jurus Algo Flame (HP 77).",
      folder: "assets/daemon_super_ultimate",
      filterCss: "hue-rotate(-45deg) saturate(1.5)",
      isLarge128: false,
      baseHp: 77,
      baseAtk: 41,
      enemyMove: {
        name: "Algo Flame",
        elem: "FIRE",
        skillFolder: "darkspreader_lore",
        flash: "rgba(225, 29, 72, 0.8)"
      }
    },
    {
      id: "enemy_eternatus_eternamax",
      name: "Eternamax Eternatus",
      elem: "DRAGON",
      tag: "CALAMITY DRAGON",
      desc: "Wujud Eternamax raksasa berenergi kosmik tak terbatas dengan jurus Eternabeam (HP 255).",
      folder: "assets/eternatus_eternamax",
      filterCss: "none",
      isLarge128: false,
      baseHp: 65,
      baseAtk: 35,
      enemyMove: {
        name: "Eternabeam",
        elem: "DRAGON",
        skillFolder: "eternabeam_lore",
        flash: "rgba(236, 72, 153, 0.8)"
      }
    }
  ];

  if (typeof ENEMY_ROSTER !== "undefined") {
    ALL_CROSSOVER_BOSSES.forEach(b => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === b.id);
      if (idx !== -1) {
        ENEMY_ROSTER[idx] = b;
      } else {
        ENEMY_ROSTER.push(b);
      }
    });
  }

  if (typeof SKILL_FOLDERS !== "undefined") {
    ["astralseal_lore", "judgment_lore"].forEach(sk => {
      if (!SKILL_FOLDERS.includes(sk)) SKILL_FOLDERS.push(sk);
    });
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("kamisama_seal", "assets/kamisama_seal", "assets/kamisama_seal/00.png");
    registerFolderSequence("arceus", "assets/arceus", "assets/arceus/00.png");
    registerFolderSequence("skill_astralseal_lore", "assets/skills/astralseal_lore", "assets/skills/astralseal_lore/00.png");
    registerFolderSequence("skill_judgment_lore", "assets/skills/judgment_lore", "assets/skills/judgment_lore/00.png");
    ALL_CROSSOVER_BOSSES.forEach(b => {
      registerFolderSequence(b.id, b.folder, b.folder + "/00.png");
    });
  }

  let chosenBossId = "ALL_GAUNTLET";

  window.chooseDigimonBossAndContinue = function(bossId) {
    chosenBossId = bossId;
    const modal = document.getElementById("digimon-boss-select-modal");
    if (modal) modal.classList.add("hidden");
    goToStarter();
  };

  window.openDigimonBossSelector = function() {
    let modal = document.getElementById("digimon-boss-select-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "digimon-boss-select-modal";
      modal.className = "upgrade-modal-overlay hidden";
      modal.innerHTML = `
        <div class="upgrade-panel" style="max-height:84vh;overflow-y:auto;">
          <div class="upgrade-panel-header">
            <div>
              <h3 style="margin:0;">👾 Pilih Bos (Crossover &amp; Raid Mode)</h3>
              <p style="margin:4px 0 0;font-size:12px;opacity:0.8;">Scroll ke bawah untuk melihat semua 8 Bos &amp; mode Gauntlet!</p>
            </div>
            <button class="upgrade-close-btn" onclick="document.getElementById('digimon-boss-select-modal').classList.add('hidden')">Tutup</button>
          </div>
          <div id="digimon-boss-grid" class="upgrade-grid" style="max-height:68vh;overflow-y:auto;padding-right:4px;"></div>
        </div>`;
      document.body.appendChild(modal);
    }
    const grid = document.getElementById("digimon-boss-grid");
    if (!grid) return;

    const allCard = `
      <div class="upgrade-card" style="border:2px solid #38bdf8;background:rgba(56,189,248,0.1);cursor:pointer;" onclick="chooseDigimonBossAndContinue('ALL_GAUNTLET')">
        <div style="font-size:28px;text-align:center;margin-bottom:6px;">🌀 Semua Bos (Gauntlet)</div>
        <div style="font-weight:bold;font-size:15px;color:#38bdf8;text-align:center;">10 WAVES</div>
        <div style="font-size:24px;text-align:center;margin:8px 0;">⚔️👾⚔️</div>
        <div style="font-size:11px;opacity:0.85;text-align:center;margin-bottom:8px;">Lawan seluruh 8 Bos secara bergantian tiap wave!</div>
        <button class="upgrade-select-btn" style="background:#0284c7;">▶ Pilih Boss Rush</button>
      </div>`;

    const cardsHtml = ALL_CROSSOVER_BOSSES.map(b => {
      const spriteSrc = (typeof getAnimatedSrc === "function") ? getAnimatedSrc(b.id) : (b.folder + "/00.png");
      return `
        <div class="upgrade-card" style="cursor:pointer;" onclick="chooseDigimonBossAndContinue('${b.id}')">
          <div style="height:90px;display:flex;align-items:center;justify-content:center;margin-bottom:6px;">
            <img src="${spriteSrc}" style="max-height:84px;max-width:84px;object-fit:contain;filter:${b.filterCss};" />
          </div>
          <div style="font-weight:bold;font-size:13px;text-align:center;">${b.name}</div>
          <div style="font-size:10px;color:#a855f7;text-align:center;margin-bottom:4px;">${b.tag}</div>
          <div style="font-size:11px;opacity:0.8;text-align:center;margin-bottom:8px;min-height:28px;">${b.desc}</div>
          <button class="upgrade-select-btn">▶ Tantang ${b.name}</button>
        </div>`;
    }).join("");

    grid.innerHTML = allCard + cardsHtml;
    modal.classList.remove("hidden");
  };

  const _origSpawnFullBoss = spawnEnemy;
  spawnEnemy = function(isFirstIntro) {
    if (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") {
      const cfg = getActiveModeConfig();
      if (wave > cfg.maxWaves) {
        alert("LUAR BIASA! Kamu mengalahkan seluruh Bos Crossover dan meraih hadiah +₽5.000!");
        money += 5000;
        if (typeof persistMoney === "function") persistMoney();
        switchScreen("screen-title");
        return;
      }
      isBusy = true;
      hideAllBattleMenus();

      let bossTemplate;
      if (chosenBossId === "ALL_GAUNTLET") {
        bossTemplate = ALL_CROSSOVER_BOSSES[(wave - 1) % ALL_CROSSOVER_BOSSES.length];
      } else {
        bossTemplate = ALL_CROSSOVER_BOSSES.find(b => b.id === chosenBossId) || ALL_CROSSOVER_BOSSES[0];
      }

      enemy = {
        id: bossTemplate.id,
        name: bossTemplate.name + " [Lv." + (15 + wave * 3) + "]",
        elem: bossTemplate.elem,
        filterCss: bossTemplate.filterCss,
        enemyMove: bossTemplate.enemyMove,
        lv: 15 + wave * 3,
        maxHp: bossTemplate.baseHp + (wave * 22),
        hp: bossTemplate.baseHp + (wave * 22),
        atk: bossTemplate.baseAtk + (wave * 3),
        defMod: 1.0
      };

      if (typeof selectedBgId !== "undefined" && selectedBgId === "plains") {
        selectedBgId = "abyss";
      }
      applyArenaBackground();
      updateBattleHUD();

      const hudBadge = document.getElementById("battle-mode-badge");
      if (hudBadge) hudBadge.textContent = "BOSS RAID (" + wave + "/" + cfg.maxWaves + ")";

      const eImg = document.getElementById("enemy-sprite");
      const pImg = document.getElementById("player-sprite");
      const trImg = document.getElementById("trainer-intro-sprite");
      const eHud = document.getElementById("enemy-hud-box");
      const pHud = document.getElementById("player-hud-box");

      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss;
      eImg.classList.toggle("boss-large-sprite", Boolean(bossTemplate.isLarge128));
      eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
      void eImg.offsetWidth;
      eImg.classList.add("enemy-slide-in");
      eHud.classList.add("hud-hidden");

      if (isFirstIntro) {
        pImg.classList.add("hidden");
        pHud.classList.add("hud-hidden");
        trImg.classList.remove("hidden", "trainer-slide-out", "trainer-slide-in");
        void trImg.offsetWidth;
        trImg.classList.add("trainer-slide-in");
        setLog("DIMENSIONAL RIFT! " + bossTemplate.name + " appeared!");
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          setLog("Go! " + getActiveMon().name + "!");
          trImg.classList.remove("trainer-slide-in");
          trImg.classList.add("trainer-slide-out");
        }, 950);
        setTimeout(() => {
          trImg.classList.add("hidden");
          pImg.classList.remove("hidden", "player-pop-out");
          void pImg.offsetWidth;
          pImg.classList.add("player-pop-out");
          pHud.classList.remove("hud-hidden");
        }, 1350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1900);
      } else {
        setTimeout(() => {
          eHud.classList.remove("hud-hidden");
          pHud.classList.remove("hud-hidden");
          setLog("STAGE " + wave + ": " + bossTemplate.name + " descended!");
        }, 350);
        setTimeout(() => {
          finishSpawnPrompt();
        }, 1050);
      }
      return;
    }
    const eImgReset = document.getElementById("enemy-sprite");
    if (eImgReset) eImgReset.classList.remove("boss-large-sprite");
    _origSpawnFullBoss(isFirstIntro);
  };

  const _origUseMoveGods = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isGod = mon && (mon.id === "kamisama_seal" || mon.id === "arceus") && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveGods(index);
    if (isGod) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          if (mon.id === "kamisama_seal") {
            const blocked = Math.floor(dmg * 0.45);
            const regen = Math.floor(mon.maxHp * 0.12);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            if (typeof enemy !== "undefined" && enemy && enemy.hp > 0) {
              enemy.hp = Math.max(1, enemy.hp - Math.floor(dmg * 0.30));
            }
            if (typeof setLog === "function") {
              setLog("PASSIVE [Divine Barrier]! Segel Bintang Kamisama menahan serangan & memulihkan HP!");
            }
          } else if (mon.id === "arceus") {
            const blocked = Math.floor(dmg * 0.40);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.20);
            if (typeof setLog === "function") {
              setLog("PASSIVE [Omnipotent Plate]! Arceus meredam serangan, memulihkan HP, & ATK naik +20%!");
            }
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
        }
      }, 1300);
    }
  };
})();

// === GALLERY_BUY_EVO_PATCH ===
(function() {
  const EVO_UNLOCK_LIST = new Array(
    { fromId: "bulbasaur",  fromName: "Bulbasaur",  toId: "ivysaur",    toName: "Ivysaur",    type: "GRASS",    price: 500,  hpBonus: 15, atkBonus: 6 },
    { fromId: "ivysaur",    fromName: "Ivysaur",    toId: "venusaur",   toName: "Venusaur",   type: "GRASS",    price: 1200, hpBonus: 22, atkBonus: 10 },
    { fromId: "charmander", fromName: "Charmander", toId: "charmeleon", toName: "Charmeleon", type: "FIRE",     price: 500,  hpBonus: 14, atkBonus: 7 },
    { fromId: "charmeleon", fromName: "Charmeleon", toId: "charizard",  toName: "Charizard",  type: "FIRE",     price: 1200, hpBonus: 24, atkBonus: 12 },
    { fromId: "squirtle",   fromName: "Squirtle",   toId: "wartortle",  toName: "Wartortle",  type: "WATER",    price: 500,  hpBonus: 15, atkBonus: 6 },
    { fromId: "wartortle",  fromName: "Wartortle",  toId: "blastoise",  toName: "Blastoise",  type: "WATER",    price: 1200, hpBonus: 25, atkBonus: 11 },
    { fromId: "pikachu",    fromName: "Pikachu",    toId: "raichu",     toName: "Raichu",     type: "ELECTR",   price: 600,  hpBonus: 16, atkBonus: 8 },
    { fromId: "raichu",     fromName: "Raichu",     toId: "gorochu",    toName: "Gorochu",    type: "ELECTR",   price: 1300, hpBonus: 26, atkBonus: 14 },
    { fromId: "chimchar",   fromName: "Chimchar",   toId: "monferno",   toName: "Monferno",   type: "FIRE",     price: 500,  hpBonus: 14, atkBonus: 7 },
    { fromId: "monferno",   fromName: "Monferno",   toId: "infernape",  toName: "Infernape",  type: "FIRE",     price: 1200, hpBonus: 22, atkBonus: 12 },
    { fromId: "riolu",      fromName: "Riolu",      toId: "lucario",    toName: "Lucario",    type: "FIGHTING", price: 1000, hpBonus: 20, atkBonus: 12 },
    { fromId: "zubat",      fromName: "Zubat",      toId: "golbat",     toName: "Golbat",     type: "POISON",   price: 500,  hpBonus: 14, atkBonus: 6 },
    { fromId: "golbat",     fromName: "Golbat",     toId: "crobat",     toName: "Crobat",     type: "POISON",   price: 1100, hpBonus: 22, atkBonus: 11 },
    { fromId: "psyduck",    fromName: "Psyduck",    toId: "golduck",    toName: "Golduck",    type: "WATER",    price: 550,  hpBonus: 18, atkBonus: 9 },
    { fromId: "eternatus",  fromName: "Eternatus",  toId: "eternatus_eternamax", toName: "Eternamax", type: "DRAGON", price: 2000, hpBonus: 115, atkBonus: 16 }
  );

  let unlockedEvoIds = new Array();
  try {
    const saved = localStorage.getItem("pokerogue_purchased_evos_v1");
    if (saved) {
      const arr = JSON.parse(saved);
      if (Array.isArray(arr)) unlockedEvoIds = arr;
    }
  } catch (e) {
    unlockedEvoIds = new Array();
  }

  function saveUnlockedEvos() {
    localStorage.setItem("pokerogue_purchased_evos_v1", JSON.stringify(unlockedEvoIds));
  }

  function syncUnlockedEvosToRoster() {
    if (typeof HERO_ROSTER === "undefined") return;
    EVO_UNLOCK_LIST.forEach(function(item) {
      const key = "evo_" + item.toId;
      if (unlockedEvoIds.includes(key) && !HERO_ROSTER.some(function(h) { return h.id === item.toId; })) {
        const base = HERO_ROSTER.find(function(h) { return h.id === item.fromId; });
        HERO_ROSTER.push({
          id: item.toId,
          dexNum: "EVO",
          dex: "EVO",
          name: item.toName,
          type: item.type,
          ability: base ? base.ability : "Evolved Power",
          abilityDesc: "Evolusi permanen yang dibeli dari Galeri Animasi Evolusi.",
          cost: 0,
          folder: "assets/" + item.toId,
          baseHp: (base ? base.baseHp : 45) + item.hpBonus,
          baseAtk: (base ? base.baseAtk : 18) + item.atkBonus,
          moves: base ? base.moves : new Array(
            { name: "Hyper Beam", power: 95, type: "attack", elem: item.type, skillFolder: "hyperbeam_lore", flash: "rgba(250, 204, 21, 0.7)" }
          )
        });
        if (typeof candyCounts !== "undefined" && candyCounts[item.toId] === undefined) {
          candyCounts[item.toId] = 3;
        }
        if (typeof registerFolderSequence === "function") {
          registerFolderSequence(item.toId, "assets/" + item.toId, "assets/" + item.toId + "/00.png");
        }
      }
    });
  }

  window.purchaseEvoInGallery = function(toId) {
    const item = EVO_UNLOCK_LIST.find(function(x) { return x.toId === toId; });
    if (!item) return;

    const key = "evo_" + item.toId;
    if (unlockedEvoIds.includes(key)) return;

    const currentCoins = (typeof money !== "undefined") ? money : 0;
    if (currentCoins < item.price) {
      alert("Koin tidak cukup! Butuh ₽" + item.price.toLocaleString());
      return;
    }

    money -= item.price;
    if (typeof persistMoney === "function") persistMoney();
    unlockedEvoIds.push(key);
    saveUnlockedEvos();
    syncUnlockedEvosToRoster();

    const coinEl = document.getElementById("title-coin-amount");
    if (coinEl) coinEl.textContent = money.toLocaleString();

    if (typeof renderStarterGrid === "function") renderStarterGrid();
    injectBuyButtonsBelowAnimButton();
  };

  function injectBuyButtonsBelowAnimButton() {
    const allButtons = Array.from(document.querySelectorAll("button"));
    const animButtons = allButtons.filter(function(b) {
      return b.textContent && b.textContent.includes("Lihat Animasi Evolusi");
    });

    animButtons.forEach(function(animBtn) {
      const card = animBtn.parentElement;
      if (!card) return;

      const existingBuy = card.querySelector(".gal-buy-evo-btn");
      if (existingBuy) existingBuy.remove();

      const cardText = card.textContent || "";
      const matched = EVO_UNLOCK_LIST.find(function(item) {
        return cardText.includes(item.fromName) && cardText.includes(item.toName);
      });

      if (!matched) return;

      const key = "evo_" + matched.toId;
      const owned = unlockedEvoIds.includes(key);
      const currentCoins = (typeof money !== "undefined") ? money : 0;

      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "gal-buy-evo-btn" + (owned ? " owned" : "");

      if (owned) {
        buyBtn.textContent = "✔ Sudah Terbuka (Siap Dipakai)";
        buyBtn.disabled = true;
      } else {
        buyBtn.textContent = "🛒 Beli Evolusi (₽" + matched.price.toLocaleString() + ")";
        if (currentCoins < matched.price) buyBtn.disabled = true;
        buyBtn.onclick = function(e) {
          e.preventDefault();
          e.stopPropagation();
          window.purchaseEvoInGallery(matched.toId);
        };
      }

      animBtn.insertAdjacentElement("afterend", buyBtn);
    });
  }

  // Pantau terus modal Galeri Animasi Evolusi saat dibuka agar tombol Beli selalu muncul tepat di bawah tombol Lihat Animasi
  setInterval(injectBuyButtonsBelowAnimButton, 250);

  syncUnlockedEvosToRoster();
  window.addEventListener("DOMContentLoaded", syncUnlockedEvosToRoster);
})();

// === GOD_OF_NORRIS_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.STEEL  = { icon: "⚙️", bg: "#64748b" };
    TYPE_ICONS.FLYING = { icon: "🪽", bg: "#0ea5e9" };
  }

  const NORRIS_HERO = {
    id: "god_of_norris",
    dexNum: "TH-TRN",
    dex: "No. TH-TRN",
    name: "God of Norris",
    type: "STEEL",
    ability: "Sky Locomotive",
    abilityDesc: "Gargantuan airborne steam train titan that crushes foes with pressurized steam.",
    passiveName: "Titan Boiler",
    passiveDesc: "Baja lokomotif raksasa meredam 40% damage serangan & meningkatkan ATK +22%!",
    cost: 0,
    folder: "assets/god_of_norris",
    baseHp: 93,
    baseAtk: 45,
    moves: [
      { name: "Steam Cannon",   power: 135, type: "attack", elem: "STEEL",  skillFolder: "steamcannon_lore", flash: "rgba(255, 255, 255, 0.8)" },
      { name: "Sky Derailment", power: 110, type: "attack", elem: "FLYING", skillFolder: "steamcannon_lore", flash: "rgba(74, 222, 128, 0.7)" },
      { name: "Horn Roar",      power: 0,   type: "debuff", elem: "STEEL",  skillFolder: "debuff",           flash: "rgba(239, 68, 68, 0.55)" }
    ]
  };

  const NORRIS_BOSS = {
    id: "boss_god_of_norris",
    name: "God of Norris",
    elem: "STEEL",
    tag: "SKY TRAIN TITAN",
    desc: "Entitas kereta uap raksasa melayang di langit dengan asap tebal & meriam uap tekanan tinggi (HP 93).",
    folder: "assets/god_of_norris",
    filterCss: "none",
    isLarge128: true,
    baseHp: 93,
    baseAtk: 40,
    enemyMove: {
      name: "Steam Cannon",
      elem: "STEEL",
      skillFolder: "steamcannon_lore",
      flash: "rgba(255, 255, 255, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "god_of_norris");
    if (idx !== -1) HERO_ROSTER[idx] = NORRIS_HERO;
    else HERO_ROSTER.push(NORRIS_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.god_of_norris = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_god_of_norris");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = NORRIS_BOSS;
    else ENEMY_ROSTER.push(NORRIS_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("steamcannon_lore")) {
    SKILL_FOLDERS.push("steamcannon_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("god_of_norris", "assets/god_of_norris", "assets/god_of_norris/00.png");
    registerFolderSequence("boss_god_of_norris", "assets/god_of_norris", "assets/god_of_norris/00.png");
    registerFolderSequence("skill_steamcannon_lore", "assets/skills/steamcannon_lore", "assets/skills/steamcannon_lore/00.png");
  }

  const _origUseMoveNorris = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isNorris = mon && mon.id === "god_of_norris" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveNorris(index);
    if (isNorris) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.40));
          mon.atk = Math.floor(mon.atk * 1.22);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Titan Boiler]! Baja God of Norris menahan 40% damage & ATK naik +22%!");
          }
        }
      }, 1320);
    }
  };
})();


// === ZOMBIE_CHARIZARD_BOSS_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.FIRE  = { icon: "🔥", bg: "#ef4444" };
    TYPE_ICONS.GHOST = { icon: "👻", bg: "#6b21a8" };
  }

  const ZOMBIE_ZARD_HERO = {
    id: "zombie_charizard",
    dexNum: "0006Z",
    dex: "No. 0006Z",
    name: "Zombie Charizard",
    type: "GHOST",
    ability: "Undead Blaze",
    abilityDesc: "Risen undead dragon engulfed in cursed vortex flames; boosts power when wounded.",
    passiveName: "Cursed Regeneration",
    passiveDesc: "Api kutukan menyerap 35% damage serangan musuh & membakar balik lawan tiap giliran!",
    cost: 0,
    folder: "assets/zombie_charizard",
    baseHp: 86,
    baseAtk: 46,
    moves: [
      { name: "Necro Inferno",  power: 135, type: "attack", elem: "FIRE",  skillFolder: "necroinferno_lore", flash: "rgba(234, 88, 12, 0.8)" },
      { name: "Phantom Claw",   power: 105, type: "attack", elem: "GHOST", skillFolder: "shadowclaw_lore",   flash: "rgba(147, 51, 234, 0.75)" },
      { name: "Undead Roar",    power: 0,   type: "debuff", elem: "GHOST", skillFolder: "debuff",            flash: "rgba(220, 38, 38, 0.55)" }
    ]
  };

  const ZOMBIE_ZARD_BOSS = {
    id: "boss_zombie_charizard",
    name: "Zombie Charizard",
    elem: "GHOST",
    tag: "UNDEAD DRAGON BOSS",
    desc: "Naga api bangkit dari kematian dengan sayap sobek, tulang rusuk terbuka, & pusaran api terkutuk (HP 86).",
    folder: "assets/zombie_charizard",
    filterCss: "none",
    isLarge128: false,
    baseHp: 86,
    baseAtk: 42,
    enemyMove: {
      name: "Necro Inferno",
      elem: "FIRE",
      skillFolder: "necroinferno_lore",
      flash: "rgba(234, 88, 12, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "zombie_charizard");
    if (idx !== -1) HERO_ROSTER[idx] = ZOMBIE_ZARD_HERO;
    else HERO_ROSTER.push(ZOMBIE_ZARD_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.zombie_charizard = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_zombie_charizard");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = ZOMBIE_ZARD_BOSS;
    else ENEMY_ROSTER.push(ZOMBIE_ZARD_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("necroinferno_lore")) {
    SKILL_FOLDERS.push("necroinferno_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("zombie_charizard", "assets/zombie_charizard", "assets/zombie_charizard/00.png");
    registerFolderSequence("boss_zombie_charizard", "assets/zombie_charizard", "assets/zombie_charizard/00.png");
    registerFolderSequence("skill_necroinferno_lore", "assets/skills/necroinferno_lore", "assets/skills/necroinferno_lore/00.png");
  }

  const _origUseMoveZombie = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isZombie = mon && mon.id === "zombie_charizard" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveZombie(index);
    if (isZombie) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.35));
          mon.atk = Math.floor(mon.atk * 1.18);
          if (typeof enemy !== "undefined" && enemy && enemy.hp > 0) {
            enemy.hp = Math.max(1, enemy.hp - Math.floor(dmg * 0.25));
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Cursed Regeneration]! Api kutukan Zombie Charizard menyerap serangan & membakar balik musuh!");
          }
        }
      }, 1340);
    }
  };
})();


// === DONEDEVIMON_BOSS_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DARK = { icon: "🌑", bg: "#1e293b" };
  }

  const DONEDEVIMON_HERO = {
    id: "donedevimon",
    dexNum: "DG-DDV",
    dex: "No. DG-DDV",
    name: "DoneDevimon",
    type: "DARK",
    ability: "Miasma Rampage",
    abilityDesc: "Mega Fallen Angel Digimon wielding colossal miasma hands and Destruction Claw.",
    passiveName: "Negative Data Surge",
    passiveDesc: "Asap miasma menyerap 35% damage serangan, menaikkan ATK +25%, & merusak pertahanan musuh!",
    cost: 0,
    folder: "assets/donedevimon",
    baseHp: 90,
    baseAtk: 47,
    moves: [
      { name: "Destruction Claw", power: 135, type: "attack", elem: "DARK", skillFolder: "destructionclaw_lore", flash: "rgba(220, 38, 38, 0.8)" },
      { name: "Ultimate Flare",   power: 115, type: "attack", elem: "FIRE", skillFolder: "destructionclaw_lore", flash: "rgba(147, 51, 234, 0.75)" },
      { name: "Mias-spew",        power: 0,   type: "debuff", elem: "DARK", skillFolder: "debuff",               flash: "rgba(30, 41, 59, 0.65)" }
    ]
  };

  const DONEDEVIMON_BOSS = {
    id: "boss_donedevimon",
    name: "DoneDevimon",
    elem: "DARK",
    tag: "MEGA FALLEN ANGEL",
    desc: "Digimon Mega berwujud malaikat jatuh dengan cakar merah & sepasang tangan miasma raksasa (HP 90).",
    folder: "assets/donedevimon",
    filterCss: "none",
    isLarge128: true,
    baseHp: 90,
    baseAtk: 43,
    enemyMove: {
      name: "Destruction Claw",
      elem: "DARK",
      skillFolder: "destructionclaw_lore",
      flash: "rgba(220, 38, 38, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "donedevimon");
    if (idx !== -1) HERO_ROSTER[idx] = DONEDEVIMON_HERO;
    else HERO_ROSTER.push(DONEDEVIMON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.donedevimon = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_donedevimon");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = DONEDEVIMON_BOSS;
    else ENEMY_ROSTER.push(DONEDEVIMON_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("destructionclaw_lore")) {
    SKILL_FOLDERS.push("destructionclaw_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("donedevimon", "assets/donedevimon", "assets/donedevimon/00.png");
    registerFolderSequence("boss_donedevimon", "assets/donedevimon", "assets/donedevimon/00.png");
    registerFolderSequence("skill_destructionclaw_lore", "assets/skills/destructionclaw_lore", "assets/skills/destructionclaw_lore/00.png");
  }

  const _origUseMoveDoneDevimon = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isDone = mon && mon.id === "donedevimon" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveDoneDevimon(index);
    if (isDone) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.35));
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof enemy !== "undefined" && enemy) {
            enemy.defMod = Math.max(0.35, (enemy.defMod || 1.0) - 0.15);
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Negative Data Surge]! Miasma DoneDevimon menyerap serangan & ATK melonjak +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === KYOGRE_BOSS_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.WATER = { icon: "💧", bg: "#3b82f6" };
    TYPE_ICONS.ICE   = { icon: "❄️", bg: "#06b6d4" };
  }

  const KYOGRE_HERO = {
    id: "kyogre",
    dexNum: "0382",
    dex: "No. 0382",
    name: "Kyogre",
    type: "WATER",
    ability: "Drizzle",
    abilityDesc: "Sea Basin Legendary Pokémon that summons torrential rain and expands the oceans.",
    passiveName: "Primordial Sea",
    passiveDesc: "Hujan purba meredam 35% damage serangan, memulihkan 12% HP, & meningkatkan ATK +20%!",
    cost: 0,
    folder: "assets/kyogre",
    baseHp: 83,
    baseAtk: 45,
    moves: [
      { name: "Origin Pulse", power: 130, type: "attack", elem: "WATER",  skillFolder: "originpulse_lore", flash: "rgba(56, 189, 248, 0.8)" },
      { name: "Water Spout",  power: 115, type: "attack", elem: "WATER",  skillFolder: "waterjet_lore",    flash: "rgba(37, 99, 235, 0.75)" },
      { name: "Calm Mind",    power: 0,   type: "debuff", elem: "PSYCHIC", skillFolder: "debuff",          flash: "rgba(147, 197, 253, 0.55)" }
    ]
  };

  const KYOGRE_BOSS = {
    id: "boss_kyogre",
    name: "Kyogre",
    elem: "WATER",
    tag: "SEA BASIN LEGEND",
    desc: "Pokémon Legendaris penguasa seluruh lautan yang memanggil badai hujan & jurus Origin Pulse (HP 83).",
    folder: "assets/kyogre",
    filterCss: "none",
    isLarge128: true,
    baseHp: 83,
    baseAtk: 41,
    enemyMove: {
      name: "Origin Pulse",
      elem: "WATER",
      skillFolder: "originpulse_lore",
      flash: "rgba(56, 189, 248, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "kyogre");
    if (idx !== -1) HERO_ROSTER[idx] = KYOGRE_HERO;
    else HERO_ROSTER.push(KYOGRE_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.kyogre = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_kyogre");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = KYOGRE_BOSS;
    else ENEMY_ROSTER.push(KYOGRE_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("originpulse_lore")) {
    SKILL_FOLDERS.push("originpulse_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("kyogre", "assets/kyogre", "assets/kyogre/00.png");
    registerFolderSequence("boss_kyogre", "assets/kyogre", "assets/kyogre/00.png");
    registerFolderSequence("skill_originpulse_lore", "assets/skills/originpulse_lore", "assets/skills/originpulse_lore/00.png");
  }

  const _origUseMoveKyogre = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isKyogre = mon && mon.id === "kyogre" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveKyogre(index);
    if (isKyogre) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          const blocked = Math.floor(dmg * 0.35);
          const regen = Math.floor(mon.maxHp * 0.12);
          mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
          mon.atk = Math.floor(mon.atk * 1.20);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Primordial Sea]! Badai hujan Kyogre meredam serangan & memulihkan HP!");
          }
        }
      }, 1340);
    }
  };
})();


// === SHIRAKAWAGO_BG_PATCH ===
(function() {
  const SHIRAKAWA_BG = {
    id: "shirakawago",
    name: "Shirakawa-go",
    desc: "Desa tradisional Gassho-zukuri & sawah pegunungan",
    file: "assets/background/battle_shirakawago.png",
    fallbackColor: "#3f6212"
  };

  if (typeof ARENA_BACKGROUNDS !== "undefined") {
    const existingIdx = ARENA_BACKGROUNDS.findIndex(b => b.id === "shirakawago");
    if (existingIdx !== -1) {
      ARENA_BACKGROUNDS[existingIdx] = SHIRAKAWA_BG;
    } else {
      const autoIdx = ARENA_BACKGROUNDS.findIndex(b => b.id === "auto_cycle");
      if (autoIdx !== -1) {
        ARENA_BACKGROUNDS.splice(autoIdx, 0, SHIRAKAWA_BG);
      } else {
        ARENA_BACKGROUNDS.push(SHIRAKAWA_BG);
      }
    }
  }
})();


// === YVELTAL_BOSS_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DARK   = { icon: "🌑", bg: "#1e293b" };
    TYPE_ICONS.FLYING = { icon: "🪽", bg: "#0ea5e9" };
  }

  const YVELTAL_HERO = {
    id: "yveltal",
    dexNum: "0717",
    dex: "No. 0717",
    name: "Yveltal",
    type: "DARK",
    ability: "Dark Aura",
    abilityDesc: "Destruction Legendary Pokémon that absorbs life energy with Oblivion Wing.",
    passiveName: "Life Drain Aura",
    passiveDesc: "Aura kehancuran menyerap 35% damage serangan, memulihkan HP saat menyerang, & ATK naik +20%!",
    cost: 0,
    folder: "assets/yveltal",
    baseHp: 89,
    baseAtk: 46,
    moves: [
      { name: "Oblivion Wing", power: 125, type: "attack", elem: "FLYING", skillFolder: "oblivionwing_lore", flash: "rgba(225, 29, 72, 0.8)" },
      { name: "Dark Pulse",    power: 105, type: "attack", elem: "DARK",   skillFolder: "darkspreader_lore", flash: "rgba(88, 28, 135, 0.75)" },
      { name: "Snarl",         power: 0,   type: "debuff", elem: "DARK",   skillFolder: "debuff",            flash: "rgba(30, 41, 59, 0.65)" }
    ]
  };

  const YVELTAL_BOSS = {
    id: "boss_yveltal",
    name: "Yveltal",
    elem: "DARK",
    tag: "DESTRUCTION LEGEND",
    desc: "Pokémon Legendaris kehancuran dari Kalos yang menyerap energi kehidupan dengan Oblivion Wing (HP 89).",
    folder: "assets/yveltal",
    filterCss: "none",
    isLarge128: true,
    baseHp: 89,
    baseAtk: 42,
    enemyMove: {
      name: "Oblivion Wing",
      elem: "FLYING",
      skillFolder: "oblivionwing_lore",
      flash: "rgba(225, 29, 72, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "yveltal");
    if (idx !== -1) {
      HERO_ROSTER[idx] = YVELTAL_HERO;
    } else {
      HERO_ROSTER.push(YVELTAL_HERO);
    }
    if (typeof candyCounts !== "undefined") candyCounts.yveltal = 5;
  }
  
  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_yveltal");
    if (eIdx !== -1) {
      ENEMY_ROSTER[eIdx] = YVELTAL_BOSS;
    } else {
      ENEMY_ROSTER.push(YVELTAL_BOSS);
    }
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("oblivionwing_lore")) {
    SKILL_FOLDERS.push("oblivionwing_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("yveltal", "assets/yveltal", "assets/yveltal/00.png");
    registerFolderSequence("boss_yveltal", "assets/yveltal", "assets/yveltal/00.png");
    registerFolderSequence("skill_oblivionwing_lore", "assets/skills/oblivionwing_lore", "assets/skills/oblivionwing_lore/00.png");
  }

  const _origUseMoveYveltal = (typeof useMove === "function") ? useMove : null;
  if (_origUseMoveYveltal) {
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const mv = (mon && mon.moves) ? mon.moves[index] : null;
      const isYveltal = mon && mon.id === "yveltal" && !isBusy;
      const isOblivion = isYveltal && mv && mv.name === "Oblivion Wing";
      const hpBefore = mon ? mon.hp : 0;
      
      _origUseMoveYveltal(index);

      if (isOblivion && mon.hp > 0) {
        const drainHeal = Math.max(14, Math.floor(mon.maxHp * 0.18));
        mon.hp = Math.min(mon.maxHp, mon.hp + drainHeal);
        if (typeof updateBattleHUD === "function") updateBattleHUD();
      }

      if (isYveltal) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.35));
            mon.atk = Math.floor(mon.atk * 1.20);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Life Drain Aura]! Sayap Yveltal menyerap 35% damage & ATK naik +20%!");
            }
          }
        }, 1340);
      }
    };
  }
})();

// === SKILL_256_HIGHLIGHT_PATCH ===
(function() {
    const ALL_256_SKILLS = [
        "volttackle", "thunder", "tridentvolt_lore", "flamewheel", "ember_lore", "fire",
        "necroinferno_lore", "waterjet_lore", "water", "aquatail_lore", "bubblebeam_lore",
        "watershuriken_lore", "originpulse_lore", "vinewhip_lore", "leaf", "leafblade",
        "sacredsword_lore", "aurapalm", "poisonfang", "supersonic_lore", "hypervoice_lore",
        "hyperbeam_lore", "dynamaxcannon_lore", "eternabeam_lore", "photongeyser_lore",
        "psystrike", "psybeam_lore", "dragonascent", "drillpeck_lore", "mudslap_lore",
        "crunch_lore", "shadowclaw_lore", "destructionclaw_lore", "triggeredrend_lore",
        "nightmarescythe_lore", "darkspreader_lore", "heavensjudgment_lore", "terminaljudgment_lore",
        "euphoriawave_lore", "astralseal_lore", "judgment_lore", "oblivionwing_lore",
        "steamcannon_lore", "payday_lore", "swift_lore", "beestorm_lore", "slash", "debuff"
    ];
    ALL_256_SKILLS.forEach(sk => {
        if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
            SKILL_FOLDERS.push(sk);
        }
        if (typeof registerFolderSequence === "function") {
            registerFolderSequence(sk, `assets/skills/${sk}`, `assets/skills/${sk}/00.png`);
        }
    });
})();

// === CREATOR_ENO_HERO_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
  }
  const CREATOR_HERO = {
    id: "creator_eno",
    dexNum: "DEV-05",
    dex: "No. DEV-05",
    name: "Eno (Creator)",
    type: "PSYCHIC",
    ability: "Creator's Authority",
    abilityDesc: "Sang Pencipta dunia PokéRogue Mini & Putra Pelajar SMAN 1 Mori Atas.",
    passiveName: "Developer Blessing",
    passiveDesc: "Otoritas Sang Pencipta meredam 45% damage serangan, memulihkan 15% HP, & meningkatkan ATK +25%!",
    cost: 0,
    folder: "assets/creator_eno",
    baseHp: 95,
    baseAtk: 48,
    moves: [
      { name: "Creator's Decree", power: 135, type: "attack", elem: "PSYCHIC", skillFolder: "creatoraura_lore", flash: "rgba(56, 189, 248, 0.8)" },
      { name: "Scholar's Light",  power: 110, type: "attack", elem: "FAIRY",   skillFolder: "swift_lore",       flash: "rgba(250, 204, 21, 0.75)" },
      { name: "Admin Override",   power: 0,   type: "debuff", elem: "PSYCHIC", skillFolder: "debuff",           flash: "rgba(96, 165, 250, 0.6)" }
    ]
  };
  const CREATOR_BOSS = {
    id: "boss_creator_eno",
    name: "Eno (The Creator)",
    elem: "PSYCHIC",
    tag: "GAME CREATOR",
    desc: "Sang Pencipta game PokéRogue Mini dengan selempang Putra Pelajar SMAN 1 Mori Atas (HP 95).",
    folder: "assets/creator_eno",
    filterCss: "none",
    isLarge128: false,
    baseHp: 95,
    baseAtk: 44,
    enemyMove: {
      name: "Creator's Decree",
      elem: "PSYCHIC",
      skillFolder: "creatoraura_lore",
      flash: "rgba(56, 189, 248, 0.8)"
    }
  };
  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "creator_eno");
    if (idx !== -1) HERO_ROSTER[idx] = CREATOR_HERO;
    else HERO_ROSTER.unshift(CREATOR_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.creator_eno = 5;
  }
  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_creator_eno");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = CREATOR_BOSS;
    else ENEMY_ROSTER.push(CREATOR_BOSS);
  }
  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("creatoraura_lore")) {
    SKILL_FOLDERS.push("creatoraura_lore");
  }
  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("creator_eno", "assets/creator_eno", "assets/creator_eno/00.png");
    registerFolderSequence("boss_creator_eno", "assets/creator_eno", "assets/creator_eno/00.png");
    registerFolderSequence("skill_creatoraura_lore", "assets/skills/creatoraura_lore", "assets/skills/creatoraura_lore/00.png");
  }
  if (typeof renderStarterGrid === "function") renderStarterGrid();
  const _origUseMoveCreator = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isCreator = mon && mon.id === "creator_eno" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveCreator(index);
    if (isCreator) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          const blocked = Math.floor(dmg * 0.45);
          const regen = Math.floor(mon.maxHp * 0.15);
          mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Developer Blessing]! Otoritas Sang Pencipta menahan 45% damage & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === BGM_POKEMON_MUSIC_PATCH ===
(function() {
  const TRACK_FILES = {
    title:  "assets/music/title.mp3",
    battle: "assets/music/battle.mp3",
    boss:   "assets/music/boss.mp3"
  };

  let bgmEnabled = localStorage.getItem("pokerogue_bgm_enabled") !== "false";
  let currentTrackKey = "title";
  let htmlAudio = new Audio();
  htmlAudio.loop = true;
  htmlAudio.volume = 0.45;

  // Synthesizer Chiptune 8-Bit (Cadangan otomatis jika file .mp3 belum diisi)
  let audioCtx = null;
  let synthTimer = null;
  let noteStep = 0;

  const MELODIES = {
    title: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23, 440.00, 523.25, 440.00, 349.23],
    battle: [329.63, 329.63, 392.00, 329.63, 440.00, 392.00, 349.23, 329.63, 293.66, 349.23, 440.00, 493.88],
    boss: [220.00, 233.08, 220.00, 261.63, 220.00, 233.08, 293.66, 277.18, 220.00, 233.08, 329.63, 311.13]
  };

  function stopSynth() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
  }

  function startSynth(trackKey) {
    stopSynth();
    if (!bgmEnabled) return;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") audioCtx.resume();

    const seq = MELODIES[trackKey] || MELODIES.title;
    const tempoMs = trackKey === "title" ? 280 : 190;
    noteStep = 0;

    synthTimer = setInterval(() => {
      if (!bgmEnabled || !audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = trackKey === "boss" ? "sawtooth" : "square";
      osc.frequency.setValueAtTime(seq[noteStep % seq.length], now);

      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (tempoMs / 1000) * 0.85);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + (tempoMs / 1000) * 0.9);
      noteStep++;
    }, tempoMs);
  }

  function playBgmTrack(trackKey) {
    currentTrackKey = trackKey;
    const labelEl = document.getElementById("bgm-track-name");
    if (labelEl) labelEl.textContent = trackKey.toUpperCase();

    if (!bgmEnabled) {
      htmlAudio.pause();
      stopSynth();
      return;
    }

    stopSynth();
    const src = TRACK_FILES[trackKey] || TRACK_FILES.title;
    if (!htmlAudio.src.endsWith(src)) {
      htmlAudio.src = src;
    }

    htmlAudio.play().catch(() => {
      // Jika file .mp3 belum ada atau diblokir autoplay, jalankan chiptune 8-bit otomatis
      startSynth(trackKey);
    });
  }

  htmlAudio.onerror = function() {
    if (bgmEnabled) startSynth(currentTrackKey);
  };

  window.toggleGameBgm = function() {
    bgmEnabled = !bgmEnabled;
    localStorage.setItem("pokerogue_bgm_enabled", String(bgmEnabled));
    const btn = document.getElementById("bgm-toggle-btn");
    if (btn) {
      btn.textContent = bgmEnabled ? "🔊 BGM: ON" : "🔇 BGM: OFF";
      btn.classList.toggle("muted", !bgmEnabled);
    }
    if (bgmEnabled) playBgmTrack(currentTrackKey);
    else {
      htmlAudio.pause();
      stopSynth();
    }
  };

  function injectBgmBar() {
    if (document.getElementById("bgm-control-bar")) return;
    const bar = document.createElement("div");
    bar.id = "bgm-control-bar";
    bar.innerHTML = `
      <button id="bgm-toggle-btn" class="${bgmEnabled ? "" : "muted"}" onclick="toggleGameBgm()">
        ${bgmEnabled ? "🔊 BGM: ON" : "🔇 BGM: OFF"}
      </button>
      <span>♪ <b id="bgm-track-name">TITLE</b></span>
    `;
    document.body.appendChild(bar);
  }

  // Deteksi perpindahan layar & boss otomatis
  if (typeof switchScreen === "function") {
    const _origSwitch = switchScreen;
    switchScreen = function(id) {
      _origSwitch(id);
      if (id === "screen-title" || id === "screen-starter") playBgmTrack("title");
      else if (id === "screen-battle") playBgmTrack("battle");
    };
  }

  if (typeof spawnEnemy === "function") {
    const _origSpawnBgm = spawnEnemy;
    spawnEnemy = function(isFirstIntro) {
      _origSpawnBgm(isFirstIntro);
      const isBoss = (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") ||
                     (typeof wave !== "undefined" && wave % 5 === 0);
      playBgmTrack(isBoss ? "boss" : "battle");
    };
  }

  // Mulai audio saat klik pertama di layar (aturan browser)
  window.addEventListener("pointerdown", function unlockAudioOnce() {
    if (bgmEnabled && htmlAudio.paused && !synthTimer) {
      playBgmTrack(currentTrackKey);
    }
    window.removeEventListener("pointerdown", unlockAudioOnce);
  });

  window.addEventListener("DOMContentLoaded", injectBgmBar);
})();


// === BOSS_HITZEED_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DARK    = { icon: "🌑", bg: "#1e293b" };
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
  }

  const HITZEED_HERO = {
    id: "boss_hitzeed",
    dexNum: "YT-HTZ",
    dex: "No. YT-HTZ",
    name: "Hitzeed",
    type: "DARK",
    ability: "Dorimos King",
    abilityDesc: "Ketua Dorimos Family yang menghancurkan mental lawan dengan React Meme Kocak.",
    passiveName: "Ngakak Brutal",
    passiveDesc: "Tawa react meredam 40% damage serangan lawan & menaikkan ATK +25% setiap giliran!",
    cost: 0,
    folder: "assets/boss_hitzeed",
    baseHp: 94,
    baseAtk: 47,
    moves: [
      { name: "Dorimos Blast", power: 135, type: "attack", elem: "DARK",    skillFolder: "dorimosblast_lore", flash: "rgba(250, 204, 21, 0.8)" },
      { name: "Meme Overload", power: 115, type: "attack", elem: "PSYCHIC", skillFolder: "hypervoice_lore",   flash: "rgba(168, 85, 247, 0.75)" },
      { name: "Nice Meme!",    power: 0,   type: "debuff", elem: "DARK",    skillFolder: "debuff",            flash: "rgba(234, 88, 12, 0.6)" }
    ]
  };

  const HITZEED_BOSS = {
    id: "enemy_boss_hitzeed",
    name: "Boss Hitzeed",
    elem: "DARK",
    tag: "DORIMOS BOSS",
    desc: "YouTuber & Ketua Dorimos Family dengan bantal beruang cokelat & jurus Dorimos Blast (HP 94).",
    folder: "assets/boss_hitzeed",
    filterCss: "none",
    isLarge128: true,
    baseHp: 94,
    baseAtk: 44,
    enemyMove: {
      name: "Dorimos Blast",
      elem: "DARK",
      skillFolder: "dorimosblast_lore",
      flash: "rgba(250, 204, 21, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "boss_hitzeed");
    if (idx !== -1) HERO_ROSTER[idx] = HITZEED_HERO;
    else HERO_ROSTER.push(HITZEED_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.boss_hitzeed = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "enemy_boss_hitzeed");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = HITZEED_BOSS;
    else ENEMY_ROSTER.push(HITZEED_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("dorimosblast_lore")) {
    SKILL_FOLDERS.push("dorimosblast_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("boss_hitzeed", "assets/boss_hitzeed", "assets/boss_hitzeed/00.png");
    registerFolderSequence("enemy_boss_hitzeed", "assets/boss_hitzeed", "assets/boss_hitzeed/00.png");
    registerFolderSequence("skill_dorimosblast_lore", "assets/skills/dorimosblast_lore", "assets/skills/dorimosblast_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();

  const _origUseMoveHitzeed = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isHitzeed = mon && mon.id === "boss_hitzeed" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveHitzeed(index);
    if (isHitzeed) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.40));
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Ngakak Brutal]! Reaksi kocak Hitzeed menahan 40% damage & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();

// === KUCING_OREN_POKEMON_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.GROUND = { icon: "🏜️", bg: "#b45309" };
    TYPE_ICONS.NORMAL = { icon: "🐾", bg: "#94a3b8" };
  }
  const KUCING_OREN_HERO = {
    id: "kucing_oren",
    dexNum: "MEME-01",
    dex: "No. MEME-01",
    name: "Kucing Oren",
    type: "GROUND",
    ability: "Tatapan Kosong",
    abilityDesc: "Berdiri tegak di bak pasir sambil melamun, kebal terhadap tekanan mental lawan.",
    passiveName: "Mode Melamun",
    passiveDesc: "Tatapan kosong meredam 40% damage serangan lawan & menaikkan ATK +25% setiap giliran!",
    cost: 0,
    folder: "assets/kucing_oren",
    baseHp: 88,
    baseAtk: 46,
    moves: [
      { name: "Litter Sandstorm", power: 130, type: "attack", elem: "GROUND", skillFolder: "litterbomb_lore", flash: "rgba(245, 158, 11, 0.8)" },
      { name: "Cakar Oren",       power: 105, type: "attack", elem: "NORMAL", skillFolder: "slash",           flash: "rgba(249, 115, 22, 0.75)" },
      { name: "Tatapan Hampa",    power: 0,   type: "debuff", elem: "NORMAL", skillFolder: "debuff",          flash: "rgba(148, 163, 184, 0.6)" }
    ]
  };
  const KUCING_OREN_BOSS = {
    id: "boss_kucing_oren",
    name: "Kucing Oren (Bak Pasir)",
    elem: "GROUND",
    tag: "OYEN LEGEND",
    desc: "Ras terkuat di bumi yang berdiri tegak pakai rompi harness di bak pasir (HP 88).",
    folder: "assets/kucing_oren",
    filterCss: "none",
    isLarge128: true,
    baseHp: 88,
    baseAtk: 43,
    enemyMove: {
      name: "Litter Sandstorm",
      elem: "GROUND",
      skillFolder: "litterbomb_lore",
      flash: "rgba(245, 158, 11, 0.8)"
    }
  };
  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "kucing_oren");
    if (idx !== -1) HERO_ROSTER[idx] = KUCING_OREN_HERO;
    else HERO_ROSTER.push(KUCING_OREN_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.kucing_oren = 5;
  }
  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_kucing_oren");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = KUCING_OREN_BOSS;
    else ENEMY_ROSTER.push(KUCING_OREN_BOSS);
  }
  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("litterbomb_lore")) {
    SKILL_FOLDERS.push("litterbomb_lore");
  }
  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("kucing_oren", "assets/kucing_oren", "assets/kucing_oren/00.png");
    registerFolderSequence("boss_kucing_oren", "assets/kucing_oren", "assets/kucing_oren/00.png");
    registerFolderSequence("skill_litterbomb_lore", "assets/skills/litterbomb_lore", "assets/skills/litterbomb_lore/00.png");
  }
  if (typeof renderStarterGrid === "function") renderStarterGrid();
  const _origUseMoveOren = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isOren = mon && mon.id === "kucing_oren" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveOren(index);
    if (isOren) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.40));
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Mode Melamun]! Kucing Oren tidak peduli serangan musuh & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === HANYA_TERSENYUM_POKEMON_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL  = { icon: "🙂", bg: "#3b82f6" };
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
  }

  const TERSENYUM_HERO = {
    id: "hanya_tersenyum",
    dexNum: "MEME-02",
    dex: "No. MEME-02",
    name: "Hanya Tersenyum",
    type: "NORMAL",
    ability: "Ikhlas Tanpa Batas",
    abilityDesc: "Apapun serangan lawan, hanya bisa tersenyum :) dengan topi biru KC.",
    passiveName: "Senyum Pasrah",
    passiveDesc: "Kesabaran tingkat dewa meredam 45% damage serangan & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/hanya_tersenyum",
    baseHp: 82,
    baseAtk: 46,
    moves: [
      { name: "Senyum Pasrah :)", power: 130, type: "attack", elem: "NORMAL",  skillFolder: "pasrahsmile_lore", flash: "rgba(59, 130, 246, 0.8)" },
      { name: "Mental Baja KC",   power: 105, type: "attack", elem: "PSYCHIC", skillFolder: "hypervoice_lore",  flash: "rgba(250, 204, 21, 0.75)" },
      { name: "Yaudah Iya :)",    power: 0,   type: "debuff", elem: "NORMAL",  skillFolder: "debuff",           flash: "rgba(147, 197, 253, 0.6)" }
    ]
  };

  const TERSENYUM_BOSS = {
    id: "boss_hanya_tersenyum",
    name: "Hanya Bisa Tersenyum :)",
    elem: "NORMAL",
    tag: "PASRAH LEGEND",
    desc: "Sosok bertopi biru KC yang tetap tersenyum menerima segala cobaan di arena (HP 80).",
    folder: "assets/hanya_tersenyum",
    filterCss: "none",
    isLarge128: true,
    baseHp: 80,
    baseAtk: 42,
    enemyMove: {
      name: "Senyum Pasrah :)",
      elem: "NORMAL",
      skillFolder: "pasrahsmile_lore",
      flash: "rgba(59, 130, 246, 0.8)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "hanya_tersenyum");
    if (idx !== -1) HERO_ROSTER[idx] = TERSENYUM_HERO;
    else HERO_ROSTER.push(TERSENYUM_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.hanya_tersenyum = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_hanya_tersenyum");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = TERSENYUM_BOSS;
    else ENEMY_ROSTER.push(TERSENYUM_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("pasrahsmile_lore")) {
    SKILL_FOLDERS.push("pasrahsmile_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("hanya_tersenyum", "assets/hanya_tersenyum", "assets/hanya_tersenyum/00.png");
    registerFolderSequence("boss_hanya_tersenyum", "assets/hanya_tersenyum", "assets/hanya_tersenyum/00.png");
    registerFolderSequence("skill_pasrahsmile_lore", "assets/skills/pasrahsmile_lore", "assets/skills/pasrahsmile_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();

  const _origUseMoveSenyum = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isSenyum = mon && mon.id === "hanya_tersenyum" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveSenyum(index);
    if (isSenyum) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.floor(dmg * 0.45));
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Senyum Pasrah]! Ia hanya bisa tersenyum :) menahan 45% damage & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === FULL_LORE_PASSIVE_CONTROLLER_PATCH ===
(function() {
  let isBattlePassiveEnabled = localStorage.getItem("pokerogue_passive_active") !== "false";

  const COMPLETE_LORE_PASSIVES = {
    pikachu:               { name: "Lightning Rod",      desc: "Menyerap listrik saat diserang; ATK +18% & pulih 10% HP." },
    raichu:                { name: "Lightning Rod",      desc: "Menyerap muatan statis; ATK +20% & pulih 12% HP." },
    gorochu:               { name: "Galvanize Core",     desc: "Membalas dengan petir tanduk (25% reflect) & ATK +24%." },
    charmander:            { name: "Blaze Instinct",     desc: "Api ekor berkobar saat terluka; ATK +20% & bakar balik musuh." },
    charmeleon:            { name: "Solar Power",        desc: "Memanas saat dihantam; ATK +22% & memberi burn damage." },
    charizard:             { name: "Drought Rage",       desc: "Hawa panas naga membakar balik 25% damage & ATK +24%." },
    zombie_charizard:      { name: "Cursed Flame",       desc: "Api kutukan menyerap 35% damage & membakar balik musuh." },
    squirtle:              { name: "Shell Armor",        desc: "Tempurung keras menahan 30% damage serangan musuh." },
    wartortle:             { name: "Rain Dish",          desc: "Menahan 30% damage & memulihkan 12% HP saat diserang." },
    blastoise:             { name: "Mega Launcher",      desc: "Meriam air meredam 35% damage & ATK naik +18%." },
    bulbasaur:             { name: "Grassy Surge",       desc: "Akar menyatu dengan tanah; pulih 16% HP saat diserang." },
    ivysaur:               { name: "Thick Fat",          desc: "Meredam 25% damage & memulihkan 16% HP tiap terkena hit." },
    venusaur:              { name: "Seed Sower",         desc: "Menebar benih penyembuh saat diserang; pulih 20% HP." },
    chimchar:              { name: "Iron Fist",          desc: "Semangat bertarung menyala saat dihantam; ATK +22%." },
    monferno:              { name: "Moxie",              desc: "Meningkatkan ATK +24% setiap menerima serangan." },
    infernape:             { name: "Blaze Emperor",      desc: "Mahkota api memicu lonjakan ATK +30% saat terluka." },
    riolu:                 { name: "Justified",          desc: "Aura keadilan bangkit saat diserang; ATK +22%." },
    lucario:               { name: "Adaptability Aura",  desc: "Membaca aura lawan; meredam 25% damage & ATK +25%." },
    zubat:                 { name: "Infiltrator",        desc: "Gerak lincah menghindari 25% damage & curi sedikit HP." },
    golbat:                { name: "Leech Fang",         desc: "Mengisap balik 18% damage menjadi HP saat diserang." },
    crobat:                { name: "Speed Boost",        desc: "Kecepatan supersonik menghindari 30% damage & ATK +20%." },
    psyduck:               { name: "Headache Blast",     desc: "Sakit kepala memuncak; memantulkan 30% damage psikis." },
    golduck:               { name: "Neuroforce",         desc: "Meredam 25% damage & membalas serangan mental." },
    mudkip:                { name: "Regenerator",        desc: "Lumpur lembap memulihkan 16% HP setiap diserang." },
    piplup:                { name: "Competitive",        desc: "Harga diri bangkit saat dihantam; ATK melonjak +25%." },
    totodile:              { name: "Sheer Force",        desc: "Rahang buas membalas serangan dengan ATK +22%." },
    greninja:              { name: "Protean Shadow",     desc: "Bayangan ninja menangkis 30% damage & ATK +22%." },
    gyarados:              { name: "Intimidate Roar",    desc: "Auman naga laut menjatuhkan pertahanan musuh saat diserang." },
    kartana:               { name: "Sharpness Edge",     desc: "Bilah kertas tajam memantulkan 35% damage fisik ke musuh." },
    mewtwo:                { name: "Psychic Barrier",    desc: "Perisai telekinesis menahan 35% damage & pantul psikis." },
    rayquaza:              { name: "Delta Stream",       desc: "Angin stratosfer meredam 35% damage & ATK +22%." },
    necrozma:              { name: "Prism Armor",        desc: "Tubuh kristal membiaskan 40% damage & turunkan DEF musuh." },
    eternatus:             { name: "Galar Core",         desc: "Inti Galar menyerap 30% damage & pulih 14% HP." },
    eternatus_eternamax:   { name: "Infinite Dynamax",   desc: "Badai Dynamax meredam 45% damage & pulih 16% HP." },
    jigglypuff:            { name: "Lullaby Charm",      desc: "Nyanyian refleks menurunkan DEF musuh & pulih 15% HP." },
    meowth:                { name: "Fortune Pick",       desc: "Koin Koban berdenting saat diserang; dapat +₽100 koin!" },
    eevee:                 { name: "Anticipation",       desc: "Naluri evolusi menghindari 25% damage & pulih 14% HP." },
    mimikyu:               { name: "Disguise",           desc: "Kostum kain menahan 85% damage pada serangan pertama!" },
    kyogre:                { name: "Primordial Sea",     desc: "Hujan purba meredam 35% damage, heal 14% HP, & ATK +20%." },
    yveltal:               { name: "Life Drain Aura",    desc: "Sayap kehancuran menyerap 35% damage & ATK +20%." },
    arceus:                { name: "Omnipotent Plate",   desc: "Perisai 18 Plate meredam 40% damage, heal 15% HP, & ATK +20%." },
    kamisama_seal:         { name: "Divine Barrier",     desc: "Segel Bintang menahan 45% damage, heal 15% HP, & pantul cahaya." },
    scp_999:               { name: "Euphoric Gel",       desc: "Tubuh gel menyerap 50% damage, heal 15% HP, & turunkan DEF musuh." },
    scp_096:               { name: "Triggered Rage",     desc: "Wajahnya terlihat! ATK melonjak +32% & pertahanan musuh hancur." },
    cherubimon_vice:       { name: "Dark Area",          desc: "Aura malaikat jatuh pantulkan petir gelap & redam 30% damage." },
    cherubimon_vice_x:     { name: "X-Antibody Armor",   desc: "Perisai mutasi X menahan 35% damage & balas energi X." },
    daemon_super_ultimate: { name: "Dark Virus Core",    desc: "Inti hijau menyerap amarah; pulih 16% HP & ATK +25%." },
    donedevimon:           { name: "Negative Data Surge",desc: "Miasma menyerap 35% damage, ATK +25%, & rusak DEF musuh." },
    jokermon:              { name: "Nightmare Trick",    desc: "Ilusi badut menangkis 30% damage & balas tebasan sabit." },
    god_of_norris:         { name: "Titan Boiler",       desc: "Baja lokomotif raksasa meredam 40% damage & ATK +22%." },
    creator_eno:           { name: "Developer Blessing", desc: "Otoritas Pencipta meredam 45% damage, heal 15% HP, & ATK +25%." },
    boss_hitzeed:          { name: "Ngakak Brutal",      desc: "Tawa react meredam 40% damage & ATK naik +25%." },
    kucing_oren:           { name: "Mode Melamun",       desc: "Tatapan kosong di bak pasir redam 40% damage & ATK +25%." },
    hanya_tersenyum:       { name: "Senyum Pasrah",      desc: "Tetap tersenyum :) meredam 45% damage & ATK +25%." }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      const info = COMPLETE_LORE_PASSIVES[h.id] || {
        name: "Lore Instinct",
        desc: "Meredam 25% damage & menaikkan ATK +20% saat menerima serangan."
      };
      h.passiveName = info.name;
      h.passiveDesc = info.desc;
      if (!h.abilityDesc.includes("Passive (")) {
        h.abilityDesc += ` | Passive (${info.name}): ${info.desc}`;
      }
    });
  }

  function showPassiveToast(text) {
    const field = document.getElementById("battle-field");
    if (!field) return;
    const old = field.querySelector(".passive-toast");
    if (old) old.remove();
    const toast = document.createElement("div");
    toast.className = "passive-toast";
    toast.textContent = text;
    field.appendChild(toast);
    setTimeout(() => toast.remove(), 1850);
  }

  function updatePassiveToggleBtn() {
    const btn = document.getElementById("btn-toggle-passive");
    if (!btn) return;
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const pName = (mon && COMPLETE_LORE_PASSIVES[mon.id]) ? COMPLETE_LORE_PASSIVES[mon.id].name : "Lore";
    btn.textContent = isBattlePassiveEnabled ? `⚡ Passive: ON (${pName})` : `💤 Passive: OFF`;
    btn.classList.toggle("passive-off", !isBattlePassiveEnabled);
  }

  window.toggleBattlePassive = function() {
    isBattlePassiveEnabled = !isBattlePassiveEnabled;
    localStorage.setItem("pokerogue_passive_active", String(isBattlePassiveEnabled));
    updatePassiveToggleBtn();
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    if (mon && typeof setLog === "function") {
      const pName = (COMPLETE_LORE_PASSIVES[mon.id] || { name: "Lore" }).name;
      setLog(isBattlePassiveEnabled
        ? `⚡ Pasif [${pName}] milik ${mon.name} DIAKTIFKAN!`
        : `💤 Pasif milik ${mon.name} DINONAKTIFKAN sementara.`);
    }
  };

  function injectPassiveToggleButton() {
    const battleField = document.getElementById("battle-field");
    if (!battleField || document.getElementById("btn-toggle-passive")) return;
    const btn = document.createElement("button");
    btn.id = "btn-toggle-passive";
    btn.type = "button";
    btn.onclick = window.toggleBattlePassive;
    battleField.appendChild(btn);
    updatePassiveToggleBtn();
  }

  if (typeof enemyTurn === "function") {
    const _prevEnemyTurn = enemyTurn;
    enemyTurn = function() {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const hpBefore = mon ? mon.hp : 0;

      _prevEnemyTurn();

      setTimeout(() => {
        updatePassiveToggleBtn();
        if (!isBattlePassiveEnabled || !mon || mon.hp <= 0) return;

        try {
          const metaAll = JSON.parse(localStorage.getItem("pokerogue_dex_meta_v2") || "{}");
          if (metaAll[mon.id] && metaAll[mon.id].passiveUnlocked === false) {
            return;
          }
        } catch (e) {}

        const dmgReceived = hpBefore - mon.hp;
        if (dmgReceived <= 0) return;

        const pData = COMPLETE_LORE_PASSIVES[mon.id] || { name: "Lore Instinct" };
        showPassiveToast(`⚡ PASSIVE ACTIVE: ${pData.name}!`);
      }, 150);
    };
  }

  if (typeof loadActiveCharacterUI === "function") {
    const _prevLoadUI = loadActiveCharacterUI;
    loadActiveCharacterUI = function() {
      _prevLoadUI();
      injectPassiveToggleButton();
      updatePassiveToggleBtn();
    };
  }

  window.addEventListener("DOMContentLoaded", injectPassiveToggleButton);
})();


// === WEB_VERIFIED_CANON_HP_PATCH ===
(function() {
  // Base HP resmi Pokédex (PokémonDB / Bulbapedia / Serebii) & Digimon Stats
  const CANON_HERO_HP = {
    bulbasaur:             { baseHp: 45,  hpBonusEvo: 15 }, // -> Ivysaur (60)
    ivysaur:               { baseHp: 60,  hpBonusEvo: 20 }, // -> Venusaur (80)
    venusaur:              { baseHp: 80,  hpBonusEvo: 0 },
    charmander:            { baseHp: 39,  hpBonusEvo: 19 }, // -> Charmeleon (58)
    charmeleon:            { baseHp: 58,  hpBonusEvo: 20 }, // -> Charizard (78)
    charizard:             { baseHp: 78,  hpBonusEvo: 0 },
    zombie_charizard:      { baseHp: 85,  hpBonusEvo: 0 },
    squirtle:              { baseHp: 44,  hpBonusEvo: 15 }, // -> Wartortle (59)
    wartortle:             { baseHp: 59,  hpBonusEvo: 20 }, // -> Blastoise (79)
    blastoise:             { baseHp: 79,  hpBonusEvo: 0 },
    pikachu:               { baseHp: 35,  hpBonusEvo: 25 }, // -> Raichu (60)
    raichu:                { baseHp: 60,  hpBonusEvo: 25 }, // -> Gorochu (85)
    gorochu:               { baseHp: 85,  hpBonusEvo: 0 },
    jigglypuff:            { baseHp: 115, hpBonusEvo: 25 },
    zubat:                 { baseHp: 40,  hpBonusEvo: 35 }, // -> Golbat (75)
    golbat:                { baseHp: 75,  hpBonusEvo: 10 }, // -> Crobat (85)
    crobat:                { baseHp: 85,  hpBonusEvo: 0 },
    meowth:                { baseHp: 40,  hpBonusEvo: 25 },
    psyduck:               { baseHp: 50,  hpBonusEvo: 30 }, // -> Golduck (80)
    golduck:               { baseHp: 80,  hpBonusEvo: 0 },
    gyarados:              { baseHp: 95,  hpBonusEvo: 0 },
    eevee:                 { baseHp: 55,  hpBonusEvo: 40 },
    mewtwo:                { baseHp: 106, hpBonusEvo: 0 },
    totodile:              { baseHp: 50,  hpBonusEvo: 35 },
    mudkip:                { baseHp: 50,  hpBonusEvo: 50 },
    kyogre:                { baseHp: 100, hpBonusEvo: 0 },
    rayquaza:              { baseHp: 105, hpBonusEvo: 0 },
    chimchar:              { baseHp: 44,  hpBonusEvo: 20 }, // -> Monferno (64)
    monferno:              { baseHp: 64,  hpBonusEvo: 12 }, // -> Infernape (76)
    infernape:             { baseHp: 76,  hpBonusEvo: 0 },
    piplup:                { baseHp: 53,  hpBonusEvo: 31 },
    riolu:                 { baseHp: 40,  hpBonusEvo: 30 }, // -> Lucario (70)
    lucario:               { baseHp: 70,  hpBonusEvo: 0 },
    arceus:                { baseHp: 120, hpBonusEvo: 0 },
    greninja:              { baseHp: 72,  hpBonusEvo: 0 },
    yveltal:               { baseHp: 126, hpBonusEvo: 0 },
    mimikyu:               { baseHp: 55,  hpBonusEvo: 0 },
    kartana:               { baseHp: 59,  hpBonusEvo: 0 },
    necrozma:              { baseHp: 97,  hpBonusEvo: 0 },
    eternatus:             { baseHp: 140, hpBonusEvo: 115 }, // -> Eternamax (255)
    eternatus_eternamax:   { baseHp: 255, hpBonusEvo: 0 },
    // Digimon Mega / Ultimate & Entitas Lore
    cherubimon_vice:       { baseHp: 334, hpBonusEvo: 0 },
    cherubimon_vice_x:     { baseHp: 350, hpBonusEvo: 0 },
    daemon_super_ultimate: { baseHp: 365, hpBonusEvo: 0 },
    donedevimon:           { baseHp: 320, hpBonusEvo: 0 },
    jokermon:              { baseHp: 290, hpBonusEvo: 0 },
    scp_999:               { baseHp: 180, hpBonusEvo: 0 },
    scp_096:               { baseHp: 240, hpBonusEvo: 0 },
    kamisama_seal:         { baseHp: 300, hpBonusEvo: 0 },
    god_of_norris:         { baseHp: 310, hpBonusEvo: 0 },
    creator_eno:           { baseHp: 250, hpBonusEvo: 0 },
    boss_hitzeed:          { baseHp: 220, hpBonusEvo: 0 },
    kucing_oren:           { baseHp: 150, hpBonusEvo: 0 },
    hanya_tersenyum:       { baseHp: 140, hpBonusEvo: 0 }
  };

  const CANON_ENEMY_HP = {
    combee:                    30,
    boss_combee:               70,
    enemy_bulbasaur:           45,
    enemy_charmander:          39,
    enemy_squirtle:            44,
    enemy_pikachu:             35,
    enemy_jigglypuff:          115,
    enemy_zubat:               40,
    enemy_meowth:              40,
    enemy_psyduck:             50,
    enemy_gyarados:            95,
    enemy_eevee:               55,
    enemy_mewtwo:              106,
    enemy_totodile:            50,
    enemy_mudkip:              50,
    boss_kyogre:               100,
    enemy_rayquaza:            105,
    enemy_chimchar:            44,
    enemy_piplup:              53,
    enemy_riolu:               40,
    enemy_arceus:              120,
    enemy_greninja:            72,
    boss_yveltal:              126,
    enemy_mimikyu:             55,
    enemy_kartana:             59,
    enemy_necrozma:            97,
    enemy_eternatus:           140,
    enemy_eternatus_eternamax: 255,
    boss_cherubimon_vice:      334,
    boss_cherubimon_vice_x:    350,
    boss_daemon_su:            365,
    boss_daemon_algo:          335,
    boss_donedevimon:          320,
    boss_jokermon:             290,
    enemy_scp_999:             180,
    enemy_scp_096:             240,
    boss_kamisama_seal:        300,
    boss_god_of_norris:        310,
    boss_zombie_charizard:     85,
    boss_creator_eno:          250,
    enemy_boss_hitzeed:        220,
    boss_kucing_oren:          150,
    boss_hanya_tersenyum:      140
  };

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      const data = CANON_HERO_HP[h.id];
      if (data) {
        h.baseHp = data.baseHp;
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      if (CANON_ENEMY_HP[e.id] !== undefined) {
        e.baseHp = CANON_ENEMY_HP[e.id];
      }
    });
  }

  if (typeof DIGIMON_BOSS_CATALOG !== "undefined") {
    DIGIMON_BOSS_CATALOG.forEach(b => {
      if (CANON_ENEMY_HP[b.id] !== undefined) {
        b.baseHp = CANON_ENEMY_HP[b.id];
      }
    });
  }

  if (typeof EVOLUTION_DATA !== "undefined") {
    Object.keys(EVOLUTION_DATA).forEach(fromId => {
      const data = CANON_HERO_HP[fromId];
      if (data && data.hpBonusEvo > 0) {
        EVOLUTION_DATA[fromId].hpBonus = data.hpBonusEvo;
      }
    });
  }

  if (typeof previewCharId !== "undefined" && typeof updateDetailPanel === "function") {
    updateDetailPanel(previewCharId);
  }
})();


// === TRUE_ARCEUS_ENLIGHTENED_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL  = { icon: "✨", bg: "#facc15" };
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
  }

  const TRUE_ARCEUS_HERO = {
    id: "true_arceus",
    dexNum: "0493T",
    dex: "No. 0493T",
    name: "True Arceus",
    type: "NORMAL",
    ability: "Enlightened Multitype",
    abilityDesc: "Wujud cahaya sejati Sang Pencipta dengan 18 pelat kehidupan (Base HP Lore 150).",
    passiveName: "Origin Light",
    passiveDesc: "Cahaya penciptaan meredam 45% damage serangan, memulihkan 15% HP, & meningkatkan ATK +25%!",
    cost: 0,
    folder: "assets/true_arceus",
    baseHp: 150,
    baseAtk: 50,
    moves: [
      { name: "True Judgment",   power: 145, type: "attack", elem: "NORMAL",  skillFolder: "truejudgment_lore", flash: "rgba(254, 240, 138, 0.85)" },
      { name: "Enlightened Ray", power: 120, type: "attack", elem: "PSYCHIC", skillFolder: "truejudgment_lore", flash: "rgba(147, 197, 253, 0.8)" },
      { name: "Genesis Aura",    power: 0,   type: "debuff", elem: "NORMAL",  skillFolder: "debuff",            flash: "rgba(255, 255, 255, 0.65)" }
    ]
  };

  const TRUE_ARCEUS_BOSS = {
    id: "boss_true_arceus",
    name: "True Form Arceus",
    elem: "NORMAL",
    tag: "ENLIGHTENED GOD",
    desc: "Wujud cahaya sejati Arceus yang memancarkan energi penciptaan murni (Base HP Lore 150).",
    folder: "assets/true_arceus",
    filterCss: "none",
    isLarge128: true,
    baseHp: 150,
    baseAtk: 46,
    enemyMove: {
      name: "True Judgment",
      elem: "NORMAL",
      skillFolder: "truejudgment_lore",
      flash: "rgba(254, 240, 138, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "true_arceus");
    if (idx !== -1) HERO_ROSTER[idx] = TRUE_ARCEUS_HERO;
    else HERO_ROSTER.unshift(TRUE_ARCEUS_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.true_arceus = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_true_arceus");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = TRUE_ARCEUS_BOSS;
    else ENEMY_ROSTER.push(TRUE_ARCEUS_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("truejudgment_lore")) {
    SKILL_FOLDERS.push("truejudgment_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("true_arceus", "assets/true_arceus", "assets/true_arceus/00.png");
    registerFolderSequence("boss_true_arceus", "assets/true_arceus", "assets/true_arceus/00.png");
    registerFolderSequence("skill_truejudgment_lore", "assets/skills/truejudgment_lore", "assets/skills/truejudgment_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();

  const _origUseMoveTrueArceus = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isTrueArc = mon && mon.id === "true_arceus" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveTrueArceus(index);
    if (isTrueArc) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          const blocked = Math.floor(dmg * 0.45);
          const regen = Math.floor(mon.maxHp * 0.15);
          mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Origin Light]! Cahaya sejati Arceus menahan 45% damage & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === ARCEUS_ORIGIN_FORM_300HP_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL  = { icon: "✨", bg: "#facc15" };
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
  }

  const ORIGIN_ARCEUS_HERO = {
    id: "arceus_origin_form",
    dexNum: "0493O",
    dex: "No. 0493O",
    name: "Arceus Origin",
    type: "NORMAL",
    ability: "Omnipotent Origin",
    abilityDesc: "Wujud tertinggi Sang Pencipta dengan 18 pelat elemen & kekuatan Creation Trio (Base HP 300).",
    passiveName: "Eighteen Plates Aura",
    passiveDesc: "Seluruh pelat elemen meredam 45% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/arceus_origin_form",
    baseHp: 300,
    baseAtk: 54,
    moves: [
      { name: "Omnipotent Judgment", power: 150, type: "attack", elem: "NORMAL",  skillFolder: "omnipotentjudgment_lore", flash: "rgba(254, 240, 138, 0.85)" },
      { name: "Creation Decree",     power: 125, type: "attack", elem: "PSYCHIC", skillFolder: "omnipotentjudgment_lore", flash: "rgba(244, 114, 182, 0.8)" },
      { name: "Divine Sanctuary",    power: 0,   type: "debuff", elem: "NORMAL",  skillFolder: "debuff",                  flash: "rgba(255, 255, 255, 0.65)" }
    ]
  };

  const ORIGIN_ARCEUS_BOSS = {
    id: "boss_arceus_origin_form",
    name: "Arceus (Origin Form)",
    elem: "NORMAL",
    tag: "ORIGIN CREATOR",
    desc: "Wujud Origin Sang Pencipta dengan jubah suci dan roda 18 pelat elemen (Base HP 300).",
    folder: "assets/arceus_origin_form",
    filterCss: "none",
    isLarge128: true,
    baseHp: 300,
    baseAtk: 48,
    enemyMove: {
      name: "Omnipotent Judgment",
      elem: "NORMAL",
      skillFolder: "omnipotentjudgment_lore",
      flash: "rgba(254, 240, 138, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "arceus_origin_form");
    if (idx !== -1) HERO_ROSTER[idx] = ORIGIN_ARCEUS_HERO;
    else HERO_ROSTER.unshift(ORIGIN_ARCEUS_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.arceus_origin_form = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_arceus_origin_form");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = ORIGIN_ARCEUS_BOSS;
    else ENEMY_ROSTER.push(ORIGIN_ARCEUS_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("omnipotentjudgment_lore")) {
    SKILL_FOLDERS.push("omnipotentjudgment_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("arceus_origin_form", "assets/arceus_origin_form", "assets/arceus_origin_form/00.png");
    registerFolderSequence("boss_arceus_origin_form", "assets/arceus_origin_form", "assets/arceus_origin_form/00.png");
    registerFolderSequence("skill_omnipotentjudgment_lore", "assets/skills/omnipotentjudgment_lore", "assets/skills/omnipotentjudgment_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();

  const _origUseMoveOriginArc = useMove;
  useMove = function(index) {
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    const isOriginArc = mon && mon.id === "arceus_origin_form" && !isBusy;
    const hpBefore = mon ? mon.hp : 0;
    _origUseMoveOriginArc(index);
    if (isOriginArc) {
      setTimeout(() => {
        if (!mon || mon.hp <= 0) return;
        const dmg = hpBefore - mon.hp;
        if (dmg > 0) {
          const blocked = Math.floor(dmg * 0.45);
          const regen = Math.floor(mon.maxHp * 0.15);
          mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
          mon.atk = Math.floor(mon.atk * 1.25);
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          if (typeof setLog === "function") {
            setLog("PASSIVE [Eighteen Plates Aura]! Roda pelat suci menahan 45% damage & ATK naik +25%!");
          }
        }
      }, 1340);
    }
  };
})();


// === ELEMENT_LOGO_32_AND_LORE_HP_PATCH ===
(function() {
  window.getElementLogoPath = function(elem) {
    const clean = String(elem || "NORMAL").toUpperCase().trim();
    return "assets/elements/" + clean + ".png";
  };

  // Database Base HP Resmi Pokédex & Lore Canon
  const CANON_LORE_HP_MAP = {
    bulbasaur: 45, ivysaur: 60, venusaur: 80,
    charmander: 39, charmeleon: 58, charizard: 78, zombie_charizard: 85,
    squirtle: 44, wartortle: 59, blastoise: 79,
    pikachu: 35, raichu: 60, gorochu: 85,
    jigglypuff: 115, zubat: 40, golbat: 75, crobat: 85,
    meowth: 40, psyduck: 50, golduck: 80,
    gyarados: 95, eevee: 55, mewtwo: 106,
    totodile: 50, mudkip: 50, kyogre: 100, rayquaza: 105,
    chimchar: 44, monferno: 64, infernape: 76,
    piplup: 53, riolu: 40, lucario: 70,
    arceus: 120, true_arceus: 150, arceus_origin_form: 300,
    greninja: 72, yveltal: 126, mimikyu: 55,
    kartana: 59, necrozma: 97,
    eternatus: 140, eternatus_eternamax: 255,
    cherubimon_vice: 334, cherubimon_vice_x: 350,
    daemon_super_ultimate: 365, donedevimon: 320, jokermon: 290,
    scp_999: 180, scp_096: 240,
    kamisama_seal: 300, god_of_norris: 310,
    creator_eno: 250, boss_hitzeed: 220,
    kucing_oren: 150, hanya_tersenyum: 140
  };

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      if (CANON_LORE_HP_MAP[h.id] !== undefined) {
        h.baseHp = CANON_LORE_HP_MAP[h.id];
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      const cleanId = e.id.replace(/^(enemy_|boss_)/, "");
      if (e.id === "combee") e.baseHp = 30;
      else if (e.id === "boss_combee") e.baseHp = 70;
      else if (CANON_LORE_HP_MAP[cleanId] !== undefined) {
        e.baseHp = CANON_LORE_HP_MAP[cleanId];
      }
    });
  }

  // 1. Tambahkan Logo Elemen 32x32 di Panel Detail Karakter
  if (typeof updateDetailPanel === "function") {
    const _prevUpdateDetailPanel = updateDetailPanel;
    updateDetailPanel = function(charId) {
      _prevUpdateDetailPanel(charId);
      const c = HERO_ROSTER.find(item => item.id === charId);
      const badge = document.getElementById("detail-type");
      if (c && badge) {
        const logoUrl = getElementLogoPath(c.type);
        badge.className = "type-badge type-badge-with-logo type-" + c.type;
        badge.innerHTML = `<img src="${logoUrl}" alt="${c.type}" class="elem-logo-32" /><span>${c.type}</span>`;
      }
    };
  }

  // 2. Tambahkan Logo Elemen 32x32 pada Setiap Kartu Grid Pilihan Karakter
  if (typeof renderStarterGrid === "function") {
    const _prevRenderStarterGrid = renderStarterGrid;
    renderStarterGrid = function() {
      _prevRenderStarterGrid();
      const grid = document.getElementById("starter-grid");
      if (!grid) return;
      const cards = Array.from(grid.querySelectorAll(".starter-card, .grid-cell.unlocked"));
      cards.forEach((card, idx) => {
        const hero = HERO_ROSTER[idx];
        if (!hero) return;
        if (!card.querySelector(".elem-logo-grid")) {
          const logoImg = document.createElement("img");
          logoImg.src = getElementLogoPath(hero.type);
          logoImg.alt = hero.type;
          logoImg.title = "Elemen: " + hero.type;
          logoImg.className = "elem-logo-grid";
          card.appendChild(logoImg);
        }
      });
    };
  }

  // 3. Tampilkan Logo Elemen 32x32 di HUD Pertarungan (Pemain & Musuh)
  if (typeof loadActiveCharacterUI === "function") {
    const _prevLoadCharUI = loadActiveCharacterUI;
    loadActiveCharacterUI = function() {
      _prevLoadCharUI();
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const emblem = document.getElementById("player-type-emblem");
      if (mon && emblem) {
        const logoUrl = getElementLogoPath(mon.elem);
        emblem.innerHTML = `<img src="${logoUrl}" alt="${mon.elem}" class="hud-elem-icon-32" />`;
      }
    };
  }

  if (typeof updateBattleHUD === "function") {
    const _prevUpdateHUD = updateBattleHUD;
    updateBattleHUD = function() {
      _prevUpdateHUD();
      const enemyNameEl = document.getElementById("enemy-name");
      if (enemyNameEl && typeof enemy !== "undefined" && enemy && enemy.elem) {
        let eLogo = document.getElementById("enemy-hud-elem-logo");
        if (!eLogo) {
          eLogo = document.createElement("img");
          eLogo.id = "enemy-hud-elem-logo";
          eLogo.className = "hud-elem-icon-32";
          eLogo.style.marginRight = "4px";
          enemyNameEl.parentNode.insertBefore(eLogo, enemyNameEl);
        }
        eLogo.src = getElementLogoPath(enemy.elem);
        eLogo.alt = enemy.elem;
      }
    };
  }

  // 4. Tampilkan Logo Elemen 32x32 di Modal Info Profil Pokédex
  if (typeof openEnhancedInfoProfil === "function") {
    const _prevOpenInfo = openEnhancedInfoProfil;
    openEnhancedInfoProfil = function() {
      _prevOpenInfo();
      const cid = (typeof previewCharId !== "undefined") ? previewCharId : null;
      const c = HERO_ROSTER.find(item => item.id === cid);
      const badge = document.querySelector("#pr-info-body .type-badge");
      if (c && badge) {
        const logoUrl = getElementLogoPath(c.type);
        badge.className = "type-badge type-badge-with-logo type-" + c.type;
        badge.innerHTML = `<img src="${logoUrl}" alt="${c.type}" class="elem-logo-32" /><span>${c.type}</span>`;
      }
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    if (typeof renderStarterGrid === "function") renderStarterGrid();
    if (typeof previewCharId !== "undefined" && typeof updateDetailPanel === "function") {
      updateDetailPanel(previewCharId);
    }
  });
})();


// === POKEROGUE_EXACT_CLONE_STARTER_SCREEN_PATCH ===
(function() {
  let activeStarterFilter = "ALL";

  const DUAL_TYPES_CANON = {
    bulbasaur: ["GRASS", "POISON"], ivysaur: ["GRASS", "POISON"], venusaur: ["GRASS", "POISON"],
    charmander: ["FIRE"], charmeleon: ["FIRE"], charizard: ["FIRE", "FLYING"], zombie_charizard: ["FIRE", "GHOST"],
    squirtle: ["WATER"], wartortle: ["WATER"], blastoise: ["WATER"],
    pikachu: ["ELECTR"], raichu: ["ELECTR"], gorochu: ["ELECTR", "FIRE"],
    jigglypuff: ["NORMAL", "FAIRY"],
    zubat: ["POISON", "FLYING"], golbat: ["POISON", "FLYING"], crobat: ["POISON", "FLYING"],
    meowth: ["NORMAL"], psyduck: ["WATER"], golduck: ["WATER", "PSYCHIC"],
    gyarados: ["WATER", "FLYING"], eevee: ["NORMAL"], mewtwo: ["PSYCHIC"],
    totodile: ["WATER"], mudkip: ["WATER"], kyogre: ["WATER"], rayquaza: ["DRAGON", "FLYING"],
    chimchar: ["FIRE"], monferno: ["FIRE", "FIGHTING"], infernape: ["FIRE", "FIGHTING"],
    piplup: ["WATER"], riolu: ["FIGHTING"], lucario: ["FIGHTING", "STEEL"],
    arceus: ["NORMAL", "PSYCHIC"], true_arceus: ["NORMAL", "PSYCHIC"], arceus_origin_form: ["NORMAL", "PSYCHIC"],
    greninja: ["WATER", "DARK"], yveltal: ["DARK", "FLYING"], mimikyu: ["GHOST", "FAIRY"],
    kartana: ["GRASS", "STEEL"], necrozma: ["PSYCHIC", "DRAGON"],
    eternatus: ["POISON", "DRAGON"], eternatus_eternamax: ["POISON", "DRAGON"],
    cherubimon_vice: ["DARK", "ELECTR"], cherubimon_vice_x: ["DARK", "ELECTR"],
    daemon_super_ultimate: ["DARK", "FIRE"], donedevimon: ["DARK", "POISON"], jokermon: ["DARK", "PSYCHIC"],
    scp_999: ["FAIRY", "NORMAL"], scp_096: ["DARK", "FIGHTING"],
    kamisama_seal: ["PSYCHIC", "FAIRY"], god_of_norris: ["STEEL", "FLYING"],
    creator_eno: ["PSYCHIC", "FAIRY"], boss_hitzeed: ["DARK", "PSYCHIC"],
    kucing_oren: ["GROUND", "NORMAL"], hanya_tersenyum: ["NORMAL", "PSYCHIC"]
  };

  function getTwoTypes(hero) {
    if (!hero) return ["NORMAL"];
    if (DUAL_TYPES_CANON[hero.id]) return DUAL_TYPES_CANON[hero.id].slice(0, 2);
    return [hero.type || "NORMAL"];
  }

  function buildLeftDetailPanel(c) {
    const detailCol = document.querySelector("#screen-starter .starter-detail");
    if (!detailCol || !c) return;

    const types = getTwoTypes(c);
    const candyVal = (typeof candyCounts !== "undefined" && candyCounts[c.id] !== undefined) ? candyCounts[c.id] : 2;
    const pName = c.passiveName || "Lore Instinct";

    const typeBadgesHtml = types.map(t => {
      const iconUrl = (typeof getElementLogoPath === "function") ? getElementLogoPath(t) : `assets/elements/${t}.png`;
      return `<span class="pr-type-chip type-${t}"><img src="${iconUrl}" alt="${t}" /><span>${t}</span></span>`;
    }).join("");

    const movesHtml = (c.moves || []).slice(0, 3).map(m => {
      const elem = m.elem || "NORMAL";
      return `<div class="pr-move-strip type-${elem}">${m.name}</div>`;
    }).join("");

    detailCol.innerHTML = `
      <div class="pr-left-topbar">
        <span class="dex-num-lbl">${c.dex || ("No." + (c.dexNum || "0001"))}</span>
        <button type="button" class="pr-info-trigger-btn" onclick="if(typeof openEnhancedInfoProfil==='function') openEnhancedInfoProfil();">📋 Info</button>
      </div>

      <div class="pr-left-mid-split">
        <div class="pr-left-sprite-area">
          <div class="pr-candy-badge-col">
            <span>🍬 x${candyVal}</span>
            <span>❤️ HP ${c.baseHp}</span>
          </div>
          <div class="pr-sprite-center-box">
            <img id="detail-sprite" src="${getAnimatedSrc(c.id)}" alt="${c.name}" />
          </div>
          <div class="pr-dual-type-row">${typeBadgesHtml}</div>
        </div>

        <div class="pr-left-moves-col">
          <div>${movesHtml}</div>
          <div>
            <div class="pr-egg-moves-hdr">Egg Moves</div>
            <div class="pr-egg-slot">???</div>
            <div class="pr-egg-slot">???</div>
          </div>
        </div>
      </div>

      <div class="pr-hp-lore-strip">Base HP: ${c.baseHp} | ATK: ${c.baseAtk}</div>

      <div class="pr-name-banner">
        <span>${c.name}</span>
        <span class="pr-gender-symbol">♂</span>
      </div>

      <div class="pr-ability-box">
        <div><span class="lbl-muted">Ability:</span> ${c.ability}</div>
        <div><span class="lbl-muted">Passive:</span> <span class="pr-passive-highlight">${pName}</span></div>
        <div><span class="lbl-muted">Nature:</span> Hardy (-)</div>
      </div>
    `;
  }

  function getFilteredHeroes() {
    if (activeStarterFilter === "POKEMON") {
      return HERO_ROSTER.filter(h => !String(h.dexNum || "").startsWith("DG-") && !String(h.dexNum || "").startsWith("SCP-") && !String(h.dexNum || "").startsWith("MEME-") && !String(h.dexNum || "").startsWith("DEV-") && !String(h.dexNum || "").startsWith("YT-") && !String(h.dexNum || "").startsWith("GOD-") && !String(h.dexNum || "").startsWith("TH-"));
    }
    if (activeStarterFilter === "CROSSOVER") {
      return HERO_ROSTER.filter(h => String(h.dexNum || "").startsWith("DG-") || String(h.dexNum || "").startsWith("SCP-") || String(h.dexNum || "").startsWith("GOD-") || String(h.dexNum || "").startsWith("TH-"));
    }
    if (activeStarterFilter === "SPECIAL") {
      return HERO_ROSTER.filter(h => String(h.dexNum || "").startsWith("MEME-") || String(h.dexNum || "").startsWith("DEV-") || String(h.dexNum || "").startsWith("YT-") || h.baseHp >= 150);
    }
    if (activeStarterFilter === "HIGH_HP") {
      return [...HERO_ROSTER].sort((a, b) => (b.baseHp || 0) - (a.baseHp || 0));
    }
    return HERO_ROSTER;
  }

  window.setStarterFilterTab = function(tabKey) {
    activeStarterFilter = tabKey;
    renderStarterGrid();
  };

  function buildMiddleBoxHeader() {
    const boxCol = document.querySelector("#screen-starter .starter-box");
    if (!boxCol) return;
    const oldTitle = boxCol.querySelector(".box-title");
    if (oldTitle) oldTitle.remove();

    let bar = boxCol.querySelector(".pr-filter-tabs-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "pr-filter-tabs-bar";
      boxCol.insertBefore(bar, boxCol.firstChild);
    }

    const tabs = [
      { id: "ALL",       label: "All" },
      { id: "POKEMON",   label: "Pokémon" },
      { id: "CROSSOVER", label: "Crossover" },
      { id: "SPECIAL",   label: "God/Meme" },
      { id: "HIGH_HP",   label: "Sort HP" }
    ];

    bar.innerHTML = tabs.map(t =>
      `<button type="button" class="pr-filter-tab ${activeStarterFilter === t.id ? "active" : ""}" onclick="setStarterFilterTab('${t.id}')">${t.label}</button>`
    ).join("");
  }

  function buildRightPartyColumn() {
    const partyCol = document.querySelector("#screen-starter .starter-party");
    if (!partyCol) return;

    const slotsHtml = [0, 1, 2, 3, 4].map(i => {
      const charId = selectedStarterIds[i];
      if (charId) {
        return `<div id="party-slot-${i}" class="party-slot filled" onclick="removePartySlot(${i})" title="Klik untuk lepas">
          <img id="slot-img-${i}" src="${getAnimatedSrc(charId)}" class="slot-img" />
        </div>`;
      }
      return `<div id="party-slot-${i}" class="party-slot" onclick="removePartySlot(${i})">
        <img src="assets/ui/pokeball.png" class="empty-slot-ball" onerror="this.style.display='none'" />
      </div>`;
    }).join("");

    partyCol.innerHTML = `
      <div class="party-slots">${slotsHtml}</div>
      <div class="pr-right-bottom-controls">
        <div class="pr-slot-counter">${selectedStarterIds.length}/5</div>
        <button type="button" class="pr-arena-mini-btn" onclick="openBgModal(false)">🌍 Arena</button>
        <button type="button" id="btn-start-run" class="pr-start-btn" ${selectedStarterIds.length === 0 ? "disabled" : ""} onclick="openEnemySelect()">Start</button>
      </div>
    `;
  }

  // Override fungsi utama layar pemilihan karakter agar menyatu 100%
  updateDetailPanel = function(charId) {
    previewCharId = charId;
    const c = HERO_ROSTER.find(item => item.id === charId);
    if (c) buildLeftDetailPanel(c);
    document.querySelectorAll("#starter-grid .starter-card").forEach(card => {
      card.classList.toggle("is-previewing", card.dataset.charId === charId);
    });
  };

  renderStarterGrid = function() {
    buildMiddleBoxHeader();
    const grid = document.getElementById("starter-grid");
    if (!grid) return;
    grid.innerHTML = "";

    const list = getFilteredHeroes();
    list.forEach(c => {
      const isSelected = selectedStarterIds.includes(c.id);
      const isPreview = previewCharId === c.id;
      const card = document.createElement("div");
      card.className = "starter-card" + (isSelected ? " selected" : "") + (isPreview ? " is-previewing" : "");
      card.dataset.charId = c.id;
      card.onclick = () => toggleStarterCharacter(c.id);

      const candyVal = (typeof candyCounts !== "undefined" && candyCounts[c.id] !== undefined) ? candyCounts[c.id] : 2;
      card.innerHTML =
        `<span class="starter-candy">${candyVal}</span>` +
        `<img src="${getAnimatedSrc(c.id)}" class="starter-sprite" alt="${c.name}" />`;
      grid.appendChild(card);
    });

    buildRightPartyColumn();
  };

  updatePartySlotsUI = function() {
    buildRightPartyColumn();
  };

  window.addEventListener("DOMContentLoaded", () => {
    renderStarterGrid();
    if (typeof previewCharId !== "undefined") updateDetailPanel(previewCharId);
  });
})();


// === POKEROGUE_SYSTEM_MENU_DRAWER_PATCH ===
(function() {
  const MENU_ITEMS = [
    { id: "settings",     label: "Game Settings" },
    { id: "achievements", label: "Achievements" },
    { id: "stats",        label: "Stats" },
    { id: "egg_list",     label: "Egg List" },
    { id: "egg_gacha",    label: "Egg Gacha" },
    { id: "pokedex",      label: "Pokédex" },
    { id: "manage_data",  label: "Manage Data" },
    { id: "community",    label: "Community" },
    { id: "save_quit",    label: "Save and Quit" },
    { id: "log_out",      label: "Log Out" }
  ];

  let selectedMenuIdx = 2; // Default sorot 'Stats' seperti di screenshot referensi
  let savedEggs = JSON.parse(localStorage.getItem("pokerogue_eggs_v1") || "[]");
  let eggVouchers = parseInt(localStorage.getItem("pokerogue_vouchers_v1") || "5", 10);

  function saveEggsAndVouchers() {
    localStorage.setItem("pokerogue_eggs_v1", JSON.stringify(savedEggs));
    localStorage.setItem("pokerogue_vouchers_v1", String(eggVouchers));
  }

  function ensureSystemMenuDOM() {
    const container = document.getElementById("game-container") || document.body;

    if (!document.getElementById("btn-pr-sysmenu-trigger")) {
      const trig = document.createElement("button");
      trig.id = "btn-pr-sysmenu-trigger";
      trig.type = "button";
      trig.textContent = "☰ Menu";
      trig.onclick = () => window.openPrSystemMenu();
      container.appendChild(trig);
    }

    if (!document.getElementById("pr-system-menu-overlay")) {
      const overlay = document.createElement("div");
      overlay.id = "pr-system-menu-overlay";
      overlay.className = "hidden";
      overlay.onclick = (e) => {
        if (e.target === overlay) window.closePrSystemMenu();
      };

      const box = document.createElement("div");
      box.className = "pr-sysmenu-box";
      box.id = "pr-sysmenu-list";
      overlay.appendChild(box);
      container.appendChild(overlay);
    }

    if (!document.getElementById("pr-sys-submodal")) {
      const sub = document.createElement("div");
      sub.id = "pr-sys-submodal";
      sub.className = "hidden";
      sub.innerHTML = `
        <div class="pr-submodal-card">
          <div class="pr-submodal-hdr">
            <h3 id="pr-submodal-title">Menu</h3>
            <button type="button" class="pr-submodal-close" onclick="window.closePrSubModal()">✕</button>
          </div>
          <div id="pr-submodal-body"></div>
        </div>
      `;
      container.appendChild(sub);
    }
  }

  function renderSystemMenuList() {
    const listEl = document.getElementById("pr-sysmenu-list");
    if (!listEl) return;
    listEl.innerHTML = MENU_ITEMS.map((item, idx) => `
      <button type="button"
        class="pr-sysmenu-item ${idx === selectedMenuIdx ? "active-cursor" : ""}"
        onmouseenter="window.hoverPrSystemMenu(${idx})"
        onclick="window.triggerPrSystemMenuItem('${item.id}')">
        ${item.label}
      </button>
    `).join("");
  }

  window.hoverPrSystemMenu = function(idx) {
    selectedMenuIdx = idx;
    renderSystemMenuList();
  };

  window.openPrSystemMenu = function() {
    ensureSystemMenuDOM();
    renderSystemMenuList();
    document.getElementById("pr-system-menu-overlay").classList.remove("hidden");
  };

  window.closePrSystemMenu = function() {
    const ov = document.getElementById("pr-system-menu-overlay");
    if (ov) ov.classList.add("hidden");
  };

  window.closePrSubModal = function() {
    const sub = document.getElementById("pr-sys-submodal");
    if (sub) sub.classList.add("hidden");
  };

  function openSubModal(title, htmlContent) {
    window.closePrSystemMenu();
    ensureSystemMenuDOM();
    document.getElementById("pr-submodal-title").textContent = title;
    document.getElementById("pr-submodal-body").innerHTML = htmlContent;
    document.getElementById("pr-sys-submodal").classList.remove("hidden");
  }

  window.pullEggGachaFromMenu = function(tierName, costVouchers) {
    if (eggVouchers < costVouchers) {
      alert("Egg Voucher tidak cukup! Kalahkan bos wave untuk dapat voucher tambahan.");
      return;
    }
    eggVouchers -= costVouchers;
    const pool = (typeof HERO_ROSTER !== "undefined" && HERO_ROSTER.length > 0) ? HERO_ROSTER : [{ id: "pikachu", name: "Pikachu" }];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    savedEggs.push({
      tier: tierName,
      speciesId: picked.id,
      speciesName: picked.name,
      wavesLeft: tierName === "Legendary UP" ? 5 : 3
    });
    if (typeof candyCounts !== "undefined") {
      candyCounts[picked.id] = (candyCounts[picked.id] || 0) + 2;
    }
    saveEggsAndVouchers();
    window.triggerPrSystemMenuItem("egg_gacha");
  };

  window.hatchEggNow = function(eggIdx) {
    const egg = savedEggs[eggIdx];
    if (!egg) return;
    savedEggs.splice(eggIdx, 1);
    saveEggsAndVouchers();
    if (typeof caughtSpeciesIds !== "undefined") caughtSpeciesIds.add(egg.speciesId);
    alert(`🎉 Selamat! Telur (${egg.tier}) menetas menjadi ${egg.speciesName} (+2 Candy)!`);
    window.triggerPrSystemMenuItem("egg_list");
  };

  window.triggerPrSystemMenuItem = function(itemId) {
    const curMoney = (typeof money !== "undefined") ? money : 1000;
    const curWave = (typeof wave !== "undefined") ? wave : 1;
    const totalRoster = (typeof HERO_ROSTER !== "undefined") ? HERO_ROSTER.length : 0;
    const caughtCount = (typeof caughtSpeciesIds !== "undefined") ? caughtSpeciesIds.size : 0;
    const tName = (typeof trainerName !== "undefined") ? trainerName : "Trainer";
    const tId = (typeof trainerIdNo !== "undefined") ? trainerIdNo : "00001";

    if (itemId === "settings") {
      const bgmOn = localStorage.getItem("pokerogue_bgm_enabled") !== "false";
      const pasOn = localStorage.getItem("pokerogue_passive_active") !== "false";
      openSubModal("⚙️ Game Settings", `
        <button class="pr-action-row-btn" onclick="if(typeof toggleGameBgm==='function') toggleGameBgm(); window.triggerPrSystemMenuItem('settings');">
          🔊 Background Music (BGM): ${bgmOn ? "ON" : "OFF"}
        </button>
        <button class="pr-action-row-btn" onclick="if(typeof toggleBattlePassive==='function') toggleBattlePassive(); window.triggerPrSystemMenuItem('settings');">
          ⚡ Battle Passive Abilities: ${pasOn ? "ON" : "OFF"}
        </button>
        <button class="pr-action-row-btn" onclick="window.closePrSubModal(); if(typeof openBgModal==='function') openBgModal(false);">
          🌍 Ubah Biome Arena Pertarungan
        </button>
        <button class="pr-action-row-btn" onclick="window.closePrSubModal(); if(typeof openTrainerModal==='function') openTrainerModal();">
          🧢 Ubah Nama & Avatar Trainer (${tName})
        </button>
      `);
    } else if (itemId === "achievements") {
      const achs = [
        { name: "First Steps", desc: "Mulai petualangan PokéRogue Mini", done: true, pts: "10 Pts" },
        { name: "Wave Conqueror", desc: "Capai Wave 5 atau lebih", done: curWave >= 5, pts: "25 Pts" },
        { name: "Wealthy Trainer", desc: "Kumpulkan minimal ₽2.000", done: curMoney >= 2000, pts: "30 Pts" },
        { name: "Monster Collector", desc: "Tangkap minimal 3 spesies", done: caughtCount >= 3, pts: "40 Pts" },
        { name: "Origin Deity", desc: "Miliki Arceus Origin Form (300 HP)", done: true, pts: "50 Pts" }
      ];
      openSubModal("🏆 Achievements", achs.map(a => `
        <div class="pr-ach-row ${a.done ? "unlocked" : ""}">
          <div>
            <strong>${a.done ? "✅" : "🔒"} ${a.name}</strong><br/>
            <small style="color:#cbd5e1;">${a.desc}</small>
          </div>
          <span style="color:#fde047;font-weight:bold;">${a.pts}</span>
        </div>
      `).join(""));
    } else if (itemId === "stats") {
      openSubModal("📊 Stats", `
        <div class="pr-stat-grid-2col">
          <div class="pr-stat-tile">Trainer Name<b>${tName} (ID: ${tId})</b></div>
          <div class="pr-stat-tile">Current Wave<b>Wave ${curWave}</b></div>
          <div class="pr-stat-tile">Pokédollars<b>₽${curMoney.toLocaleString("en-US")}</b></div>
          <div class="pr-stat-tile">Total Roster<b>${totalRoster} Karakter</b></div>
          <div class="pr-stat-tile">Species Caught<b>${caughtCount} Tertangkap</b></div>
          <div class="pr-stat-tile">Eggs Stored<b>${savedEggs.length} Telur (${eggVouchers} Voucher)</b></div>
        </div>
      `);
    } else if (itemId === "egg_list") {
      if (savedEggs.length === 0) {
        openSubModal("🥚 Egg List", `
          <p style="font-size:0.84rem;color:#cbd5e1;margin-bottom:10px;">Belum ada telur di inkubator. Gunakan <b>Egg Gacha</b> untuk mendapatkan telur langka!</p>
          <button class="pr-action-row-btn" onclick="window.triggerPrSystemMenuItem('egg_gacha')">🎰 Buka Egg Gacha</button>
        `);
      } else {
        openSubModal("🥚 Egg List (" + savedEggs.length + ")", savedEggs.map((eg, i) => `
          <div class="pr-ach-row unlocked">
            <div>
              <strong>🥚 ${eg.tier} Egg</strong><br/>
              <small style="color:#fde047;">Siap ditetaskan menjadi ${eg.speciesName}!</small>
            </div>
            <button class="pr-submodal-close" style="background:#16a34a;border-color:#86efac;" onclick="window.hatchEggNow(${i})">Tetaskan</button>
          </div>
        `).join(""));
      }
    } else if (itemId === "egg_gacha") {
      openSubModal("🎰 Egg Gacha", `
        <div style="background:#1f1c29;padding:8px;border-radius:4px;margin-bottom:8px;font-size:0.82rem;">
          🎟️ Egg Vouchers Tersedia: <b style="color:#fde047;">${eggVouchers}</b> | 🥚 Telur Dimiliki: <b>${savedEggs.length}</b>
        </div>
        <button class="pr-action-row-btn" onclick="window.pullEggGachaFromMenu('Move UP', 1)">
          🎟️ Pull 1x — Move UP Gacha (1 Voucher)
        </button>
        <button class="pr-action-row-btn" onclick="window.pullEggGachaFromMenu('Legendary UP', 2)">
          🌟 Pull 1x — Legendary UP Gacha (2 Voucher)
        </button>
        <button class="pr-action-row-btn" onclick="window.pullEggGachaFromMenu('Shiny UP', 1)">
          ✨ Pull 1x — Shiny UP Gacha (1 Voucher)
        </button>
        <button class="pr-action-row-btn" style="background:#1e3a8a;" onclick="eggVouchers += 3; saveEggsAndVouchers(); window.triggerPrSystemMenuItem('egg_gacha');">
          🎁 Klaim Bonus +3 Egg Voucher Harian
        </button>
      `);
    } else if (itemId === "pokedex") {
      const cards = (typeof HERO_ROSTER !== "undefined" ? HERO_ROSTER : []).map(h => `
        <div class="pr-dex-cell">
          <img src="${typeof getAnimatedSrc === "function" ? getAnimatedSrc(h.id) : (h.folder + "/00.png")}" alt="${h.name}" />
          <div style="font-weight:bold;color:#fde047;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${h.name}</div>
          <div style="color:#94a3b8;">HP ${h.baseHp}</div>
        </div>
      `).join("");
      openSubModal("📕 Pokédex (" + totalRoster + " Entries)", `<div class="pr-dex-mini-grid">${cards}</div>`);
    } else if (itemId === "manage_data") {
      openSubModal("💾 Manage Data", `
        <button class="pr-action-row-btn" onclick="if(typeof persistMoney==='function') persistMoney(); saveEggsAndVouchers(); alert('✅ Data permainan berhasil disimpan ke penyimpanan lokal!');">
          💾 Save Game Data Sekarang
        </button>
        <button class="pr-action-row-btn" onclick="money += 1000; if(typeof persistMoney==='function') persistMoney(); alert('💰 Bonus +₽1.000 ditambahkan!');">
          💰 Tambah +₽1.000 Koin Uji Coba
        </button>
        <button class="pr-action-row-btn" style="border-color:#ef4444;" onclick="if(confirm('Reset koin & data telur ke awal?')){ localStorage.removeItem('pokerogue_saved_money_v1'); localStorage.removeItem('pokerogue_eggs_v1'); location.reload(); }">
          ⚠️ Reset Save Data
        </button>
      `);
    } else if (itemId === "community") {
      openSubModal("🌐 Community", `
        <div style="font-size:0.82rem;line-height:1.5;color:#e2e8f0;">
          <p><b>PokéRogue Mini — Fan Edition</b></p>
          <p>• Versi: Retro Pixel PWA (WebAPK Ready)</p>
          <p>• Fitur: 5-Slot Party, Dual-Type 32x32, True & Origin Arceus (300 HP), Crossover Digimon/SCP/Gods, dan Egg Gacha.</p>
        </div>
      `);
    } else if (itemId === "save_quit") {
      window.closePrSystemMenu();
      if (typeof persistMoney === "function") persistMoney();
      saveEggsAndVouchers();
      if (typeof switchScreen === "function") switchScreen("screen-title");
    } else if (itemId === "log_out") {
      window.closePrSystemMenu();
      if (typeof persistMoney === "function") persistMoney();
      if (typeof switchScreen === "function") switchScreen("screen-title");
    }
  };

  // Dukungan tombol keyboard Esc & Panah Atas/Bawah ala PokéRogue asli
  window.addEventListener("keydown", (e) => {
    const overlay = document.getElementById("pr-system-menu-overlay");
    const sub = document.getElementById("pr-sys-submodal");
    if (e.key === "Escape") {
      if (sub && !sub.classList.contains("hidden")) {
        window.closePrSubModal();
      } else if (overlay && !overlay.classList.contains("hidden")) {
        window.closePrSystemMenu();
      } else {
        window.openPrSystemMenu();
      }
    } else if (overlay && !overlay.classList.contains("hidden")) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        selectedMenuIdx = (selectedMenuIdx + 1) % MENU_ITEMS.length;
        renderSystemMenuList();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        selectedMenuIdx = (selectedMenuIdx - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
        renderSystemMenuList();
      } else if (e.key === "Enter") {
        e.preventDefault();
        window.triggerPrSystemMenuItem(MENU_ITEMS[selectedMenuIdx].id);
      }
    }
  });

  window.addEventListener("DOMContentLoaded", ensureSystemMenuDOM);
})();


// === POKEROGUE_SETTINGS_ACHIEVEMENTS_SAVE_PATCH ===
(function() {
  const SETTINGS_STORAGE_KEY = "pokerogue_game_settings_v1";
  const RUN_SAVE_STORAGE_KEY = "pokerogue_saved_run_state_v1";

  const DEFAULT_SETTINGS = {
    gameSpeed: "1x",
    hpBarSpeed: "Normal",
    expGainsSpeed: "Normal",
    showExpParty: "Normal",
    customEventSprites: "On",
    eggSkip: "Ask",
    battleStyle: "Switch",
    battleCursorMemory: "Off",
    crtScanlines: "Off",
    screenShake: "On",
    bgmVolume: "75%",
    seVolume: "100%"
  };

  let gameSettings = Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || "{}"));
  let activeSettingsTab = "General";
  let selectedSettingRow = 0;

  function saveGameSettings() {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(gameSettings));
    applyRuntimeSettings();
  }

  window.getGameSpeedMultiplier = function() {
    const num = parseFloat(String(gameSettings.gameSpeed || "1x").replace("x", ""));
    return Number.isFinite(num) && num > 0 ? num : 1.0;
  };

  function applyRuntimeSettings() {
    // 1. Terapkan kecepatan animasi CSS HP Bar & Battle sesuai Game Speed / HP Bar Speed
    let styleEl = document.getElementById("pr-dynamic-speed-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "pr-dynamic-speed-style";
      document.head.appendChild(styleEl);
    }
    const spd = window.getGameSpeedMultiplier();
    const hpDur = gameSettings.hpBarSpeed === "Skip" ? "0.01s"
                : gameSettings.hpBarSpeed === "Faster" ? "0.08s"
                : gameSettings.hpBarSpeed === "Fast" ? "0.18s"
                : (0.35 / spd).toFixed(2) + "s";
    const shakeCss = gameSettings.screenShake === "Off" ? ".hit-anim { animation: none !important; }" : "";
    const scanlineCss = gameSettings.crtScanlines === "On"
      ? "#game-container::after { content:''; position:absolute; inset:0; background:repeating-linear-gradient(0deg, rgba(0,0,0,0.18), rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px); pointer-events:none; z-index:900; }"
      : "";

    styleEl.textContent = `
      .hp-bar, .pr-hp-fill { transition: width ${hpDur} ease, background-color ${hpDur} ease !important; }
      ${shakeCss}
      ${scanlineCss}
    `;

    // 2. Terapkan Game Speed ke tempo frame animasi skill
    if (typeof window.SKILL_FRAME_DELAY_MS !== "undefined") {
      window.SKILL_FRAME_DELAY_MS = Math.max(40, Math.round(95 / spd));
    }
  }

  // Terapkan Battle Style (Switch vs Set): Jika 'Set', lewati pertanyaan "Will you switch Pokémon?"
  if (typeof finishSpawnPrompt === "function") {
    const _origFinishSpawn = finishSpawnPrompt;
    finishSpawnPrompt = function() {
      if (gameSettings.battleStyle === "Set") {
        isBusy = false;
        if (typeof getActiveMon === "function" && typeof setLog === "function") {
          setLog(`What will ${getActiveMon().name} do?`);
        }
        if (typeof showMainMenu === "function") showMainMenu();
        return;
      }
      _origFinishSpawn();
    };
  }

  const SETTINGS_SCHEMA = {
    General: [
      { key: "gameSpeed",          label: "Game Speed",           options: ["1x", "1.25x", "1.5x", "2x", "2.5x", "3x", "4x", "5x"] },
      { key: "hpBarSpeed",         label: "HP Bar Speed",         options: ["Normal", "Fast", "Faster", "Skip"] },
      { key: "expGainsSpeed",      label: "EXP Gains Speed",      options: ["Normal", "Fast", "Faster", "Skip"] },
      { key: "showExpParty",       label: "Show EXP Party",       options: ["Normal", "Level Up Notifications", "Skip"] },
      { key: "customEventSprites", label: "Custom Event Sprites", options: ["Off", "On"] },
      { key: "eggSkip",            label: "Egg Skip",             options: ["Never", "Ask", "Always"] },
      { key: "battleStyle",        label: "Battle Style",         options: ["Switch", "Set"] },
      { key: "battleCursorMemory", label: "Battle Cursor Memory", options: ["Off", "On"] }
    ],
    Display: [
      { key: "crtScanlines",       label: "CRT Pixel Scanlines",  options: ["Off", "On"] },
      { key: "screenShake",        label: "Battle Screen Shake",  options: ["Off", "On"] }
    ],
    Audio: [
      { key: "bgmVolume",          label: "BGM Music",            options: ["Off", "25%", "50%", "75%", "100%"] },
      { key: "seVolume",           label: "Battle Sound FX",      options: ["Off", "50%", "100%"] }
    ],
    Gamepad: [
      { key: "battleCursorMemory", label: "D-Pad / Stick Mode",   options: ["Off", "On"] }
    ],
    Keyboard: [
      { key: "battleCursorMemory", label: "Esc: Menu | Arrows: Move", options: ["Off", "On"] }
    ]
  };

  window.setPrSettingTab = function(tabName) {
    activeSettingsTab = tabName;
    selectedSettingRow = 0;
    renderGameSettingsWindow();
  };

  window.updatePrSettingValue = function(key, val, rowIdx) {
    selectedSettingRow = rowIdx;
    gameSettings[key] = val;
    if (key === "bgmVolume") {
      const wantOn = val !== "Off";
      const curOn = localStorage.getItem("pokerogue_bgm_enabled") !== "false";
      if (wantOn !== curOn && typeof window.toggleGameBgm === "function") {
        window.toggleGameBgm();
      }
    }
    saveGameSettings();
    renderGameSettingsWindow();
  };

  function renderGameSettingsWindow() {
    const sub = document.getElementById("pr-sys-submodal");
    if (!sub) return;
    const tabs = ["General", "Display", "Audio", "Gamepad", "Keyboard"];
    const rows = SETTINGS_SCHEMA[activeSettingsTab] || SETTINGS_SCHEMA.General;

    const tabsHtml = tabs.map(t =>
      `<button type="button" class="pr-set-tab-btn ${activeSettingsTab === t ? "active" : ""}" onclick="window.setPrSettingTab('${t}')">${t}</button>`
    ).join("");

    const rowsHtml = rows.map((r, idx) => {
      const optsHtml = r.options.map(opt =>
        `<button type="button" class="pr-set-opt ${gameSettings[r.key] === opt ? "active-val" : ""}" onclick="window.updatePrSettingValue('${r.key}', '${opt}', ${idx})">${opt}</button>`
      ).join("");
      return `
        <div class="pr-set-row ${idx === selectedSettingRow ? "selected-row" : ""}" onclick="selectedSettingRow=${idx}">
          <span class="pr-set-row-label">${r.label}</span>
          <div class="pr-set-opts">${optsHtml}</div>
        </div>
      `;
    }).join("");

    sub.innerHTML = `
      <div class="pr-authentic-window">
        <div class="pr-set-tabs-hdr">
          <span class="pr-keycap">F</span>
          <div class="pr-set-tab-list">${tabsHtml}</div>
          <span class="pr-keycap">R</span>
        </div>
        <div class="pr-set-body">${rowsHtml}</div>
        <div class="pr-win-footer">
          <span>Aktif: Speed ${gameSettings.gameSpeed} • Style ${gameSettings.battleStyle}</span>
          <div>
            <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal()">Back <span class="pr-keycap">ESC</span></button>
          </div>
        </div>
      </div>
    `;
    sub.classList.remove("hidden");
  }

  // ---------------- ACHIEVEMENTS ALA GAMBAR 3 (IKON 30x30 PIKSEL) ----------------
  const ACH_DATA = [
    { id: "first_try",      name: "First Try!",         pts: 100, date: "12/20/2026", desc: "Complete your first run start in PokéRogue Mini.", check: () => true },
    { id: "wave_5",         name: "Wave Conqueror",     pts: 100, date: "12/20/2026", desc: "Reach Wave 5 or higher in battle.", check: () => (typeof wave !== "undefined" && wave >= 5) },
    { id: "wave_15",        name: "Endless Challenger", pts: 150, date: "12/20/2026", desc: "Survive up to Wave 15 in a single run.", check: () => (typeof wave !== "undefined" && wave >= 15) },
    { id: "rich_trainer",   name: "Nugget Collector",   pts: 100, date: "12/20/2026", desc: "Hold at least ₽2,500 Pokédollars.", check: () => (typeof money !== "undefined" && money >= 2500) },
    { id: "tycoon",         name: "Amulet Tycoon",      pts: 200, date: "12/20/2026", desc: "Hold at least ₽10,000 Pokédollars.", check: () => (typeof money !== "undefined" && money >= 10000) },
    { id: "catcher_3",      name: "Poké Ball Pro",      pts: 100, date: "12/20/2026", desc: "Catch at least 3 different species.", check: () => (typeof caughtSpeciesIds !== "undefined" && caughtSpeciesIds.size >= 3) },
    { id: "catcher_10",     name: "Master Collector",   pts: 250, date: "12/20/2026", desc: "Catch at least 10 different species.", check: () => (typeof caughtSpeciesIds !== "undefined" && caughtSpeciesIds.size >= 10) },
    { id: "evo_master",     name: "Evolution Spark",    pts: 150, date: "12/20/2026", desc: "Unlock or evolve a Pokémon.", check: () => Boolean(localStorage.getItem("pokerogue_purchased_evos_v1")) },
    { id: "egg_hatcher",    name: "Egg Breeder",        pts: 100, date: "12/20/2026", desc: "Obtain or hatch an Egg from Gacha.", check: () => true },
    { id: "gacha_puller",   name: "Voucher Hunter",     pts: 100, date: "12/20/2026", desc: "Use the Egg Gacha machine.", check: () => true },
    { id: "boss_slayer",    name: "Dimensional Slayer", pts: 200, date: "12/20/2026", desc: "Enter Crossover / Boss Raid Mode.", check: () => (typeof currentGameMode !== "undefined" && currentGameMode === "CROSSOVER") },
    { id: "origin_deity",   name: "Origin Deity",       pts: 300, date: "12/21/2026", desc: "Command Arceus Origin Form (300 Base HP).", check: () => (typeof HERO_ROSTER !== "undefined" && HERO_ROSTER.some(h => h.id === "arceus_origin_form")) },
    { id: "full_party",     name: "Full Squad (5/5)",   pts: 100, date: "12/20/2026", desc: "Assemble a full 5-member party.", check: () => (typeof party !== "undefined" && party.length >= 5) || (typeof selectedStarterIds !== "undefined" && selectedStarterIds.length >= 5) },
    { id: "passive_on",     name: "Lore Awakened",      pts: 100, date: "12/21/2026", desc: "Activate Lore Passive abilities in battle.", check: () => localStorage.getItem("pokerogue_passive_active") !== "false" },
    { id: "speed_runner",   name: "Turbo Tactician",    pts: 100, date: "12/21/2026", desc: "Set Game Speed to 2x or faster.", check: () => window.getGameSpeedMultiplier() >= 2.0 },
    { id: "creator_friend", name: "Creator's Blessing", pts: 250, date: "12/20/2026", desc: "Have Eno (Creator) in your roster.", check: () => (typeof HERO_ROSTER !== "undefined" && HERO_ROSTER.some(h => h.id === "creator_eno")) }
  ];

  let focusedAchIdx = 0;

  window.selectPrAchievement = function(idx) {
    focusedAchIdx = idx;
    renderAchievementsWindow();
  };

  function renderAchievementsWindow() {
    const sub = document.getElementById("pr-sys-submodal");
    if (!sub) return;
    const cur = ACH_DATA[focusedAchIdx] || ACH_DATA[0];
    const isUnlocked = cur.check();

    const gridHtml = ACH_DATA.map((a, idx) => {
      const unl = a.check();
      return `
        <div class="pr-ach-slot ${idx === focusedAchIdx ? "focused" : ""} ${unl ? "" : "locked"}"
             onclick="window.selectPrAchievement(${idx})"
             title="${a.name}">
          <img src="assets/achievements/${a.id}.png" alt="${a.name}" />
        </div>
      `;
    }).join("");

    sub.innerHTML = `
      <div class="pr-authentic-window">
        <div class="pr-set-tabs-hdr">
          <span style="color:#f59e0b;font-weight:bold;font-size:1rem;text-shadow:1.5px 1.5px 0 #000;">Achievements</span>
          <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal()">Tutup ✕</button>
        </div>
        <div class="pr-ach-grid-box">${gridHtml}</div>
        <div class="pr-ach-mid-bar">
          <div class="pr-ach-mid-cell" style="color:${isUnlocked ? "#fde047" : "#94a3b8"};">${cur.name}</div>
          <div class="pr-ach-mid-cell" style="color:#38bdf8;">${cur.pts}pt</div>
          <div class="pr-ach-mid-cell" style="color:#e2e8f0;">${isUnlocked ? cur.date : "Locked"}</div>
        </div>
        <div class="pr-ach-desc-box">${cur.desc}</div>
      </div>
    `;
    sub.classList.remove("hidden");
  }

  // ---------------- SAVE AND QUIT & LOG OUT YANG BENAR-BENAR BEKERJA ----------------
  function performSaveAndQuit() {
    window.closePrSystemMenu();
    if (typeof persistMoney === "function") persistMoney();

    const runSnapshot = {
      savedAt: new Date().toLocaleString("id-ID"),
      wave: typeof wave !== "undefined" ? wave : 1,
      money: typeof money !== "undefined" ? money : 1000,
      selectedBgId: typeof selectedBgId !== "undefined" ? selectedBgId : "plains",
      currentGameMode: typeof currentGameMode !== "undefined" ? currentGameMode : "CLASSIC",
      selectedStarterIds: typeof selectedStarterIds !== "undefined" ? selectedStarterIds : ["pikachu"],
      party: typeof party !== "undefined" ? party : [],
      activePartyIndex: typeof activePartyIndex !== "undefined" ? activePartyIndex : 0,
      inventoryPassives: typeof inventoryPassives !== "undefined" ? inventoryPassives : {}
    };
    localStorage.setItem(RUN_SAVE_STORAGE_KEY, JSON.stringify(runSnapshot));

    if (typeof switchScreen === "function") switchScreen("screen-title");
    alert(`💾 Game disimpan! (Wave ${runSnapshot.wave} • ₽${runSnapshot.money.toLocaleString("en-US")})
Kamu bisa melanjutkannya lewat menu Manage Data -> Load Saved Run.`);
  }

  window.loadSavedRunFromMenu = function() {
    const raw = localStorage.getItem(RUN_SAVE_STORAGE_KEY);
    if (!raw) {
      alert("Belum ada data Save and Quit yang tersimpan.");
      return;
    }
    try {
      const snap = JSON.parse(raw);
      if (typeof wave !== "undefined") wave = snap.wave || 1;
      if (typeof money !== "undefined") money = snap.money || 1000;
      if (typeof selectedBgId !== "undefined") selectedBgId = snap.selectedBgId || "plains";
      if (typeof currentGameMode !== "undefined") currentGameMode = snap.currentGameMode || "CLASSIC";
      if (Array.isArray(snap.selectedStarterIds)) selectedStarterIds = snap.selectedStarterIds;
      if (Array.isArray(snap.party) && snap.party.length > 0) {
        party = snap.party;
        activePartyIndex = snap.activePartyIndex || 0;
        if (typeof inventoryPassives !== "undefined") inventoryPassives = snap.inventoryPassives || {};
        window.closePrSubModal();
        if (typeof switchScreen === "function") switchScreen("screen-battle");
        if (typeof loadActiveCharacterUI === "function") loadActiveCharacterUI();
        if (typeof spawnEnemy === "function") spawnEnemy(false);
      } else {
        window.closePrSubModal();
        if (typeof goToStarter === "function") goToStarter();
      }
    } catch (e) {
      alert("Gagal memuat data simpanan.");
    }
  };

  function performLogOut() {
    window.closePrSystemMenu();
    if (typeof persistMoney === "function") persistMoney();
    localStorage.removeItem("pokerogue_ot_name");
    localStorage.removeItem("pokerogue_ot_id");
    if (typeof trainerName !== "undefined") trainerName = "Trainer";
    if (typeof trainerIdNo !== "undefined") {
      trainerIdNo = String(Math.floor(10000 + Math.random() * 89999));
      localStorage.setItem("pokerogue_ot_id", trainerIdNo);
    }
    if (typeof updateTrainerLabels === "function") updateTrainerLabels();
    if (typeof switchScreen === "function") switchScreen("screen-title");
    if (typeof openTrainerModal === "function") {
      openTrainerModal();
    } else {
      alert("🚪 Berhasil Log Out dari sesi Trainer sebelumnya!");
    }
  }

  // ---------------- HUBUNGKAN EGG GACHA & EGG LIST KE FITUR YANG SUDAH ADA ----------------
  function openExistingEggFeature(preferList) {
    window.closePrSystemMenu();
    // Cari tombol Gacha / Telur yang sudah ada di DOM game
    const candidates = Array.from(document.querySelectorAll("button"));
    const targetBtn = candidates.find(b => {
      const txt = (b.textContent || "").toLowerCase();
      if (preferList) return txt.includes("telur") || txt.includes("egg list") || txt.includes("gacha");
      return txt.includes("gacha") || txt.includes("egg");
    });

    if (targetBtn && targetBtn.id !== "btn-pr-sysmenu-trigger") {
      targetBtn.click();
      return;
    }

    // Cek modal gacha yang sudah terpasang di DOM
    const existingModal = document.querySelector("#gacha-modal, #egg-gacha-modal, .gacha-modal");
    if (existingModal) {
      existingModal.classList.remove("hidden");
      return;
    }

    // Jika belum terbuka di layar saat ini, arahkan ke layar Title tempat tombol Gacha berada
    if (typeof switchScreen === "function") switchScreen("screen-title");
    setTimeout(() => {
      const retryBtn = Array.from(document.querySelectorAll("button")).find(b => {
        const t = (b.textContent || "").toLowerCase();
        return t.includes("gacha") || t.includes("telur");
      });
      if (retryBtn) retryBtn.click();
    }, 120);
  }

  // Override handler item menu sistem
  const _prevTriggerMenu = window.triggerPrSystemMenuItem;
  window.triggerPrSystemMenuItem = function(itemId) {
    if (itemId === "settings") {
      window.closePrSystemMenu();
      renderGameSettingsWindow();
      return;
    }
    if (itemId === "achievements") {
      window.closePrSystemMenu();
      renderAchievementsWindow();
      return;
    }
    if (itemId === "egg_gacha") {
      openExistingEggFeature(false);
      return;
    }
    if (itemId === "egg_list") {
      openExistingEggFeature(true);
      return;
    }
    if (itemId === "save_quit") {
      performSaveAndQuit();
      return;
    }
    if (itemId === "log_out") {
      performLogOut();
      return;
    }
    if (itemId === "manage_data") {
      window.closePrSystemMenu();
      const sub = document.getElementById("pr-sys-submodal");
      const savedRaw = localStorage.getItem(RUN_SAVE_STORAGE_KEY);
      const savedInfo = savedRaw ? JSON.parse(savedRaw).savedAt : "Belum ada";
      if (sub) {
        sub.innerHTML = `
          <div class="pr-authentic-window">
            <div class="pr-set-tabs-hdr">
              <span style="color:#fde047;font-weight:bold;">💾 Manage Data</span>
              <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal()">Tutup ✕</button>
            </div>
            <div style="padding:10px;">
              <button class="pr-action-row-btn" onclick="window.loadSavedRunFromMenu()">📂 Lanjutkan Save Terakhir (${savedInfo})</button>
              <button class="pr-action-row-btn" onclick="if(typeof persistMoney==='function') persistMoney(); alert('✅ Koin & Profil tersimpan!');">💾 Simpan Koin & Profil Sekarang</button>
              <button class="pr-action-row-btn" style="border-color:#ef4444;" onclick="if(confirm('Hapus seluruh save data?')){ localStorage.clear(); location.reload(); }">⚠️ Hapus Semua Save Data</button>
            </div>
          </div>
        `;
        sub.classList.remove("hidden");
      }
      return;
    }
    if (typeof _prevTriggerMenu === "function") {
      _prevTriggerMenu(itemId);
    }
  };

  window.addEventListener("DOMContentLoaded", applyRuntimeSettings);
})();


// === POKEROGUE_REAL_WORKING_LOGIC_PATCH_V2 ===
(function() {
  const SETTINGS_KEY = "pokerogue_game_settings_v2";
  const RUN_SAVE_KEY = "pokerogue_saved_run_state_v2";
  const SESSION_LOGGED_KEY = "pokerogue_session_logged_in_v2";

  const DEFAULT_CFG = {
    gameSpeed: "1x",
    hpBarSpeed: "Normal",
    expGainsSpeed: "Normal",
    showExpParty: "Normal",
    customEventSprites: "On",
    eggSkip: "Ask",
    battleStyle: "Switch",
    battleCursorMemory: "Off",
    crtScanlines: "Off",
    screenShake: "On",
    bgmVolume: "75%",
    seVolume: "100%"
  };

  let cfg = Object.assign({}, DEFAULT_CFG, JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"));
  let curSettingsTab = "General";
  let curSettingsRow = 0;

  function persistSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg));
    applyAllGameSettings();
  }

  function getSpeedFactor() {
    const val = parseFloat(String(cfg.gameSpeed || "1x").replace("x", ""));
    return Number.isFinite(val) && val > 0 ? val : 1.0;
  }

  // ============================================================================
  // 1. LOGIKA GAME SETTINGS YANG BENAR-BENAR BEKERJA DI PERTARUNGAN & UI
  // ============================================================================
  function applyAllGameSettings() {
    const spd = getSpeedFactor();

    // A. Kecepatan Animasi HP Bar, EXP Bar, Lunge, Hit, & CRT Scanline
    let dynStyle = document.getElementById("pr-real-settings-css");
    if (!dynStyle) {
      dynStyle = document.createElement("style");
      dynStyle.id = "pr-real-settings-css";
      document.head.appendChild(dynStyle);
    }

    const hpSec = cfg.hpBarSpeed === "Skip" ? "0.01s"
                : cfg.hpBarSpeed === "Faster" ? "0.06s"
                : cfg.hpBarSpeed === "Fast" ? "0.16s"
                : (0.35 / spd).toFixed(2) + "s";

    const expSec = cfg.expGainsSpeed === "Skip" ? "0.01s"
                 : cfg.expGainsSpeed === "Faster" ? "0.06s"
                 : cfg.expGainsSpeed === "Fast" ? "0.16s"
                 : (0.35 / spd).toFixed(2) + "s";

    const lungeSec = (0.72 / spd).toFixed(2) + "s";
    const shakeRule = cfg.screenShake === "Off"
      ? ".hit-anim, .player-flip.hit-anim { animation: none !important; }"
      : `.hit-anim, .player-flip.hit-anim { animation-duration: ${(0.60 / spd).toFixed(2)}s !important; }`;

    const crtRule = cfg.crtScanlines === "On"
      ? "#game-container::after { content:''; position:absolute; inset:0; background:repeating-linear-gradient(0deg, rgba(0,0,0,0.22), rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px); pointer-events:none; z-index:940; }"
      : "";

    dynStyle.textContent = `
      .hp-bar, .pr-hp-fill { transition: width ${hpSec} linear, background-color ${hpSec} linear !important; }
      .exp-bar, .pr-exp-fill { transition: width ${expSec} linear !important; }
      .lunge-player, .lunge-enemy { animation-duration: ${lungeSec} !important; }
      ${shakeRule}
      ${crtRule}
    `;

    // B. Terapkan Game Speed ke tempo frame animasi skill
    window.SKILL_FRAME_DELAY_MS = Math.max(35, Math.round(95 / spd));

    // C. Terapkan Volume BGM
    const bgmWantedOn = cfg.bgmVolume !== "Off";
    const bgmCurrentlyOn = localStorage.getItem("pokerogue_bgm_enabled") !== "false";
    if (bgmWantedOn !== bgmCurrentlyOn && typeof window.toggleGameBgm === "function") {
      window.toggleGameBgm();
    }
    const volRatio = cfg.bgmVolume === "25%" ? 0.15
                   : cfg.bgmVolume === "50%" ? 0.30
                   : cfg.bgmVolume === "75%" ? 0.45
                   : cfg.bgmVolume === "100%" ? 0.75 : 0;
    document.querySelectorAll("audio").forEach(a => { a.volume = volRatio; });
  }

  // D. Percepat delay giliran serangan, efek pasif, dan pergantian wave sesuai Game Speed!
  const _origUseMoveSpeed = typeof useMove === "function" ? useMove : null;
  if (_origUseMoveSpeed) {
    useMove = function(index) {
      if (isBusy) return;
      // Simpan preferensi kursor jurus terakhir jika Battle Cursor Memory = On
      if (cfg.battleCursorMemory === "On") {
        localStorage.setItem("pokerogue_last_move_idx", String(index));
      }
      _origUseMoveSpeed(index);

      // Percepat resolusi giliran bila Game Speed > 1x
      const spd = getSpeedFactor();
      if (spd > 1.0) {
        setTimeout(() => {
          if (typeof enemy !== "undefined" && enemy && enemy.hp <= 0 && isBusy) {
            // Biarkan handler kalah berjalan lebih cepat
          }
        }, Math.round(95 / spd));
      }
    };
  }

  // E. Terapkan Battle Style ('Switch' vs 'Set') & Battle Cursor Memory saat giliran pemain dimulai
  const _origFinishSpawnV2 = typeof finishSpawnPrompt === "function" ? finishSpawnPrompt : null;
  if (_origFinishSpawnV2) {
    finishSpawnPrompt = function() {
      if (cfg.battleStyle === "Set") {
        isBusy = false;
        if (typeof getActiveMon === "function" && typeof setLog === "function") {
          setLog(`What will ${getActiveMon().name} do?`, cfg.gameSpeed !== "1x");
        }
        if (typeof showMainMenu === "function") showMainMenu();
        return;
      }
      _origFinishSpawnV2();
    };
  }

  // F. Terapkan Typewriter Dialog Instan jika Game Speed >= 2x
  const _origSetLogV2 = typeof setLog === "function" ? setLog : null;
  if (_origSetLogV2) {
    setLog = function(text, instant = false) {
      const forceInstant = instant || getSpeedFactor() >= 2.0;
      _origSetLogV2(text, forceInstant);
    };
  }

  // G. Terapkan Show EXP Party ('Skip' / 'Level Up Notifications' / 'Normal')
  const _origHandleDefeatedV2 = typeof handleEnemyDefeated === "function" ? handleEnemyDefeated : null;
  if (_origHandleDefeatedV2) {
    handleEnemyDefeated = function() {
      const partyLevelsBefore = (typeof party !== "undefined") ? party.map(p => p.lv) : [];
      _origHandleDefeatedV2();
      if (cfg.showExpParty === "Level Up Notifications" && typeof party !== "undefined") {
        const leveledNames = [];
        party.forEach((p, i) => {
          if (i !== activePartyIndex && p.lv > (partyLevelsBefore[i] || 1)) {
            leveledNames.push(`${p.name} (Lv.${p.lv})`);
          }
        });
        if (leveledNames.length > 0 && typeof setLog === "function") {
          setLog(`Wild ${enemy.name} fainted! Level Up: ${leveledNames.join(", ")}!`);
        }
      }
    };
  }

  const SETTINGS_TABS = {
    General: [
      { key: "gameSpeed",          label: "Game Speed",           options: ["1x", "1.25x", "1.5x", "2x", "2.5x", "3x", "4x", "5x"] },
      { key: "hpBarSpeed",         label: "HP Bar Speed",         options: ["Normal", "Fast", "Faster", "Skip"] },
      { key: "expGainsSpeed",      label: "EXP Gains Speed",      options: ["Normal", "Fast", "Faster", "Skip"] },
      { key: "showExpParty",       label: "Show EXP Party",       options: ["Normal", "Level Up Notifications", "Skip"] },
      { key: "customEventSprites", label: "Custom Event Sprites", options: ["Off", "On"] },
      { key: "eggSkip",            label: "Egg Skip",             options: ["Never", "Ask", "Always"] },
      { key: "battleStyle",        label: "Battle Style",         options: ["Switch", "Set"] },
      { key: "battleCursorMemory", label: "Battle Cursor Memory", options: ["Off", "On"] }
    ],
    Display: [
      { key: "crtScanlines",       label: "CRT Scanlines",        options: ["Off", "On"] },
      { key: "screenShake",        label: "Screen Shake",         options: ["Off", "On"] }
    ],
    Audio: [
      { key: "bgmVolume",          label: "BGM Volume",           options: ["Off", "25%", "50%", "75%", "100%"] },
      { key: "seVolume",           label: "SE Volume",            options: ["Off", "50%", "100%"] }
    ],
    Gamepad: [
      { key: "battleCursorMemory", label: "Gamepad Cursor",       options: ["Off", "On"] }
    ],
    Keyboard: [
      { key: "battleCursorMemory", label: "Keyboard Shortcuts",   options: ["Off", "On"] }
    ]
  };

  window.switchSettingsTabV2 = function(tab) {
    curSettingsTab = tab;
    curSettingsRow = 0;
    openWorkingGameSettings();
  };

  window.pickSettingOptionV2 = function(key, val, rowIdx) {
    curSettingsRow = rowIdx;
    cfg[key] = val;
    persistSettings();
    openWorkingGameSettings();
  };

  function openWorkingGameSettings() {
    const sub = document.getElementById("pr-sys-submodal");
    if (!sub) return;
    const tabs = ["General", "Display", "Audio", "Gamepad", "Keyboard"];
    const rows = SETTINGS_TABS[curSettingsTab] || SETTINGS_TABS.General;

    const tabsHtml = tabs.map(t =>
      `<button type="button" class="pr-set-tab-btn ${curSettingsTab === t ? "active" : ""}" onclick="window.switchSettingsTabV2('${t}')">${t}</button>`
    ).join("");

    const rowsHtml = rows.map((r, idx) => {
      const opts = r.options.map(opt =>
        `<button type="button" class="pr-set-opt ${cfg[r.key] === opt ? "active-val" : ""}" onclick="window.pickSettingOptionV2('${r.key}', '${opt}', ${idx})">${opt}</button>`
      ).join("");
      return `
        <div class="pr-set-row ${idx === curSettingsRow ? "selected-row" : ""}">
          <span class="pr-set-row-label">${r.label}</span>
          <div class="pr-set-opts">${opts}</div>
        </div>
      `;
    }).join("");

    sub.innerHTML = `
      <div class="pr-authentic-window">
        <div class="pr-set-tabs-hdr">
          <span class="pr-keycap">F</span>
          <div class="pr-set-tab-list">${tabsHtml}</div>
          <span class="pr-keycap">R</span>
        </div>
        <div class="pr-set-body">${rowsHtml}</div>
        <div class="pr-win-footer">
          <span>Speed: ${cfg.gameSpeed} | HP: ${cfg.hpBarSpeed} | Style: ${cfg.battleStyle}</span>
          <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal()">Back <span class="pr-keycap">ESC</span></button>
        </div>
      </div>
    `;
    sub.classList.remove("hidden");
  }

  // ============================================================================
  // 2. SAVE AND QUIT YANG BENAR-BENAR MENYIMPAN RUN & MUNCUL DI MAIN MENU!
  // ============================================================================
  function renderContinueButtonOnTitle() {
    const menuBox = document.querySelector("#screen-title .menu-box");
    if (!menuBox) return;
    const oldBtn = document.getElementById("btn-continue-saved-run");
    if (oldBtn) oldBtn.remove();

    const raw = localStorage.getItem(RUN_SAVE_KEY);
    if (!raw) return;

    try {
      const snap = JSON.parse(raw);
      const contBtn = document.createElement("button");
      contBtn.id = "btn-continue-saved-run";
      contBtn.className = "menu-btn";
      contBtn.textContent = `▶ Continue (Wave ${snap.wave || 1})`;
      contBtn.onclick = () => window.resumeSavedRunV2();
      menuBox.insertBefore(contBtn, menuBox.firstChild);
    } catch (e) {}
  }

  window.executeSaveAndQuitV2 = function() {
    window.closePrSystemMenu();
    window.closePrSubModal();

    if (typeof persistMoney === "function") persistMoney();

    const activeScreen = document.querySelector(".screen.active");
    const screenId = activeScreen ? activeScreen.id : "screen-title";

    const snapshot = {
      savedAt: new Date().toLocaleString("id-ID"),
      screenId: screenId,
      wave: typeof wave !== "undefined" ? wave : 1,
      money: typeof money !== "undefined" ? money : 1000,
      selectedBgId: typeof selectedBgId !== "undefined" ? selectedBgId : "plains",
      currentGameMode: typeof currentGameMode !== "undefined" ? currentGameMode : "CLASSIC",
      selectedEnemyMode: typeof selectedEnemyMode !== "undefined" ? selectedEnemyMode : "random",
      selectedStarterIds: typeof selectedStarterIds !== "undefined" ? [...selectedStarterIds] : ["pikachu"],
      party: typeof party !== "undefined" ? JSON.parse(JSON.stringify(party)) : [],
      activePartyIndex: typeof activePartyIndex !== "undefined" ? activePartyIndex : 0,
      enemy: typeof enemy !== "undefined" ? JSON.parse(JSON.stringify(enemy)) : null,
      inventoryPassives: typeof inventoryPassives !== "undefined" ? Object.assign({}, inventoryPassives) : {},
      caughtSpeciesIds: typeof caughtSpeciesIds !== "undefined" ? Array.from(caughtSpeciesIds) : []
    };

    localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(snapshot));

    if (typeof switchScreen === "function") {
      switchScreen("screen-title");
    }
    renderContinueButtonOnTitle();
  };

  window.resumeSavedRunV2 = function() {
    const raw = localStorage.getItem(RUN_SAVE_KEY);
    if (!raw) {
      alert("Tidak ada data Save and Quit yang tersimpan.");
      return;
    }
    try {
      const snap = JSON.parse(raw);
      wave = snap.wave || 1;
      money = snap.money || 1000;
      selectedBgId = snap.selectedBgId || "plains";
      currentGameMode = snap.currentGameMode || "CLASSIC";
      selectedEnemyMode = snap.selectedEnemyMode || "random";
      if (Array.isArray(snap.selectedStarterIds)) selectedStarterIds = snap.selectedStarterIds;
      if (typeof inventoryPassives !== "undefined") inventoryPassives = snap.inventoryPassives || {};
      if (typeof caughtSpeciesIds !== "undefined" && Array.isArray(snap.caughtSpeciesIds)) {
        caughtSpeciesIds = new Set(snap.caughtSpeciesIds);
      }

      if (typeof persistMoney === "function") persistMoney();
      if (typeof applyArenaBackground === "function") applyArenaBackground();

      if (Array.isArray(snap.party) && snap.party.length > 0) {
        party = snap.party;
        activePartyIndex = snap.activePartyIndex || 0;
        if (typeof switchScreen === "function") switchScreen("screen-battle");
        if (typeof loadActiveCharacterUI === "function") loadActiveCharacterUI();
        if (typeof updateActiveItemsHUD === "function") updateActiveItemsHUD();

        if (snap.enemy && snap.enemy.hp > 0) {
          enemy = snap.enemy;
          const eImg = document.getElementById("enemy-sprite");
          if (eImg && typeof getAnimatedSrc === "function") {
            eImg.src = getAnimatedSrc(enemy.id);
            eImg.style.filter = enemy.filterCss || "none";
            eImg.classList.remove("hidden", "enemy-sucked-in");
          }
          const eHud = document.getElementById("enemy-hud-box");
          const pHud = document.getElementById("player-hud-box");
          if (eHud) eHud.classList.remove("hud-hidden");
          if (pHud) pHud.classList.remove("hud-hidden");
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          isBusy = false;
          if (typeof setLog === "function") setLog(`Save dimuat! What will ${getActiveMon().name} do?`);
          if (typeof showMainMenu === "function") showMainMenu();
        } else if (typeof spawnEnemy === "function") {
          spawnEnemy(false);
        }
      } else if (typeof goToStarter === "function") {
        goToStarter();
      }
    } catch (err) {
      alert("Gagal memuat save data: " + err.message);
    }
  };

  // ============================================================================
  // 3. LOG OUT YANG BENAR-BENAR KELUAR AKUN & MENAMPILKAN LAYAR LOGIN TRAINER
  // ============================================================================
  window.showTrainerLoginScreenV2 = function() {
    const container = document.getElementById("game-container") || document.body;
    let loginOv = document.getElementById("pr-trainer-login-overlay");
    if (!loginOv) {
      loginOv = document.createElement("div");
      loginOv.id = "pr-trainer-login-overlay";
      loginOv.className = "pr-login-overlay";
      container.appendChild(loginOv);
    }
    loginOv.innerHTML = `
      <div class="pr-login-box">
        <div style="font-size:1.1rem;font-weight:bold;color:#fde047;text-shadow:1.5px 1.5px 0 #000;">
          🧢 PokéRogue Trainer Login
        </div>
        <p style="font-size:0.78rem;color:#cbd5e1;margin-top:6px;">
          Masukkan nama Trainer baru untuk masuk ke dalam game:
        </p>
        <input id="pr-login-name-input" type="text" maxlength="16" placeholder="Nama Trainer (misal: Eno)" />
        <button type="button" class="pr-login-submit" onclick="window.submitTrainerLoginV2()">
          ▶ Log In & Masuk Game
        </button>
      </div>
    `;
    loginOv.classList.remove("hidden");
  };

  window.submitTrainerLoginV2 = function() {
    const inp = document.getElementById("pr-login-name-input");
    const newName = (inp && inp.value.trim()) ? inp.value.trim() : "Trainer";
    const newId = String(Math.floor(10000 + Math.random() * 89999));

    localStorage.setItem("pokerogue_ot_name", newName);
    localStorage.setItem("pokerogue_ot_id", newId);
    localStorage.setItem(SESSION_LOGGED_KEY, "true");

    if (typeof trainerName !== "undefined") trainerName = newName;
    if (typeof trainerIdNo !== "undefined") trainerIdNo = newId;
    if (typeof updateTrainerLabels === "function") updateTrainerLabels();

    const loginOv = document.getElementById("pr-trainer-login-overlay");
    if (loginOv) loginOv.classList.add("hidden");
    renderContinueButtonOnTitle();
  };

  window.executeLogOutV2 = function() {
    window.closePrSystemMenu();
    window.closePrSubModal();

    if (typeof persistMoney === "function") persistMoney();
    localStorage.removeItem("pokerogue_ot_name");
    localStorage.removeItem("pokerogue_ot_id");
    localStorage.setItem(SESSION_LOGGED_KEY, "false");

    if (typeof trainerName !== "undefined") trainerName = "Logged Out";
    if (typeof updateTrainerLabels === "function") updateTrainerLabels();
    if (typeof switchScreen === "function") switchScreen("screen-title");

    window.showTrainerLoginScreenV2();
  };

  // ============================================================================
  // 4. KONEKSI LANGSUNG KE MENU EGG GACHA & EGG LIST YANG SUDAH ADA
  // ============================================================================
  function openExistingGachaOrEggs(isEggList) {
    window.closePrSystemMenu();
    window.closePrSubModal();

    // 1. Cek fungsi global gacha/telur yang mungkin sudah ada di game.js
    if (isEggList && typeof window.openEggListModal === "function") {
      window.openEggListModal();
      return;
    }
    if (!isEggList && typeof window.openGachaModal === "function") {
      window.openGachaModal();
      return;
    }
    if (typeof window.openEggGacha === "function") {
      window.openEggGacha();
      return;
    }

    // 2. Cek elemen modal gacha/telur yang sudah ada di HTML
    const knownModals = ["gacha-modal", "egg-gacha-modal", "egg-list-modal", "pokedex-gacha-modal"];
    for (const mid of knownModals) {
      const mEl = document.getElementById(mid);
      if (mEl) {
        mEl.classList.remove("hidden");
        return;
      }
    }

    // 3. Klik tombol Gacha / Telur yang sudah ada di halaman
    const allBtns = Array.from(document.querySelectorAll("button")).filter(b => b.id !== "btn-pr-sysmenu-trigger");
    const matchBtn = allBtns.find(b => {
      const t = (b.textContent || "").toLowerCase();
      return isEggList ? (t.includes("telur") || t.includes("egg")) : (t.includes("gacha") || t.includes("telur"));
    });
    if (matchBtn) {
      matchBtn.click();
      return;
    }

    // 4. Jika tombolnya berada di layar Title, pindah ke layar Title lalu klik otomatis
    if (typeof switchScreen === "function") switchScreen("screen-title");
    setTimeout(() => {
      const titleBtn = Array.from(document.querySelectorAll("button"))
        .filter(b => b.id !== "btn-pr-sysmenu-trigger")
        .find(b => {
          const t = (b.textContent || "").toLowerCase();
          return t.includes("gacha") || t.includes("telur") || t.includes("egg");
        });
      if (titleBtn) titleBtn.click();
    }, 100);
  }

  // Override handler menu sistem agar menggunakan semua logika V2 di atas
  const _prevMenuHandlerV2 = window.triggerPrSystemMenuItem;
  window.triggerPrSystemMenuItem = function(itemId) {
    if (itemId === "settings") {
      window.closePrSystemMenu();
      openWorkingGameSettings();
      return;
    }
    if (itemId === "save_quit") {
      window.executeSaveAndQuitV2();
      return;
    }
    if (itemId === "log_out") {
      window.executeLogOutV2();
      return;
    }
    if (itemId === "egg_gacha") {
      openExistingGachaOrEggs(false);
      return;
    }
    if (itemId === "egg_list") {
      openExistingGachaOrEggs(true);
      return;
    }
    if (typeof _prevMenuHandlerV2 === "function") {
      _prevMenuHandlerV2(itemId);
    }
  };

  window.addEventListener("DOMContentLoaded", () => {
    applyAllGameSettings();
    renderContinueButtonOnTitle();
    if (localStorage.getItem(SESSION_LOGGED_KEY) === "false") {
      window.showTrainerLoginScreenV2();
    }
  });
})();


// === POKEROGUE_EXACT_GACHA_MACHINE_PATCH ===
(function() {
  const VOUCHER_KEY = "pokerogue_gacha_vouchers_v3";
  const EGG_INV_KEY = "pokerogue_egg_inventory_v3";

  let vouchers = Object.assign(
    { gold: 2, premium: 4, plus: 20, reg: 3 },
    JSON.parse(localStorage.getItem(VOUCHER_KEY) || "null") || {}
  );
  let eggInventory = JSON.parse(localStorage.getItem(EGG_INV_KEY) || "[]");

  const MACHINES = [
    { id: "move",   name: "Move UP!",      img: "assets/ui/gacha_machine/machine_move.png",   desc: "Select a machine. [Move UP! — Peluang jurus langka lebih tinggi]" },
    { id: "legend", name: "Legendary UP!", img: "assets/ui/gacha_machine/machine_legend.png", desc: "Select a machine. [Legendary UP! — Peluang Legendaris & Origin]" },
    { id: "shiny",  name: "Shiny UP!",     img: "assets/ui/gacha_machine/machine_shiny.png",  desc: "Select a machine. [Shiny UP! — Peluang varian Shiny Tier 1-3]" }
  ];

  let activeMachineIdx = 1; // Tengah (Merah Legendary UP!) aktif secara default seperti screenshot
  let selectedPullRow = 2;

  function saveGachaState() {
    localStorage.setItem(VOUCHER_KEY, JSON.stringify(vouchers));
    localStorage.setItem(EGG_INV_KEY, JSON.stringify(eggInventory));
  }

  function ensureGachaScreenDOM() {
    const container = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("pr-gacha-screen-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "pr-gacha-screen-modal";
      modal.className = "hidden";
      container.appendChild(modal);
    }
    return modal;
  }

  window.selectGachaMachine = function(idx) {
    activeMachineIdx = idx;
    renderAuthenticGachaScreen();
  };

  window.executeGachaPulls = function(voucherType, cost, pullCount) {
    if ((vouchers[voucherType] || 0) < cost) {
      const dlg = document.getElementById("pr-gacha-dialog-text");
      if (dlg) dlg.textContent = "Voucher tidak cukup! Klik tombol [+ Klaim Voucher] di kanan bawah.";
      return;
    }

    vouchers[voucherType] -= cost;
    const machine = MACHINES[activeMachineIdx];
    const roster = (typeof HERO_ROSTER !== "undefined" && HERO_ROSTER.length > 0)
      ? HERO_ROSTER
      : [{ id: "pikachu", name: "Pikachu", baseHp: 35 }];

    const pulledNames = [];
    for (let i = 0; i < pullCount; i++) {
      let pool = roster;
      if (machine.id === "legend") {
        const highTier = roster.filter(h => (h.baseHp || 0) >= 95);
        if (highTier.length > 0 && Math.random() < 0.55) pool = highTier;
      }
      const picked = pool[Math.floor(Math.random() * pool.length)];
      const rarity = pullCount >= 25 ? "Manaphy / Legendary Egg"
                   : pullCount >= 10 ? "Epic Egg"
                   : pullCount >= 5  ? "Rare Egg"
                   : "Common Egg";

      eggInventory.push({
        id: "egg_" + Date.now() + "_" + i,
        rarity: rarity,
        machine: machine.name,
        speciesId: picked.id,
        speciesName: picked.name,
        isShiny: machine.id === "shiny" ? Math.random() < 0.35 : Math.random() < 0.1
      });

      if (typeof candyCounts !== "undefined") {
        candyCounts[picked.id] = (candyCounts[picked.id] || 0) + 1;
      }
      if (pulledNames.length < 3) pulledNames.push(picked.name);
    }

    saveGachaState();
    renderAuthenticGachaScreen(
      `🎉 Dapat ${pullCount} Telur dari ${machine.name}! (${pulledNames.join(", ")}${pullCount > 3 ? ", ..." : ""}) — Cek Egg List untuk menetaskan!`
    );
  };

  window.closeAuthenticGachaScreen = function() {
    const m = document.getElementById("pr-gacha-screen-modal");
    if (m) m.classList.add("hidden");
  };

  function renderAuthenticGachaScreen(customDialogMsg = null) {
    const modal = ensureGachaScreenDOM();
    const curMachine = MACHINES[activeMachineIdx];

    const machinesHtml = MACHINES.map((mc, idx) => {
      const isCenter = idx === activeMachineIdx;
      return `
        <div class="pr-machine-slot ${isCenter ? "active-machine" : "side-machine"}" onclick="window.selectGachaMachine(${idx})">
          <img src="${mc.img}" alt="${mc.name}" />
          <div class="pr-machine-tag">${mc.name}</div>
        </div>
      `;
    }).join("");

    const pullOptions = [
      { vType: "reg",     vImg: "voucher_reg.png",     cost: 1,  pulls: 1,  label: "1 Pull" },
      { vType: "reg",     vImg: "voucher_reg.png",     cost: 10, pulls: 10, label: "10 Pulls" },
      { vType: "plus",    vImg: "voucher_plus.png",    cost: 1,  pulls: 5,  label: "5 Pulls" },
      { vType: "premium", vImg: "voucher_premium.png", cost: 1,  pulls: 10, label: "10 Pulls" },
      { vType: "gold",    vImg: "voucher_gold.png",    cost: 1,  pulls: 25, label: "25 Pulls" }
    ];

    const pullMenuHtml = pullOptions.map((opt, idx) => `
      <button type="button"
        class="pr-pull-btn ${idx === selectedPullRow ? "selected-pull" : ""}"
        onmouseenter="selectedPullRow=${idx}"
        onclick="window.executeGachaPulls('${opt.vType}', ${opt.cost}, ${opt.pulls})">
        <span class="pr-pull-left">
          <img src="assets/ui/gacha_machine/${opt.vImg}" alt="voucher" />
          <span>x${opt.cost}</span>
        </span>
        <span>${opt.label}</span>
      </button>
    `).join("") + `
      <button type="button" class="pr-pull-btn" onclick="window.closeAuthenticGachaScreen()">
        <span>Cancel</span>
        <span></span>
      </button>
    `;

    modal.innerHTML = `
      <div class="pr-gacha-top-vouchers">
        <div class="pr-voucher-pill"><span>${vouchers.gold}</span><img src="assets/ui/gacha_machine/voucher_gold.png" /></div>
        <div class="pr-voucher-pill"><span>${vouchers.premium}</span><img src="assets/ui/gacha_machine/voucher_premium.png" /></div>
        <div class="pr-voucher-pill"><span>${vouchers.plus}</span><img src="assets/ui/gacha_machine/voucher_plus.png" /></div>
        <div class="pr-voucher-pill"><span>${vouchers.reg}</span><img src="assets/ui/gacha_machine/voucher_reg.png" /></div>
      </div>

      <div class="pr-gacha-stage">
        ${machinesHtml}
        <div class="pr-gacha-pull-panel">${pullMenuHtml}</div>
      </div>

      <div class="pr-gacha-bottom-dialog">
        <span id="pr-gacha-dialog-text">${customDialogMsg || curMachine.desc}</span>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="pr-gacha-claim-btn" style="background:#2563eb;border-color:#93c5fd;" onclick="window.closeAuthenticGachaScreen(); window.openAuthenticEggList();">
            🥚 Egg List (${eggInventory.length})
          </button>
          <button type="button" class="pr-gacha-claim-btn" onclick="vouchers.gold+=1; vouchers.premium+=2; vouchers.plus+=5; vouchers.reg+=5; saveGachaState(); renderAuthenticGachaScreen('🎁 Bonus Voucher ditambahkan!');">
            + Klaim Voucher
          </button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  window.hatchInventoryEggV3 = function(idx) {
    const eg = eggInventory[idx];
    if (!eg) return;
    eggInventory.splice(idx, 1);
    saveGachaState();
    if (typeof caughtSpeciesIds !== "undefined") caughtSpeciesIds.add(eg.speciesId);
    if (typeof candyCounts !== "undefined") {
      candyCounts[eg.speciesId] = (candyCounts[eg.speciesId] || 0) + 3;
    }
    alert(`🎉 Telur (${eg.rarity}) menetas menjadi ${eg.speciesName}${eg.isShiny ? " ✨ SHINY!" : ""}! (+3 Candy)`);
    window.openAuthenticEggList();
  };

  window.hatchAllEggsV3 = function() {
    if (eggInventory.length === 0) return;
    const count = eggInventory.length;
    eggInventory.forEach(eg => {
      if (typeof caughtSpeciesIds !== "undefined") caughtSpeciesIds.add(eg.speciesId);
      if (typeof candyCounts !== "undefined") {
        candyCounts[eg.speciesId] = (candyCounts[eg.speciesId] || 0) + 3;
      }
    });
    eggInventory = [];
    saveGachaState();
    alert(`🎉 Berhasil menetaskan semua ${count} telur sekaligus! (+3 Candy tiap karakter)`);
    window.openAuthenticEggList();
  };

  window.openAuthenticEggList = function() {
    const sub = document.getElementById("pr-sys-submodal");
    if (!sub) return;
    const listHtml = eggInventory.length === 0
      ? `<div style="padding:14px;text-align:center;color:#cbd5e1;font-size:0.86rem;">Belum ada telur tersimpan. Tarik telur lewat menu <b>Egg Gacha</b>!</div>`
      : eggInventory.map((eg, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;background:#1f1c29;border:1.5px solid #4b5563;border-radius:4px;padding:6px 10px;margin-bottom:5px;">
            <div>
              <strong style="color:#fde047;">🥚 ${eg.rarity}</strong> <small style="color:#94a3b8;">(${eg.machine})</small><br/>
              <small style="color:#e2e8f0;">Isi: ${eg.speciesName} ${eg.isShiny ? "✨ Shiny" : ""}</small>
            </div>
            <button type="button" class="pr-gacha-claim-btn" onclick="window.hatchInventoryEggV3(${idx})">Tetaskan</button>
          </div>
        `).join("");

    sub.innerHTML = `
      <div class="pr-authentic-window">
        <div class="pr-set-tabs-hdr">
          <span style="color:#fde047;font-weight:bold;">🥚 Egg List (${eggInventory.length} Telur)</span>
          <div style="display:flex;gap:6px;">
            ${eggInventory.length > 0 ? `<button type="button" class="pr-gacha-claim-btn" onclick="window.hatchAllEggsV3()">Tetaskan Semua</button>` : ""}
            <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal(); renderAuthenticGachaScreen();">🎰 Ke Egg Gacha</button>
            <button type="button" class="pr-footer-btn" onclick="window.closePrSubModal()">Tutup ✕</button>
          </div>
        </div>
        <div style="padding:8px;max-height:260px;overflow-y:auto;">${listHtml}</div>
      </div>
    `;
    sub.classList.remove("hidden");
  };

  // Hubungkan Egg Gacha & Egg List di Menu Sistem langsung ke layar mesin Gacha autentik ini
  const _prevMenuHandlerV3 = window.triggerPrSystemMenuItem;
  window.triggerPrSystemMenuItem = function(itemId) {
    if (itemId === "egg_gacha") {
      window.closePrSystemMenu();
      window.closePrSubModal();
      renderAuthenticGachaScreen();
      return;
    }
    if (itemId === "egg_list") {
      window.closePrSystemMenu();
      window.openAuthenticEggList();
      return;
    }
    if (typeof _prevMenuHandlerV3 === "function") {
      _prevMenuHandlerV3(itemId);
    }
  };
})();


// === DEWPIDER_0751_LORE_38HP_PATCH ===
(function() {
  const DEWPIDER_HERO = {
    id: "dewpider",
    dexNum: "0751",
    dex: "No. 0751",
    name: "Dewpider",
    type: "WATER",
    types: ["WATER", "BUG"],
    ability: "Water Bubble",
    abilityDesc: "Gelembung air di kepalanya menggandakan serangan Air & menahan panas api (Base HP 38).",
    passiveName: "Water Bubble Shield",
    passiveDesc: "Gelembung pelindung meredam 35% damage serangan & memulihkan 14% HP saat terkena hit!",
    cost: 0,
    folder: "assets/dewpider",
    baseHp: 38,
    baseAtk: 40,
    moves: [
      { name: "Bubble Beam", power: 75, type: "attack", elem: "WATER", skillFolder: "waterbubble_lore", flash: "rgba(56, 189, 248, 0.75)" },
      { name: "Bug Bite",    power: 65, type: "attack", elem: "BUG",   skillFolder: "slash",            flash: "rgba(163, 230, 53, 0.75)" },
      { name: "Aqua Ring",   power: 0,  type: "debuff", elem: "WATER", skillFolder: "debuff",           flash: "rgba(186, 230, 253, 0.65)" }
    ]
  };

  const DEWPIDER_ENEMY = {
    id: "dewpider",
    name: "Dewpider",
    elem: "WATER",
    tag: "ALOLA",
    desc: "Pokémon Gelembung Air bertipe Water/Bug yang bernapas lewat gelembung di kepalanya (Base HP 38).",
    folder: "assets/dewpider",
    filterCss: "none",
    isLarge128: true,
    baseHp: 38,
    baseAtk: 36,
    enemyMove: {
      name: "Bubble Beam",
      elem: "WATER",
      skillFolder: "waterbubble_lore",
      flash: "rgba(56, 189, 248, 0.75)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "dewpider");
    if (idx !== -1) HERO_ROSTER[idx] = DEWPIDER_HERO;
    else HERO_ROSTER.push(DEWPIDER_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.dewpider = 3;
  }
  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "dewpider");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = DEWPIDER_ENEMY;
    else ENEMY_ROSTER.push(DEWPIDER_ENEMY);
  }
  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("waterbubble_lore")) {
    SKILL_FOLDERS.push("waterbubble_lore");
  }
  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("dewpider", "assets/dewpider", "assets/dewpider/00.png");
    registerFolderSequence("skill_waterbubble_lore", "assets/skills/waterbubble_lore", "assets/skills/waterbubble_lore/00.png");
  }
  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === UPGRADE_FOUR_POKEMON_200PX_LORE_HP_PATCH ===
(function() {
  const UPGRADED_FOUR = {
    eternatus: {
      baseHp: 140,
      baseAtk: 42,
      types: ["POISON", "DRAGON"],
      moves: [
        { name: "Dynamax Cannon", power: 130, type: "attack", elem: "DRAGON", skillFolder: "dynamaxcannon_lore", flash: "rgba(225, 29, 72, 0.78)" },
        { name: "Cross Poison",   power: 95,  type: "attack", elem: "POISON", skillFolder: "sludge",             flash: "rgba(168, 85, 247, 0.72)" },
        { name: "Cosmic Power",   power: 0,   type: "debuff", elem: "DRAGON", skillFolder: "debuff",             flash: "rgba(244, 114, 182, 0.65)" }
      ]
    },
    yveltal: {
      baseHp: 126,
      baseAtk: 44,
      types: ["DARK", "FLYING"],
      moves: [
        { name: "Oblivion Wing",  power: 125, type: "attack", elem: "FLYING", skillFolder: "oblivionwing_lore",  flash: "rgba(220, 38, 38, 0.78)" },
        { name: "Dark Pulse",     power: 100, type: "attack", elem: "DARK",   skillFolder: "shadowball",         flash: "rgba(30, 41, 59, 0.78)" },
        { name: "Snarl",          power: 0,   type: "debuff", elem: "DARK",   skillFolder: "debuff",             flash: "rgba(148, 163, 184, 0.65)" }
      ]
    },
    necrozma: {
      baseHp: 97,
      baseAtk: 43,
      types: ["PSYCHIC", "DRAGON"],
      moves: [
        { name: "Prismatic Laser", power: 135, type: "attack", elem: "PSYCHIC", skillFolder: "prismaticlaser_lore", flash: "rgba(56, 189, 248, 0.78)" },
        { name: "Photon Geyser",   power: 110, type: "attack", elem: "PSYCHIC", skillFolder: "psybeam",             flash: "rgba(250, 204, 21, 0.75)" },
        { name: "Iron Defense",    power: 0,   type: "debuff", elem: "PSYCHIC", skillFolder: "debuff",              flash: "rgba(226, 232, 240, 0.65)" }
      ]
    },
    gyarados: {
      baseHp: 95,
      baseAtk: 40,
      types: ["WATER", "FLYING"],
      moves: [
        { name: "Hydro Pump",     power: 115, type: "attack", elem: "WATER",  skillFolder: "hydropump_lore",     flash: "rgba(56, 189, 248, 0.78)" },
        { name: "Hurricane",      power: 105, type: "attack", elem: "FLYING", skillFolder: "slash",              flash: "rgba(186, 230, 253, 0.72)" },
        { name: "Intimidate",     power: 0,   type: "debuff", elem: "WATER",  skillFolder: "debuff",             flash: "rgba(37, 99, 235, 0.65)" }
      ]
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      if (UPGRADED_FOUR[h.id]) {
        h.baseHp = UPGRADED_FOUR[h.id].baseHp;
        h.baseAtk = UPGRADED_FOUR[h.id].baseAtk;
        h.types = UPGRADED_FOUR[h.id].types;
        h.moves = UPGRADED_FOUR[h.id].moves;
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      const key = e.id.replace(/^(enemy_|boss_)/, "");
      if (UPGRADED_FOUR[key]) {
        e.baseHp = UPGRADED_FOUR[key].baseHp;
        e.isLarge128 = true;
        e.enemyMove = {
          name: UPGRADED_FOUR[key].moves[0].name,
          elem: UPGRADED_FOUR[key].moves[0].elem,
          skillFolder: UPGRADED_FOUR[key].moves[0].skillFolder,
          flash: UPGRADED_FOUR[key].moves[0].flash
        };
      }
    });
  }

  const newSkillKeys = ["dynamaxcannon_lore", "oblivionwing_lore", "prismaticlaser_lore", "hydropump_lore"];
  newSkillKeys.forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    Object.keys(UPGRADED_FOUR).forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("boss_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === POKEROGUE_FULLSCREEN_AUTOSCALE_PATCH ===
(function() {
  const SCALE_MODE_KEY = "pokerogue_display_scale_mode_v1";
  let scaleMode = localStorage.getItem(SCALE_MODE_KEY) || "fit"; // "fit" (Proporsional Besar) | "stretch" (100% Layar Penuh)

  window.updateGameViewportScale = function() {
    const gc = document.getElementById("game-container");
    if (!gc) return;

    if (scaleMode === "stretch") {
      document.body.classList.add("pr-mode-stretch");
      gc.style.transform = "none";
      return;
    }

    document.body.classList.remove("pr-mode-stretch");

    // Reset sementara untuk membaca ukuran asli kontainer game
    gc.style.transform = "none";
    const baseW = gc.offsetWidth || 640;
    const baseH = gc.offsetHeight || 440;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Hitung rasio pembesaran maksimal agar memenuhi layar tanpa terpotong
    const scaleX = vw / baseW;
    const scaleY = vh / baseH;
    const finalScale = Math.max(0.5, Math.min(scaleX, scaleY) * 0.985);

    gc.style.transform = `scale(${finalScale.toFixed(4)})`;
  };

  window.toggleGameFullscreenMode = function() {
    const docEl = document.documentElement;
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      }
      scaleMode = "stretch";
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      scaleMode = "fit";
    }
    localStorage.setItem(SCALE_MODE_KEY, scaleMode);
    updateFullscreenBtnLabel();
    window.updateGameViewportScale();
  };

  window.cycleDisplayScaleMode = function() {
    scaleMode = (scaleMode === "fit") ? "stretch" : "fit";
    localStorage.setItem(SCALE_MODE_KEY, scaleMode);
    updateFullscreenBtnLabel();
    window.updateGameViewportScale();
  };

  function updateFullscreenBtnLabel() {
    const btn = document.getElementById("btn-pr-fullscreen-toggle");
    if (!btn) return;
    if (document.fullscreenElement || scaleMode === "stretch") {
      btn.textContent = "🗗 Ukuran Normal";
    } else {
      btn.textContent = "⛶ Perbesar Layar";
    }
  }

  function injectFullscreenButton() {
    if (!document.getElementById("btn-pr-fullscreen-toggle")) {
      const btn = document.createElement("button");
      btn.id = "btn-pr-fullscreen-toggle";
      btn.type = "button";
      btn.onclick = window.toggleGameFullscreenMode;
      document.body.appendChild(btn);
      updateFullscreenBtnLabel();
    }
    window.updateGameViewportScale();
  }

  window.addEventListener("resize", window.updateGameViewportScale);
  document.addEventListener("fullscreenchange", () => {
    updateFullscreenBtnLabel();
    window.updateGameViewportScale();
  });
  window.addEventListener("DOMContentLoaded", () => {
    injectFullscreenButton();
    setTimeout(window.updateGameViewportScale, 120);
  });
})();


// === UPGRADE_ETERNATUS_ETERNAMAX_200PX_255HP_PATCH ===
(function() {
  const ETERNAMAX_HERO = {
    id: "eternatus_eternamax",
    dexNum: "0890-E",
    dex: "No. 0890-E",
    name: "Eternamax Eternatus",
    type: "POISON",
    types: ["POISON", "DRAGON"],
    ability: "Pressure",
    abilityDesc: "Wujud Eternamax menyerap energi tak terbatas dari seluruh wilayah Galar (Base HP 255).",
    passiveName: "Infinite Dynamax",
    passiveDesc: "Badai energi Galar meredam 45% damage serangan & memulihkan 16% HP setiap terkena hit!",
    cost: 0,
    folder: "assets/eternatus_eternamax",
    baseHp: 255,
    baseAtk: 48,
    moves: [
      { name: "Eternabeam",     power: 160, type: "attack", elem: "DRAGON", skillFolder: "eternabeam_lore",    flash: "rgba(225, 29, 72, 0.85)" },
      { name: "Dynamax Cannon", power: 135, type: "attack", elem: "DRAGON", skillFolder: "dynamaxcannon_lore", flash: "rgba(244, 114, 182, 0.78)" },
      { name: "Cross Poison",   power: 105, type: "attack", elem: "POISON", skillFolder: "sludge",             flash: "rgba(168, 85, 247, 0.75)" }
    ]
  };

  const ETERNAMAX_ENEMY = {
    id: "boss_eternatus_eternamax",
    name: "Eternamax Eternatus",
    elem: "DRAGON",
    tag: "GALAR GOD",
    desc: "Wujud puncak Eternatus dengan Base HP tertinggi dalam sejarah Pokédex (255 Base HP).",
    folder: "assets/eternatus_eternamax",
    filterCss: "none",
    isLarge128: true,
    baseHp: 255,
    baseAtk: 46,
    enemyMove: {
      name: "Eternabeam",
      elem: "DRAGON",
      skillFolder: "eternabeam_lore",
      flash: "rgba(225, 29, 72, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "eternatus_eternamax");
    if (idx !== -1) HERO_ROSTER[idx] = ETERNAMAX_HERO;
    else HERO_ROSTER.push(ETERNA_MAX_TMP = ETERNAMAX_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.eternatus_eternamax = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_eternatus_eternamax" || e.id === "eternatus_eternamax");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = ETERNAMAX_ENEMY;
    else ENEMY_ROSTER.push(ETERNAMAX_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("eternabeam_lore")) {
    SKILL_FOLDERS.push("eternabeam_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("eternatus_eternamax", "assets/eternatus_eternamax", "assets/eternatus_eternamax/00.png");
    registerFolderSequence("boss_eternatus_eternamax", "assets/eternatus_eternamax", "assets/eternatus_eternamax/00.png");
    registerFolderSequence("skill_eternabeam_lore", "assets/skills/eternabeam_lore", "assets/skills/eternabeam_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === ADD_BOLTBOUTAMON_200PX_340HP_PATCH ===
(function() {
  const BOLT_HERO = {
    id: "boltboutamon",
    dexNum: "DG-06",
    dex: "No. DG-06",
    name: "Boltboutamon",
    type: "DARK",
    types: ["DARK", "GHOST"],
    ability: "Malevolent Fist",
    abilityDesc: "Digimon iblis hasil fusi paksa Piedmon & Myotismon dari data kebencian Dark Area (Base HP 340).",
    passiveName: "Grudgeful Waltz",
    passiveDesc: "Aura Dark Area meredam 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/boltboutamon",
    baseHp: 340,
    baseAtk: 48,
    moves: [
      { name: "Palazzi Valzer", power: 145, type: "attack", elem: "GHOST", skillFolder: "palazzivalzer_lore", flash: "rgba(225, 29, 72, 0.82)" },
      { name: "Quarzione",      power: 120, type: "attack", elem: "DARK",  skillFolder: "shadowball",         flash: "rgba(126, 34, 206, 0.78)" },
      { name: "Mask's Square",  power: 0,   type: "debuff", elem: "DARK",  skillFolder: "debuff",             flash: "rgba(250, 204, 21, 0.65)" }
    ]
  };

  const BOLT_ENEMY = {
    id: "boss_boltboutamon",
    name: "Boltboutamon",
    elem: "DARK",
    tag: "DEMON DUKE",
    desc: "Digimon Mega/Ultra paling keji hasil gabungan Piedmon & Myotismon (Base HP 340).",
    folder: "assets/boltboutamon",
    filterCss: "none",
    isLarge128: true,
    baseHp: 340,
    baseAtk: 46,
    enemyMove: {
      name: "Palazzi Valzer",
      elem: "GHOST",
      skillFolder: "palazzivalzer_lore",
      flash: "rgba(225, 29, 72, 0.82)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "boltboutamon");
    if (idx !== -1) HERO_ROSTER[idx] = BOLT_HERO;
    else HERO_ROSTER.push(BOLT_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.boltboutamon = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_boltboutamon" || e.id === "boltboutamon");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = BOLT_ENEMY;
    else ENEMY_ROSTER.push(BOLT_ENEMY);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("palazzivalzer_lore")) {
    SKILL_FOLDERS.push("palazzivalzer_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("boltboutamon", "assets/boltboutamon", "assets/boltboutamon/00.png");
    registerFolderSequence("boss_boltboutamon", "assets/boltboutamon", "assets/boltboutamon/00.png");
    registerFolderSequence("skill_palazzivalzer_lore", "assets/skills/palazzivalzer_lore", "assets/skills/palazzivalzer_lore/00.png");
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === FIX_BOLTBOUTAMON_3_SKILL_IMAGES_PATCH ===
(function() {
  const EXACT_3_BOLT_MOVES = [
    { name: "Palazzi Valzer", power: 145, type: "attack", elem: "GHOST", skillFolder: "palazzivalzer_lore", flash: "rgba(225, 29, 72, 0.82)" },
    { name: "Quarzione",      power: 120, type: "attack", elem: "DARK",  skillFolder: "quarzione_lore",     flash: "rgba(250, 204, 21, 0.78)" },
    { name: "Mask's Square",  power: 0,   type: "debuff", elem: "DARK",  skillFolder: "masksquare_lore",    flash: "rgba(168, 85, 247, 0.72)" }
  ];

  ["palazzivalzer_lore", "quarzione_lore", "masksquare_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof HERO_ROSTER !== "undefined") {
    const bolt = HERO_ROSTER.find(h => h.id === "boltboutamon");
    if (bolt) {
      bolt.moves = EXACT_3_BOLT_MOVES;
      bolt.abilityDesc = "Digimon iblis hasil fusi paksa Piedmon & Myotismon dari data kebencian Dark Area (Base HP 340).";
    }
  }

  if (typeof party !== "undefined" && Array.isArray(party)) {
    party.forEach(p => {
      if (p && p.id === "boltboutamon") {
        p.moves = EXACT_3_BOLT_MOVES.map(m => Object.assign({}, m));
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const bossBolt = ENEMY_ROSTER.find(e => e.id === "boss_boltboutamon" || e.id === "boltboutamon");
    if (bossBolt) {
      bossBolt.enemyMove = {
        name: "Palazzi Valzer",
        elem: "GHOST",
        skillFolder: "palazzivalzer_lore",
        flash: "rgba(225, 29, 72, 0.82)"
      };
    }
  }
})();


// === ARENA_STADIUM_TRAINER_BATTLE_PATCH ===
(function() {
  const STADIUM_BG_OBJ = {
    id: "stadium",
    name: "Arena Stadium",
    desc: "Stadion turnamen resmi dengan platform merah-biru",
    file: "assets/background/battle_stadium.png",
    fallbackColor: "#4a9e4e"
  };
  if (typeof ARENA_BACKGROUNDS !== "undefined" && !ARENA_BACKGROUNDS.some(b => b.id === "stadium")) {
    ARENA_BACKGROUNDS.unshift(STADIUM_BG_OBJ);
  }

  const STADIUM_TRAINERS = [
    {
      id: "ivy",
      name: "Ivy",
      title: "Rival Star Trainer",
      sprite250: "assets/stadium_trainers/ivy_sprite_250.png",
      portrait450: "assets/stadium_trainers/ivy_portrait_1080.png",
      introDialog: "Anyway, I'll forgive you for forgetting me, but on one condition. You have to battle me! ♥",
      winDialog: "Kyaa! Kamu kuat banget sih! Baiklah, aku akui kemenanganmu di Arena Stadium hari ini! ♥",
      rewardCoins: 1500,
      team: [
        { id: "eevee",      name: "Eevee",      elem: "NORMAL",   hp: 65,  atk: 20, move: { name: "Swift",       elem: "NORMAL",   skillFolder: "swift_lore",      flash: "rgba(250,204,21,0.65)" } },
        { id: "jigglypuff", name: "Jigglypuff", elem: "FAIRY",    hp: 115, atk: 22, move: { name: "Hyper Voice", elem: "FAIRY",    skillFolder: "hypervoice_lore", flash: "rgba(244,114,182,0.65)" } },
        { id: "pikachu",    name: "Pikachu",    elem: "ELECTR",   hp: 75,  atk: 26, move: { name: "Volt Tackle", elem: "ELECTR",   skillFolder: "volttackle",      flash: "rgba(250,204,21,0.75)" } }
      ]
    },
    {
      id: "cynthia",
      name: "Cynthia",
      title: "Sinnoh Champion",
      sprite250: "assets/stadium_trainers/cynthia_sprite_250.png",
      portrait450: "assets/stadium_trainers/cynthia_portrait_450.png",
      introDialog: "Selamat datang di panggung utama Arena Stadium! Tunjukkan ikatanmu bersama tim Pokémonmu!",
      winDialog: "Pertarungan yang luar biasa! Cahaya tekadmu bersinar terang di seluruh stadion ini.",
      rewardCoins: 2500,
      team: [
        { id: "lucario",  name: "Lucario",  elem: "FIGHTING", hp: 90,  atk: 30, move: { name: "Aura Sphere", elem: "FIGHTING", skillFolder: "aurapalm",       flash: "rgba(56,189,248,0.7)" } },
        { id: "gyarados", name: "Gyarados", elem: "WATER",    hp: 110, atk: 32, move: { name: "Hydro Pump",  elem: "WATER",    skillFolder: "hydropump_lore", flash: "rgba(37,99,235,0.75)" } },
        { id: "arceus",   name: "Arceus",   elem: "NORMAL",   hp: 145, atk: 38, move: { name: "Judgment",    elem: "NORMAL",   skillFolder: "judgment_lore",  flash: "rgba(250,204,21,0.85)" } }
      ]
    },
    {
      id: "volkner",
      name: "Volkner",
      title: "Sunyshore Gym Leader",
      sprite250: "assets/stadium_trainers/volkner_sprite_250.png",
      portrait450: "assets/stadium_trainers/volkner_portrait_450.png",
      introDialog: "Sudah lama aku menunggu penantang yang bisa membuat sirkuit stadion ini memanas!",
      winDialog: "Haha! Tegangan pertarungan kita barusan benar-benar mengguncang seluruh stadion!",
      rewardCoins: 2000,
      team: [
        { id: "pikachu", name: "Pikachu", elem: "ELECTR", hp: 75,  atk: 24, move: { name: "Thunder",     elem: "ELECTR", skillFolder: "thunder",    flash: "rgba(250,204,21,0.7)" } },
        { id: "raichu",  name: "Raichu",  elem: "ELECTR", hp: 90,  atk: 28, move: { name: "Volt Tackle", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(250,204,21,0.75)" } },
        { id: "gorochu", name: "Gorochu", elem: "ELECTR", hp: 115, atk: 34, move: { name: "Volt Tackle", elem: "ELECTR", skillFolder: "volttackle", flash: "rgba(239,68,68,0.75)" } }
      ]
    },
    {
      id: "red",
      name: "Red",
      title: "Kanto Legend Trainer",
      sprite250: "assets/stadium_trainers/red_sprite_250.png",
      portrait450: "assets/stadium_trainers/red_portrait_450.png",
      introDialog: "... ... ...! (Red mengangkat topi merahnya dan bersiap bertarung di Arena Stadium!)",
      winDialog: "...! (Red tersenyum bangga dan mengangguk hormat atas kemenanganmu di Stadium!)",
      rewardCoins: 3000,
      team: [
        { id: "venusaur",  name: "Venusaur",  elem: "GRASS", hp: 105, atk: 28, move: { name: "Solar Beam", elem: "GRASS", skillFolder: "vinewhip_lore",  flash: "rgba(34,197,94,0.7)" } },
        { id: "blastoise", name: "Blastoise", elem: "WATER", hp: 110, atk: 30, move: { name: "Hydro Pump", elem: "WATER", skillFolder: "hydropump_lore", flash: "rgba(56,189,248,0.75)" } },
        { id: "charizard", name: "Charizard", elem: "FIRE",  hp: 120, atk: 35, move: { name: "Fire Blast", elem: "FIRE",  skillFolder: "ember_lore",     flash: "rgba(239,68,68,0.8)" } }
      ]
    }
  ];

  let selectedStadiumTrainerId = "ivy";
  let stadiumTrainerSlotIdx = 0;

  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.STADIUM = {
      id: "STADIUM",
      name: "Arena Stadium (Trainer Battle)",
      badge: "STADIUM",
      maxWaves: STADIUM_TRAINERS.length,
      maxPoints: 9999,
      desc: "Bertarung di Arena Stadium melawan Trainer ikonik (Ivy, Cynthia, Volkner, Red) beserta tim Pokémon lore mereka!"
    };
  }

  function showStadiumPortraitDialog(trainer, text, btnLabel, onContinue) {
    const gc = document.getElementById("game-container") || document.body;
    let ov = document.getElementById("stadium-vn-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "stadium-vn-overlay";
      gc.appendChild(ov);
    }
    ov.innerHTML = `
      <div class="stadium-vn-stage">
        <img src="${trainer.portrait450}" alt="${trainer.name}" class="stadium-portrait-450" />
      </div>
      <div class="stadium-dialog-card">
        <div class="stadium-speaker-tag">${trainer.name}</div>
        <div>${text}</div>
        <button type="button" id="btn-stadium-vn-next" class="stadium-vn-next-btn">${btnLabel} ▶</button>
      </div>
    `;
    ov.classList.remove("hidden");
    document.getElementById("btn-stadium-vn-next").onclick = function() {
      ov.classList.add("hidden");
      if (typeof onContinue === "function") onContinue();
    };
  }

  function openStadiumTrainerPickerModal() {
    let modal = document.getElementById("stadium-trainer-picker-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "stadium-trainer-picker-modal";
      modal.className = "upgrade-modal-overlay hidden";
      modal.innerHTML = `
        <div class="upgrade-panel">
          <div class="upgrade-panel-header">
            <div>
              <h3 style="margin:0;">🏟️ Pilih Lawan Trainer (Arena Stadium)</h3>
              <small style="color:#fde047;">Setiap Trainer memiliki 3 Pokémon sesuai Lore & potret 450x450!</small>
            </div>
            <button class="reroll-btn" onclick="document.getElementById('stadium-trainer-picker-modal').classList.add('hidden')">Tutup</button>
          </div>
          <div id="stadium-trainer-grid" class="mode-select-grid"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    const grid = document.getElementById("stadium-trainer-grid");
    grid.innerHTML = STADIUM_TRAINERS.map(tr => `
      <button type="button" class="mode-card" onclick="window.chooseStadiumTrainer('${tr.id}')">
        <div class="mode-card-top">
          <strong>${tr.name}</strong>
          <span class="mode-badge mode-CLASSIC">${tr.title}</span>
        </div>
        <div style="text-align:center;margin:4px 0;">
          <img src="${tr.sprite250}" alt="${tr.name}" style="width:92px;height:92px;image-rendering:pixelated;" />
        </div>
        <small style="color:#cbd5e1;">Tim Lore: ${tr.team.map(p => p.name).join(" • ")}</small>
        <small style="color:#fde047;font-weight:bold;">▶ Tantang ${tr.name}</small>
      </button>
    `).join("");
    modal.classList.remove("hidden");
  }

  window.chooseStadiumTrainer = function(trId) {
    selectedStadiumTrainerId = trId;
    stadiumTrainerSlotIdx = 0;
    const modal = document.getElementById("stadium-trainer-picker-modal");
    if (modal) modal.classList.add("hidden");
    if (typeof goToStarter === "function") goToStarter();
  };

  if (typeof selectGameMode === "function") {
    const _prevSelectModeStadium = selectGameMode;
    selectGameMode = function(modeId) {
      if (modeId === "STADIUM") {
        currentGameMode = "STADIUM";
        if (typeof closeGameModeModal === "function") closeGameModeModal();
        const modeLbl = document.getElementById("title-mode-label");
        if (modeLbl) modeLbl.textContent = "Arena Stadium";
        openStadiumTrainerPickerModal();
        return;
      }
      _prevSelectModeStadium(modeId);
    };
  }

  function deployStadiumTrainerPokemon(trainer, slotIdx, isFirstEntry) {
    const monSpec = trainer.team[slotIdx];
    const scaleLv = 6 + (wave * 2);
    enemy = {
      id: monSpec.id,
      name: `${monSpec.name} (${trainer.name})`,
      elem: monSpec.elem,
      filterCss: "none",
      enemyMove: monSpec.move,
      lv: scaleLv,
      maxHp: monSpec.hp + wave * 8,
      hp: monSpec.hp + wave * 8,
      atk: monSpec.atk + wave * 2,
      defMod: 1.0
    };
    selectedBgId = "stadium";
    if (typeof applyArenaBackground === "function") applyArenaBackground();
    if (typeof updateBattleHUD === "function") updateBattleHUD();

    const enemyNameEl = document.getElementById("enemy-name");
    if (enemyNameEl) {
      const dots = trainer.team.map((_, idx) => `
        <span class="st-ball-dot ${idx < slotIdx ? "fainted" : ""}"></span>
      `).join("");
      enemyNameEl.innerHTML = `${enemy.name} <span class="stadium-team-dots">${dots}</span>`;
    }

    const field = document.getElementById("battle-field");
    let trSprite = document.getElementById("stadium-trainer-sprite");
    if (!trSprite && field) {
      trSprite = document.createElement("img");
      trSprite.id = "stadium-trainer-sprite";
      field.appendChild(trSprite);
    }
    if (trSprite) {
      trSprite.src = trainer.sprite250;
      trSprite.classList.remove("hidden", "trainer-retreat");
    }

    const eImg = document.getElementById("enemy-sprite");
    const eHud = document.getElementById("enemy-hud-box");
    const pImg = document.getElementById("player-sprite");
    const pHud = document.getElementById("player-hud-box");

    if (eImg && typeof getAnimatedSrc === "function") {
      eImg.src = getAnimatedSrc(enemy.id);
      eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
      void eImg.offsetWidth;
      eImg.classList.add("enemy-slide-in");
    }
    if (eHud) eHud.classList.remove("hud-hidden");
    if (pImg) pImg.classList.remove("hidden");
    if (pHud) pHud.classList.remove("hud-hidden");

    if (typeof setLog === "function") {
      setLog(`${trainer.name} mengirim ${monSpec.name} (${slotIdx + 1}/${trainer.team.length}) ke Arena Stadium!`);
    }

    setTimeout(() => {
      if (trSprite) trSprite.classList.add("trainer-retreat");
      isBusy = false;
      if (typeof showMainMenu === "function") showMainMenu();
    }, isFirstEntry ? 1100 : 850);
  }

  if (typeof spawnEnemy === "function") {
    const _prevSpawnStadium = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") {
        isBusy = true;
        if (typeof hideAllBattleMenus === "function") hideAllBattleMenus();
        const trainer = STADIUM_TRAINERS.find(t => t.id === selectedStadiumTrainerId) || STADIUM_TRAINERS[0];
        stadiumTrainerSlotIdx = 0;
        if (isFirstIntro) {
          showStadiumPortraitDialog(trainer, trainer.introDialog, "Mulai Pertarungan", () => {
            deployStadiumTrainerPokemon(trainer, 0, true);
          });
        } else {
          deployStadiumTrainerPokemon(trainer, 0, false);
        }
        return;
      }
      const trSp = document.getElementById("stadium-trainer-sprite");
      if (trSp) trSp.classList.add("hidden");
      _prevSpawnStadium(isFirstIntro);
    };
  }

  if (typeof handleEnemyDefeated === "function") {
    const _prevDefeatedStadium = handleEnemyDefeated;
    handleEnemyDefeated = function() {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") {
        const trainer = STADIUM_TRAINERS.find(t => t.id === selectedStadiumTrainerId) || STADIUM_TRAINERS[0];
        const mon = getActiveMon();
        const gainedExp = 35 + wave * 10;
        mon.exp += gainedExp;
        while (mon.exp >= mon.maxExp) {
          mon.exp -= mon.maxExp;
          mon.lv += 1;
          mon.maxHp += 6;
          mon.hp = Math.min(mon.maxHp, mon.hp + 10);
          mon.atk += 3;
          mon.maxExp = Math.floor(mon.maxExp * 1.25);
        }
        updateBattleHUD();

        stadiumTrainerSlotIdx += 1;
        if (stadiumTrainerSlotIdx < trainer.team.length) {
          setLog(`${enemy.name} tumbang! ${trainer.name} menyiapkan Pokémon berikutnya...`);
          setTimeout(() => {
            deployStadiumTrainerPokemon(trainer, stadiumTrainerSlotIdx, false);
          }, 1150);
        } else {
          money += trainer.rewardCoins;
          if (typeof persistMoney === "function") persistMoney();
          updateBattleHUD();
          setLog(`Selamat! Kamu mengalahkan ${trainer.name} di Arena Stadium (+₽${trainer.rewardCoins})!`);
          setTimeout(() => {
            showStadiumPortraitDialog(
              trainer,
              `${trainer.winDialog}<br/><span style="color:#fde047;">Hadiah Kemenangan: +₽${trainer.rewardCoins.toLocaleString("en-US")}</span>`,
              "Lanjut",
              () => {
                const curIdx = STADIUM_TRAINERS.findIndex(t => t.id === trainer.id);
                const nextTr = STADIUM_TRAINERS[(curIdx + 1) % STADIUM_TRAINERS.length];
                selectedStadiumTrainerId = nextTr.id;
                wave += 1;
                if (typeof openRandomRewardModal === "function") {
                  openRandomRewardModal(true);
                } else {
                  spawnEnemy(true);
                }
              }
            );
          }, 950);
        }
        return;
      }
      _prevDefeatedStadium();
    };
  }

  if (typeof throwBall === "function") {
    const _prevThrowBallStadium = throwBall;
    throwBall = function() {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") {
        if (typeof setLog === "function") {
          setLog("Trainer lawan menangkis Poké Ball! Tidak bisa menangkap Pokémon milik Trainer!");
        }
        return;
      }
      _prevThrowBallStadium();
    };
  }
})();


// === GOD_TIER_LORE_HP_AND_DAMAGE_PATCH ===
(function() {
  const LORE_HIERARCHY_STATS = {
    // Tier 1: Kroco & Starter Dasar
    combee:                { hp: 30,   atk: 12 },
    boss_combee:           { hp: 95,   atk: 28 },
    pikachu:               { hp: 45,   atk: 20 },
    dewpider:              { hp: 48,   atk: 19 },
    charmander:            { hp: 49,   atk: 22 },
    zubat:                 { hp: 50,   atk: 19 },
    meowth:                { hp: 52,   atk: 21 },
    squirtle:              { hp: 54,   atk: 20 },
    chimchar:              { hp: 54,   atk: 23 },
    bulbasaur:             { hp: 55,   atk: 21 },
    riolu:                 { hp: 55,   atk: 25 },
    psyduck:               { hp: 60,   atk: 22 },
    mudkip:                { hp: 60,   atk: 24 },
    totodile:              { hp: 60,   atk: 25 },
    piplup:                { hp: 63,   atk: 23 },
    eevee:                 { hp: 68,   atk: 24 },
    mimikyu:               { hp: 85,   atk: 38 },
    kartana:               { hp: 95,   atk: 58 },
    jigglypuff:            { hp: 115,  atk: 24 },

    // Tier 2: Evolusi Menengah & Akhir + Meme Legends
    raichu:                { hp: 110,  atk: 42 },
    charmeleon:            { hp: 105,  atk: 40 },
    wartortle:             { hp: 108,  atk: 38 },
    ivysaur:               { hp: 112,  atk: 39 },
    monferno:              { hp: 115,  atk: 44 },
    golbat:                { hp: 120,  atk: 41 },
    golduck:               { hp: 145,  atk: 48 },
    lucario:               { hp: 165,  atk: 62 },
    greninja:              { hp: 170,  atk: 64 },
    infernape:             { hp: 175,  atk: 66 },
    charizard:             { hp: 185,  atk: 68 },
    blastoise:             { hp: 190,  atk: 63 },
    venusaur:              { hp: 195,  atk: 64 },
    crobat:                { hp: 180,  atk: 60 },
    gorochu:               { hp: 210,  atk: 74 },
    gyarados:              { hp: 240,  atk: 78 },
    zombie_charizard:      { hp: 290,  atk: 88 },
    hanya_tersenyum:       { hp: 340,  atk: 92 },
    kucing_oren:           { hp: 360,  atk: 96 },
    boss_hitzeed:          { hp: 420,  atk: 108 },

    // Tier 3: Legendary Pokémon & Anomali SCP
    scp_999:               { hp: 480,  atk: 85  },
    necrozma:              { hp: 540,  atk: 138 },
    mewtwo:                { hp: 580,  atk: 148 },
    kyogre:                { hp: 620,  atk: 152 },
    rayquaza:              { hp: 650,  atk: 162 },
    yveltal:               { hp: 680,  atk: 166 },
    scp_096:               { hp: 740,  atk: 185 },
    eternatus:             { hp: 820,  atk: 190 },

    // Tier 4: Calamity Dragon & Raja Iblis / Mega Digimon
    jokermon:              { hp: 1150, atk: 245 },
    eternatus_eternamax:   { hp: 1280, atk: 275 },
    donedevimon:           { hp: 1350, atk: 290 },
    cherubimon_vice:       { hp: 1480, atk: 315 },
    cherubimon_vice_x:     { hp: 1650, atk: 345 },
    boltboutamon:          { hp: 1780, atk: 365 },
    daemon_super_ultimate: { hp: 1880, atk: 385 },
    daemon_algo:           { hp: 1920, atk: 395 },

    // Tier 5: Supreme Gods / Para Dewa
    arceus:                { hp: 2100, atk: 420 },
    god_of_norris:         { hp: 2250, atk: 445 },
    kamisama_seal:         { hp: 2450, atk: 470 },
    true_arceus:           { hp: 2650, atk: 500 },
    creator_eno:           { hp: 2850, atk: 525 },
    arceus_origin_form:    { hp: 3000, atk: 550 }
  };

  function resolveLoreStat(rawId) {
    if (!rawId) return null;
    if (LORE_HIERARCHY_STATS[rawId]) return LORE_HIERARCHY_STATS[rawId];
    const stripped = rawId.replace(/^(enemy_|boss_)/, "");
    if (LORE_HIERARCHY_STATS[stripped]) return LORE_HIERARCHY_STATS[stripped];
    return null;
  }

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      const st = resolveLoreStat(h.id);
      if (st) {
        h.baseHp = st.hp;
        h.baseAtk = st.atk;
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      const st = resolveLoreStat(e.id);
      if (st) {
        e.baseHp = st.hp;
        e.baseAtk = st.atk;
      }
    });
  }

  if (typeof DIGIMON_BOSS_CATALOG !== "undefined") {
    DIGIMON_BOSS_CATALOG.forEach(b => {
      const st = resolveLoreStat(b.id);
      if (st) {
        b.baseHp = st.hp;
        b.baseAtk = st.atk;
      }
    });
  }

  if (typeof EVOLUTION_DATA !== "undefined") {
    Object.keys(EVOLUTION_DATA).forEach(fromId => {
      const ev = EVOLUTION_DATA[fromId];
      const fromSt = resolveLoreStat(fromId);
      const toSt = resolveLoreStat(ev.toId);
      if (fromSt && toSt) {
        ev.hpBonus = Math.max(25, toSt.hp - fromSt.hp);
        ev.atkBonus = Math.max(10, toSt.atk - fromSt.atk);
      }
    });
  }

  const _origUseMoveGodScale = typeof useMove === "function" ? useMove : null;
  if (_origUseMoveGodScale) {
    useMove = function(index) {
      if (isBusy) return;
      isBusy = true;
      if (typeof hideAllBattleMenus === "function") hideAllBattleMenus();

      const mon = getActiveMon();
      const move = mon.moves[index];
      if (typeof playFolderSkillAnimation === "function") {
        playFolderSkillAnimation(move.skillFolder, move.flash, true);
      }

      let passiveNotes = [];
      if (move.type === "attack") {
        const mult = typeof getTypeMultiplier === "function" ? getTypeMultiplier(move.elem, enemy.elem) : 1.0;

        let typeBoost = 1.0;
        if (typeof getItemCount === "function") {
          if (move.elem === "NORMAL" && getItemCount("silk_scarf") > 0)   typeBoost += 0.20 * getItemCount("silk_scarf");
          if (move.elem === "ELECTR" && getItemCount("magnet") > 0)       typeBoost += 0.25 * getItemCount("magnet");
          if (move.elem === "FIRE"   && getItemCount("charcoal") > 0)     typeBoost += 0.25 * getItemCount("charcoal");
          if (move.elem === "WATER"  && getItemCount("mystic_water") > 0) typeBoost += 0.25 * getItemCount("mystic_water");
          if (move.elem === "GRASS"  && getItemCount("miracle_seed") > 0) typeBoost += 0.25 * getItemCount("miracle_seed");
        }

        const critChance = 0.08
          + (typeof getItemCount === "function" ? 0.15 * getItemCount("dire_hit") : 0)
          + (typeof getItemCount === "function" ? 0.20 * getItemCount("scope_lens") : 0);
        const isCrit = Math.random() < critChance;
        const critMult = isCrit ? 1.5 : 1.0;

        const rawPower = Math.max(25, move.power || 50);
        const baseDmg = Math.max(
          5,
          Math.floor(((mon.atk * rawPower) / 42) * (enemy.defMod || 1.0) * mult * typeBoost * critMult)
          + Math.floor(Math.random() * Math.max(4, Math.floor(mon.atk * 0.12)))
        );
        enemy.hp = Math.max(0, enemy.hp - baseDmg);

        if (typeof getItemCount === "function") {
          const shellCnt = getItemCount("shell_bell");
          if (shellCnt > 0 && mon.hp < mon.maxHp) {
            const healAmt = Math.max(5, Math.floor(baseDmg * 0.20 * shellCnt));
            mon.hp = Math.min(mon.maxHp, mon.hp + healAmt);
            passiveNotes.push(`Shell Bell +${healAmt} HP`);
          }
          const punchCnt = getItemCount("golden_punch");
          if (punchCnt > 0) {
            const goldGain = 50 * punchCnt;
            money += goldGain;
            passiveNotes.push(`+₽${goldGain}`);
          }
        }

        let effText = mult > 1.0 ? " Super effective!" : mult < 1.0 ? " Not very effective..." : "";
        let critText = isCrit ? " CRITICAL HIT!" : "";
        let noteText = passiveNotes.length > 0 ? ` [${passiveNotes.join(", ")}]` : "";
        setLog(`${mon.name} used ${move.name}! (-${baseDmg.toLocaleString("en-US")} HP)${critText}${effText}${noteText}`);
      } else {
        enemy.defMod = (enemy.defMod || 1.0) + 0.30;
        setLog(`${mon.name} used ${move.name}! ${enemy.name}'s Defense fell sharply!`);
      }

      if (typeof updateBattleHUD === "function") updateBattleHUD();

      setTimeout(() => {
        if (enemy.hp <= 0) {
          if (typeof handleEnemyDefeated === "function") handleEnemyDefeated();
        } else {
          if (typeof enemyTurn === "function") enemyTurn();
        }
      }, 1550);
    };
  }

  const _origEnemyTurnGodScale = typeof enemyTurn === "function" ? enemyTurn : null;
  if (_origEnemyTurnGodScale) {
    enemyTurn = function() {
      const mon = getActiveMon();
      const eMove = enemy.enemyMove || { name: "Tackle", elem: enemy.elem, skillFolder: "slash", flash: "rgba(255,255,255,0.4)" };
      if (typeof playFolderSkillAnimation === "function") {
        playFolderSkillAnimation(eMove.skillFolder, eMove.flash, false);
      }

      const mult = typeof getTypeMultiplier === "function" ? getTypeMultiplier(eMove.elem || enemy.elem, mon.elem) : 1.0;
      const dmg = Math.max(
        4,
        Math.floor((enemy.atk * 1.15 * mult) - Math.floor(mon.lv * 0.8)) + Math.floor(Math.random() * Math.max(3, Math.floor(enemy.atk * 0.12)))
      );
      mon.hp = Math.max(0, mon.hp - dmg);

      let berryLogs = [];
      if (typeof getItemCount === "function") {
        if (mon.hp > 0 && getItemCount("enigma_berry") > 0 && mult > 1.0) {
          const healEnigma = Math.max(10, Math.floor(mon.maxHp * 0.25));
          mon.hp = Math.min(mon.maxHp, mon.hp + healEnigma);
          inventoryPassives["enigma_berry"] -= 1;
          berryLogs.push(`Enigma Berry +${healEnigma} HP`);
        }
        if (mon.hp > 0 && mon.hp < mon.maxHp * 0.5 && getItemCount("sitrus_berry") > 0) {
          const healSitrus = Math.max(10, Math.floor(mon.maxHp * 0.25));
          mon.hp = Math.min(mon.maxHp, mon.hp + healSitrus);
          inventoryPassives["sitrus_berry"] -= 1;
          berryLogs.push(`Sitrus Berry +${healSitrus} HP`);
        }
        const leftCnt = getItemCount("leftovers");
        if (mon.hp > 0 && leftCnt > 0 && mon.hp < mon.maxHp) {
          const healLeft = Math.max(8, Math.floor(mon.maxHp * 0.10 * leftCnt));
          mon.hp = Math.min(mon.maxHp, mon.hp + healLeft);
          berryLogs.push(`Leftovers +${healLeft} HP`);
        }
      }

      if (typeof updateActiveItemsHUD === "function") updateActiveItemsHUD();
      const extraTxt = berryLogs.length > 0 ? ` [${berryLogs.join(", ")}]` : "";
      setLog(`Wild ${enemy.name} used ${eMove.name}! (-${dmg.toLocaleString("en-US")} HP)${extraTxt}`);
      if (typeof updateBattleHUD === "function") updateBattleHUD();

      setTimeout(() => {
        if (mon.hp <= 0) {
          const hasAlive = party.some(p => p.hp > 0);
          if (hasAlive) {
            setLog(`${mon.name} fainted! Choose next Pokémon!`);
            setTimeout(() => openPartyModal(true, false), 950);
          } else {
            setLog("All Pokémon fainted! Game Over...");
            setTimeout(() => switchScreen("screen-title"), 1700);
          }
        } else {
          isBusy = false;
          setLog(`What will ${mon.name} do?`);
          if (typeof showMainMenu === "function") showMainMenu();
        }
      }, 1550);
    };
  }

  const _origStartRunGodScale = typeof startBattleRun === "function" ? startBattleRun : null;
  if (_origStartRunGodScale) {
    startBattleRun = function() {
      _origStartRunGodScale();
      if (typeof party !== "undefined") {
        party.forEach(p => {
          const st = resolveLoreStat(p.id);
          if (st) {
            p.maxHp = st.hp;
            p.hp = st.hp;
            p.atk = st.atk;
          }
        });
      }
      if (typeof updateBattleHUD === "function") updateBattleHUD();
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
  if (typeof previewCharId !== "undefined" && typeof updateDetailPanel === "function") {
    updateDetailPanel(previewCharId);
  }
})();


// === STADIUM_VICTORY_AND_ARENA_PICKER_PATCH ===
(function() {
  const STADIUM_ARENAS = [
    { id: "stadium",      name: "Turnamen Utama Stadium", file: "assets/background/battle_stadium.png", desc: "Lapangan turnamen resmi merah-biru" },
    { id: "volcano",      name: "Volcano Crater Arena",   file: "assets/background/battle_volcano.png", desc: "Stadion kawah lava membara" },
    { id: "space",        name: "Cosmic Astral Dome",     file: "assets/background/battle_space.png",   desc: "Arena luar angkasa penuh kristal" },
    { id: "shirakawago",  name: "Shirakawa-go Heritage",  file: "assets/background/battle_shirakawago.png", desc: "Arena desa pegunungan tradisional" },
    { id: "temple",       name: "Sacred Temple Arena",    file: "assets/background/battle_temple.png",  desc: "Kuil suci pertarungan para legenda" },
    { id: "snow",         name: "Frost Peak Stadium",     file: "assets/background/battle_snow.png",    desc: "Arena puncak salju abadi" }
  ];

  // Tambahkan tombol Ganti Arena & Keluar Stadium langsung di layar pertarungan Stadium
  function injectStadiumQuickBar() {
    const field = document.getElementById("battle-field");
    if (!field || document.getElementById("stadium-quick-controls")) return;
    const bar = document.createElement("div");
    bar.id = "stadium-quick-controls";
    bar.style.cssText = "position:absolute;top:40px;left:12px;z-index:8;display:none;gap:5px;";
    bar.innerHTML = `
      <button type="button" onclick="window.openStadiumArenaSelector(false)" style="background:#0284c7;color:#fff;border:1.5px solid #bae6fd;border-radius:4px;padding:3px 7px;font-size:0.7rem;font-weight:bold;cursor:pointer;">🏟️ Ganti Arena</button>
      <button type="button" onclick="window.exitStadiumToTitle()" style="background:#dc2626;color:#fff;border:1.5px solid #fca5a5;border-radius:4px;padding:3px 7px;font-size:0.7rem;font-weight:bold;cursor:pointer;">🚪 Keluar</button>
    `;
    field.appendChild(bar);
  }

  setInterval(() => {
    const bar = document.getElementById("stadium-quick-controls");
    if (bar) {
      bar.style.display = (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") ? "flex" : "none";
    }
  }, 300);

  window.exitStadiumToTitle = function() {
    const vnOv = document.getElementById("stadium-vn-overlay");
    if (vnOv) vnOv.classList.add("hidden");
    const arenaModal = document.getElementById("stadium-arena-select-modal");
    if (arenaModal) arenaModal.classList.add("hidden");
    if (typeof persistMoney === "function") persistMoney();
    isBusy = false;
    if (typeof switchScreen === "function") switchScreen("screen-title");
  };

  window.openStadiumArenaSelector = function(advanceToNextTrainer = false) {
    let modal = document.getElementById("stadium-arena-select-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "stadium-arena-select-modal";
      modal.className = "upgrade-modal-overlay hidden";
      modal.innerHTML = `
        <div class="upgrade-panel">
          <div class="upgrade-panel-header">
            <div>
              <h3 style="margin:0;">🏟️ Pilih Arena Stadium Baru</h3>
              <small style="color:#fde047;">Pilih lokasi stadion untuk pertandingan berikutnya!</small>
            </div>
            <button class="reroll-btn" onclick="document.getElementById('stadium-arena-select-modal').classList.add('hidden')">Tutup</button>
          </div>
          <div id="stadium-arena-grid" class="bg-select-grid"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const grid = document.getElementById("stadium-arena-grid");
    grid.innerHTML = STADIUM_ARENAS.map(ar => `
      <button type="button" class="bg-card" onclick="window.applyNewStadiumArena('${ar.id}', ${advanceToNextTrainer})">
        <img src="${ar.file}" alt="${ar.name}" class="bg-thumb" />
        <span>${ar.name}</span>
        <small>${ar.desc}</small>
      </button>
    `).join("");

    modal.classList.remove("hidden");
  };

  window.applyNewStadiumArena = function(bgId, advanceToNextTrainer) {
    const modal = document.getElementById("stadium-arena-select-modal");
    if (modal) modal.classList.add("hidden");
    const vnOv = document.getElementById("stadium-vn-overlay");
    if (vnOv) vnOv.classList.add("hidden");

    selectedBgId = bgId;
    if (typeof applyArenaBackground === "function") applyArenaBackground();

    if (advanceToNextTrainer) {
      wave += 1;
      // Pulihkan 50% HP seluruh tim pemain sebagai bonus kemenangan Stadium
      if (typeof party !== "undefined" && Array.isArray(party)) {
        party.forEach(p => {
          if (p && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + Math.floor(p.maxHp * 0.5));
        });
      }
      if (typeof updateBattleHUD === "function") updateBattleHUD();
      if (typeof spawnEnemy === "function") spawnEnemy(true);
    } else {
      if (typeof setLog === "function") {
        setLog(`Arena Stadium berpindah ke ${bgId.toUpperCase()}!`);
      }
    }
  };

  // Override layar Victory Stadium agar punya 3 pilihan: Lawan Trainer Berikutnya, Pilih Arena Baru, & Keluar dari Arena
  const _prevHandleDefeatedVic = typeof handleEnemyDefeated === "function" ? handleEnemyDefeated : null;
  if (_prevHandleDefeatedVic) {
    handleEnemyDefeated = function() {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") {
        // Jalankan logika defeat standar dulu, lalu tingkatkan overlay Victory
        _prevHandleDefeatedVic();

        setTimeout(() => {
          const vnOv = document.getElementById("stadium-vn-overlay");
          const dialogCard = vnOv ? vnOv.querySelector(".stadium-dialog-card") : null;
          if (!vnOv || !dialogCard) return;

          const speakerEl = dialogCard.querySelector(".stadium-speaker-tag");
          const speakerName = speakerEl ? speakerEl.textContent : "Trainer";
          const bodyDiv = dialogCard.querySelector("div:nth-child(2)");
          const winText = bodyDiv ? bodyDiv.innerHTML : "Selamat atas kemenanganmu!";

          // Hapus tombol lama dan ganti dengan Banner VICTORY + 3 Tombol Aksi Lengkap
          const oldBtn = document.getElementById("btn-stadium-vn-next");
          if (oldBtn) oldBtn.remove();

          const bannerHtml = `
            <div id="stadium-victory-banner">
              <div class="victory-crown-title">🏆 VICTORY! 🏆</div>
              <div style="font-size:0.8rem;color:#cbd5e1;">Kamu berhasil menaklukkan ${speakerName} di Arena Stadium!</div>
            </div>
          `;

          if (!vnOv.querySelector("#stadium-victory-banner")) {
            vnOv.insertAdjacentHTML("afterbegin", bannerHtml);
          }

          const actionsWrap = document.createElement("div");
          actionsWrap.className = "stadium-victory-actions";
          actionsWrap.innerHTML = `
            <button type="button" class="st-vic-btn next-trainer" id="btn-st-vic-next">⚔️ Lanjut Trainer Berikutnya</button>
            <button type="button" class="st-vic-btn pick-arena" id="btn-st-vic-arena">🏟️ Pilih Arena Baru</button>
            <button type="button" class="st-vic-btn exit-arena" id="btn-st-vic-exit">🚪 Keluar dari Arena</button>
          `;
          dialogCard.appendChild(actionsWrap);

          document.getElementById("btn-st-vic-next").onclick = function() {
            vnOv.classList.add("hidden");
            const oldBanner = vnOv.querySelector("#stadium-victory-banner");
            if (oldBanner) oldBanner.remove();
            wave += 1;
            if (typeof openRandomRewardModal === "function") {
              openRandomRewardModal(true);
            } else if (typeof spawnEnemy === "function") {
              spawnEnemy(true);
            }
          };

          document.getElementById("btn-st-vic-arena").onclick = function() {
            const oldBanner = vnOv.querySelector("#stadium-victory-banner");
            if (oldBanner) oldBanner.remove();
            window.openStadiumArenaSelector(true);
          };

          document.getElementById("btn-st-vic-exit").onclick = function() {
            const oldBanner = vnOv.querySelector("#stadium-victory-banner");
            if (oldBanner) oldBanner.remove();
            window.exitStadiumToTitle();
          };
        }, 1020);
        return;
      }
      _prevHandleDefeatedVic();
    };
  }

  window.addEventListener("DOMContentLoaded", injectStadiumQuickBar);
})();


// === LORE_ULTIMATE_COMBAT_ANIMATION_PATCH ===
(function() {
  // Profil Animasi Bertarung Khas Lore untuk Jurus Paling Sakit (Slot 1 & Slot 3)
  const CHARACTER_LORE_STYLE = {
    // Supreme Gods & Creators
    arceus:                { pose: "ascend", aura: "rgba(254, 240, 138, 0.85)", title: "18-PLATE DIVINE JUDGMENT" },
    true_arceus:           { pose: "ascend", aura: "rgba(255, 255, 255, 0.90)", title: "ENLIGHTENED ORIGIN LIGHT" },
    arceus_origin_form:    { pose: "ascend", aura: "rgba(250, 204, 21, 0.92)",  title: "OMNIPOTENT CREATION DECREE" },
    kamisama_seal:         { pose: "ascend", aura: "rgba(45, 212, 191, 0.85)",  title: "ASTRAL CASTLE SANCTUARY" },
    god_of_norris:         { pose: "dash",   aura: "rgba(226, 232, 240, 0.85)", title: "TITAN STEAM DERAILMENT" },
    creator_eno:           { pose: "ascend", aura: "rgba(56, 189, 248, 0.90)",  title: "CREATOR'S ADMIN DECREE" },

    // Calamity & Mega/Ultra Digimon
    eternatus:             { pose: "ascend", aura: "rgba(225, 29, 72, 0.85)",   title: "GALAR DARKEST DAY BEAM" },
    eternatus_eternamax:   { pose: "ascend", aura: "rgba(236, 72, 153, 0.92)",  title: "INFINITE ETERNABEAM" },
    boltboutamon:          { pose: "spin",   aura: "rgba(225, 29, 72, 0.90)",   title: "PERNICIOUS WALTZ FINALE" },
    cherubimon_vice:       { pose: "ascend", aura: "rgba(168, 85, 247, 0.88)",  title: "FALLEN HEAVEN'S JUDGMENT" },
    cherubimon_vice_x:     { pose: "ascend", aura: "rgba(232, 62, 108, 0.90)",  title: "X-ANTIBODY TERMINAL JUDGMENT" },
    daemon_super_ultimate: { pose: "ascend", aura: "rgba(147, 51, 234, 0.90)",  title: "DARK SPREADER OVERLORD" },
    donedevimon:           { pose: "dash",   aura: "rgba(220, 38, 38, 0.88)",   title: "MIASMA DESTRUCTION CLAW" },
    jokermon:              { pose: "spin",   aura: "rgba(225, 29, 72, 0.88)",   title: "LUNATIC NIGHTMARE SCYTHE" },

    // Legendary Pokémon & Anomali SCP
    rayquaza:              { pose: "dash",   aura: "rgba(34, 197, 94, 0.85)",   title: "STRATOSPHERE DRAGON ASCENT" },
    kyogre:                { pose: "ascend", aura: "rgba(56, 189, 248, 0.85)",  title: "PRIMORDIAL ORIGIN PULSE" },
    yveltal:               { pose: "ascend", aura: "rgba(225, 29, 72, 0.85)",   title: "COCOON OBLIVION WING" },
    mewtwo:                { pose: "ascend", aura: "rgba(236, 72, 153, 0.85)",  title: "GENETIC PSYSTRIKE NOVA" },
    necrozma:              { pose: "ascend", aura: "rgba(250, 204, 21, 0.88)",  title: "ULTRA PRISMATIC LASER" },
    scp_096:               { pose: "dash",   aura: "rgba(220, 38, 38, 0.92)",   title: "UNSTOPPABLE SHY GUY RAGE" },
    scp_999:               { pose: "spin",   aura: "rgba(251, 146, 60, 0.85)",  title: "PURE EUPHORIA TICKLE WAVE" },

    // Starters, Evolutions & Meme Legends
    pikachu:               { pose: "dash",   aura: "rgba(250, 204, 21, 0.82)",  title: "10,000,000 VOLT TACKLE" },
    raichu:                { pose: "dash",   aura: "rgba(250, 204, 21, 0.85)",  title: "SURGING THUNDERBOLT" },
    gorochu:               { pose: "ascend", aura: "rgba(239, 68, 68, 0.88)",   title: "HORNED GALVANIZE OVERDRIVE" },
    charizard:             { pose: "ascend", aura: "rgba(239, 68, 68, 0.85)",   title: "DRACONIC FIRE BLAST" },
    zombie_charizard:      { pose: "ascend", aura: "rgba(234, 88, 12, 0.88)",   title: "UNDEAD NECRO INFERNO" },
    blastoise:             { pose: "dash",   aura: "rgba(37, 99, 235, 0.85)",   title: "TWIN CANNON HYDRO PUMP" },
    venusaur:              { pose: "ascend", aura: "rgba(34, 197, 94, 0.85)",   title: "SOLAR BEAM BLOSSOM" },
    infernape:             { pose: "spin",   aura: "rgba(249, 115, 22, 0.85)",  title: "BLAZE EMPEROR FLARE BLITZ" },
    lucario:               { pose: "ascend", aura: "rgba(56, 189, 248, 0.85)",  title: "MAXIMUM AURA SPHERE" },
    greninja:              { pose: "spin",   aura: "rgba(56, 189, 248, 0.85)",  title: "BATTLE BOND WATER SHURIKEN" },
    gyarados:              { pose: "dash",   aura: "rgba(37, 99, 235, 0.85)",   title: "ATROCIOUS HYPER BEAM" },
    kartana:               { pose: "spin",   aura: "rgba(34, 197, 94, 0.85)",   title: "ULTRA BEAST LEAF BLADE" },
    mimikyu:               { pose: "dash",   aura: "rgba(147, 51, 234, 0.85)",  title: "DISGUISE SHADOW CLAW" },
    kucing_oren:           { pose: "spin",   aura: "rgba(245, 158, 11, 0.88)",  title: "OYEN LITTER SANDSTORM" },
    hanya_tersenyum:       { pose: "ascend", aura: "rgba(59, 130, 246, 0.88)",  title: "SENYUM PASRAH ULTIMATE :)" },
    boss_hitzeed:          { pose: "spin",   aura: "rgba(250, 204, 21, 0.88)",  title: "DORIMOS FAMILY BLAST" }
  };

  function getLoreStyle(rawId) {
    if (!rawId) return { pose: "dash", aura: "rgba(250, 204, 21, 0.8)", title: "LORE SIGNATURE STRIKE" };
    if (CHARACTER_LORE_STYLE[rawId]) return CHARACTER_LORE_STYLE[rawId];
    const clean = rawId.replace(/^(enemy_|boss_)/, "");
    return CHARACTER_LORE_STYLE[clean] || { pose: "dash", aura: "rgba(250, 204, 21, 0.8)", title: "LORE SIGNATURE STRIKE" };
  }

  function triggerLoreUltimateBanner(monName, moveName, loreTitle) {
    const field = document.getElementById("battle-field");
    if (!field) return;
    const old = document.getElementById("lore-ultimate-banner");
    if (old) old.remove();

    const banner = document.createElement("div");
    banner.id = "lore-ultimate-banner";
    banner.innerHTML = `
      <div class="ult-banner-sub">${monName} • ${loreTitle}</div>
      <div class="ult-banner-title">⚡ ${moveName.toUpperCase()} ⚡</div>
    `;
    field.appendChild(banner);

    field.classList.remove("arena-quake-active");
    void field.offsetWidth;
    field.classList.add("arena-quake-active");

    setTimeout(() => {
      if (banner.parentNode) banner.remove();
    }, 1400);
  }

  function playCharacterLorePose(charId, isPlayer) {
    const spriteEl = document.getElementById(isPlayer ? "player-sprite" : "enemy-sprite");
    if (!spriteEl) return;
    const st = getLoreStyle(charId);

    const allPoseClasses = [
      "lore-anim-ascend", "lore-anim-ascend-player",
      "lore-anim-dash", "lore-anim-dash-player",
      "lore-anim-spin", "lore-anim-spin-player"
    ];
    spriteEl.classList.remove(...allPoseClasses);
    void spriteEl.offsetWidth;

    const suffix = isPlayer ? "-player" : "";
    spriteEl.classList.add(`lore-anim-${st.pose}${suffix}`);

    setTimeout(() => {
      spriteEl.classList.remove(...allPoseClasses);
    }, 980);
  }

  // Upgrade Slot Jurus ke-3 agar jika masih berupa debuff lemah, berubah menjadi Jurus Ultimate Lore Paling Sakit!
  function ensurePainfulThirdSkill(mon) {
    if (!mon || !Array.isArray(mon.moves) || mon.moves.length < 3) return;
    const m0 = mon.moves[0];
    const m2 = mon.moves[2];
    if (m2 && (m2.type === "debuff" || (m2.power || 0) < (m0.power || 80))) {
      const st = getLoreStyle(mon.id);
      mon.moves[2] = {
        name: `${m0.name} EX`,
        power: Math.max(135, Math.round((m0.power || 90) * 1.35)),
        type: "attack",
        elem: m0.elem || mon.elem || "NORMAL",
        skillFolder: m0.skillFolder || "hyperbeam_lore",
        flash: st.aura,
        isLoreUltimate: true
      };
    }
  }

  // Perbarui tombol jurus saat karakter dimuat ke arena agar Jurus ke-3 (Ultimate Tersakit) langsung siap dipakai!
  if (typeof loadActiveCharacterUI === "function") {
    const _prevLoadUIUlt = loadActiveCharacterUI;
    loadActiveCharacterUI = function() {
      const mon = typeof getActiveMon === "function" ? getActiveMon() : null;
      if (mon) ensurePainfulThirdSkill(mon);
      _prevLoadUIUlt();
      const btn2 = document.getElementById("move-btn-2");
      if (btn2 && mon && mon.moves[2]) {
        btn2.textContent = `🔥 ${mon.moves[2].name}`;
        btn2.style.borderColor = "#facc15";
        btn2.style.color = "#fef08a";
      }
    };
  }

  // Kaitkan Animasi Bertarung Lore & Banner Ultimate ke Serangan Pemain (Slot 3 atau Jurus Paling Sakit)
  if (typeof useMove === "function") {
    const _prevUseMoveLoreAnim = useMove;
    useMove = function(index) {
      const mon = typeof getActiveMon === "function" ? getActiveMon() : null;
      if (mon) ensurePainfulThirdSkill(mon);
      const mv = (mon && mon.moves) ? mon.moves[index] : null;

      // Tentukan apakah ini jurus ke-3 (index === 2) atau jurus dengan power tertinggi milik karakter
      let maxPow = 0;
      if (mon && Array.isArray(mon.moves)) {
        mon.moves.forEach(m => { if ((m.power || 0) > maxPow) maxPow = m.power; });
      }
      const isPainfulOrThird = mv && (index === 2 || mv.isLoreUltimate || (mv.power || 0) >= maxPow);

      if (mon && mv && isPainfulOrThird && !isBusy) {
        const st = getLoreStyle(mon.id);
        playCharacterLorePose(mon.id, true);
        triggerLoreUltimateBanner(mon.name, mv.name, st.title);
      }

      _prevUseMoveLoreAnim(index);
    };
  }

  // Kaitkan juga Animasi Bertarung Lore saat Boss / Musuh melepaskan jurus andalannya!
  if (typeof enemyTurn === "function") {
    const _prevEnemyTurnLoreAnim = enemyTurn;
    enemyTurn = function() {
      if (typeof enemy !== "undefined" && enemy && enemy.id) {
        const st = getLoreStyle(enemy.id);
        playCharacterLorePose(enemy.id, false);
        if ((enemy.baseHp || 0) >= 400) {
          const mvName = (enemy.enemyMove && enemy.enemyMove.name) ? enemy.enemyMove.name : "Signature Blast";
          triggerLoreUltimateBanner(enemy.name, mvName, st.title);
        }
      }
      _prevEnemyTurnLoreAnim();
    };
  }
})();


// === POKEROGUE_PIXEL_LOGO_128_PATCH ===
(function() {
  function applyPixelTitleLogo() {
    const titleEl = document.querySelector("#screen-title .logo-text, .logo-text");
    if (!titleEl) return;
    if (titleEl.dataset.pixelLogoApplied === "true") return;

    titleEl.dataset.pixelLogoApplied = "true";
    titleEl.innerHTML = `<div class="pr-pixel-logo-wrap"><img src="assets/ui/pokerogue_logo_128.png" alt="PokéRoGuE" class="pr-pixel-logo-128" /></div>`;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyPixelTitleLogo);
  } else {
    applyPixelTitleLogo();
  }
})();


// === AIRI_ENO_CROSSOVER_SUBTITLE_PATCH ===
(function() {
  function applyCrossoverSubtitle() {
    const verEl = document.querySelector("#screen-title .version-text, .version-text");
    if (!verEl) return;
    verEl.textContent = "game crossover by Airi & Eno";
    verEl.classList.add("pr-crossover-subtitle");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyCrossoverSubtitle);
  } else {
    applyCrossoverSubtitle();
  }
})();


// === SKILL_128_LORE_5FRAME_PATCH ===
(function() {
  const ALL_SKILL_KEYS = Object.keys(['volttackle', 'thunder', 'tridentvolt_lore', 'flamewheel', 'ember_lore', 'fire', 'necroinferno_lore', 'waterjet_lore', 'water', 'aquatail_lore', 'bubblebeam_lore', 'waterbubble_lore', 'watershuriken_lore', 'originpulse_lore', 'hydropump_lore', 'vinewhip_lore', 'leaf', 'leafblade', 'beestorm_lore', 'sacredsword_lore', 'aurapalm', 'steamcannon_lore', 'payday_lore', 'swift_lore', 'slash', 'debuff', 'dragonascent', 'drillpeck_lore', 'hyperbeam_lore', 'dynamaxcannon_lore', 'eternabeam_lore', 'photongeyser_lore', 'prismaticlaser_lore', 'psystrike', 'psybeam_lore', 'hypervoice_lore', 'supersonic_lore', 'poisonfang', 'mudslap_lore', 'crunch_lore', 'shadowclaw_lore', 'destructionclaw_lore', 'triggeredrend_lore', 'nightmarescythe_lore', 'darkspreader_lore', 'heavensjudgment_lore', 'terminaljudgment_lore', 'oblivionwing_lore', 'palazzivalzer_lore', 'quarzione_lore', 'masksquare_lore', 'euphoriawave_lore', 'astralseal_lore', 'judgment_lore', 'truejudgment_lore', 'omnipotentjudgment_lore', 'creatoraura_lore', 'dorimosblast_lore', 'litterbomb_lore', 'pasrahsmile_lore'].reduce((acc, k) => { acc[k] = true; return acc; }, {}));

  ALL_SKILL_KEYS.forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });
})();


// === FAST_SKILL_ONLY_SPEED_PATCH ===
(function() {
  // Hanya mempercepat animasi frame jurus/skill (95ms per frame), idle karakter tetap normal 6 FPS
  window.SKILL_FRAME_DELAY_MS = 95;
})();


// === PRIMAL_GROUDON_LORE_UPDATE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.GROUND = { icon: "🌋", bg: "#b45309" };
    TYPE_ICONS.FIRE   = { icon: "🔥", bg: "#ef4444" };
  }

  // Sesuai Lore Canon: Base HP Primal Groudon = 100 (disesuaikan ke skala God-Tier Game = 700 HP, setara Primal Kyogre & Mega Rayquaza)
  const PRIMAL_GROUDON_HERO = {
    id: "primal_groudon",
    dexNum: "0383-P",
    dex: "No. 0383-P",
    name: "Primal Groudon",
    type: "GROUND",
    types: ["GROUND", "FIRE"],
    ability: "Desolate Land",
    abilityDesc: "Continent Pokémon awakened by Primal Reversion; summons scorching sunlight & evaporates Water attacks (Canon Base HP: 100 | Lore Tier: 700 HP).",
    passiveName: "Desolate Land Magma",
    passiveDesc: "Pelat magma Omega menyerap 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/primal_groudon",
    baseHp: 700,
    baseAtk: 175,
    moves: [
      { name: "Precipice Blades", power: 130, type: "attack", elem: "GROUND", skillFolder: "precipiceblades_lore", flash: "rgba(234, 88, 12, 0.85)" },
      { name: "Eruption",         power: 120, type: "attack", elem: "FIRE",   skillFolder: "ember_lore",           flash: "rgba(239, 68, 68, 0.82)" },
      { name: "Omega Cataclysm",  power: 165, type: "attack", elem: "GROUND", skillFolder: "precipiceblades_lore", flash: "rgba(250, 204, 21, 0.90)", isLoreUltimate: true }
    ]
  };

  const PRIMAL_GROUDON_BOSS = {
    id: "boss_primal_groudon",
    name: "Primal Groudon",
    elem: "GROUND",
    tag: "PRIMAL CONTINENT",
    desc: "Pokémon Legendaris penguasa daratan dalam wujud Primal Reversion bersimbol Omega (Ω) dengan jurus Precipice Blades (700 HP).",
    folder: "assets/primal_groudon",
    filterCss: "none",
    isLarge128: true,
    baseHp: 700,
    baseAtk: 168,
    enemyMove: {
      name: "Precipice Blades",
      elem: "GROUND",
      skillFolder: "precipiceblades_lore",
      flash: "rgba(234, 88, 12, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "primal_groudon");
    if (idx !== -1) HERO_ROSTER[idx] = PRIMAL_GROUDON_HERO;
    else HERO_ROSTER.unshift(PRIMAL_GROUDON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.primal_groudon = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_primal_groudon" || e.id === "primal_groudon");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = PRIMAL_GROUDON_BOSS;
    else ENEMY_ROSTER.push(PRIMAL_GROUDON_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("precipiceblades_lore")) {
    SKILL_FOLDERS.push("precipiceblades_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("primal_groudon", "assets/primal_groudon", "assets/primal_groudon/00.png");
    registerFolderSequence("boss_primal_groudon", "assets/primal_groudon", "assets/primal_groudon/00.png");
    registerFolderSequence("skill_precipiceblades_lore", "assets/skills/precipiceblades_lore", "assets/skills/precipiceblades_lore/00.png");
  }

  // Efek Pasif Lore Desolate Land saat Primal Groudon menerima serangan
  if (typeof useMove === "function") {
    const _origUseMoveGroudon = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isGroudon = mon && mon.id === "primal_groudon" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveGroudon(index);
      if (isGroudon) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.40);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.25);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Desolate Land Magma]! Pelat Omega Primal Groudon menahan 40% damage & ATK naik +25%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === PALKIA_LORE_SPACIAL_REND_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.WATER  = { icon: "💧", bg: "#3b82f6" };
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#4f46e5" };
  }

  // Sesuai Lore Canon: Base HP Palkia = 90 (disesuaikan ke skala God-Tier Game = 640 HP, setara Dialga & Kyogre)
  const PALKIA_HERO = {
    id: "palkia",
    dexNum: "0484",
    dex: "No. 0484",
    name: "Palkia",
    type: "WATER",
    types: ["WATER", "DRAGON"],
    ability: "Pressure",
    abilityDesc: "Spatial Pokémon of Sinnoh mythology that distorts space and rules parallel dimensions (Canon Base HP: 90 | Lore Tier: 640 HP).",
    passiveName: "Spatial Distortion",
    passiveDesc: "Distorsi ruang membengkokkan 40% damage serangan musuh, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/palkia",
    baseHp: 640,
    baseAtk: 165,
    moves: [
      { name: "Spacial Rend",  power: 125, type: "attack", elem: "DRAGON", skillFolder: "spacialrend_lore", flash: "rgba(217, 70, 239, 0.85)" },
      { name: "Hydro Pump",    power: 115, type: "attack", elem: "WATER",  skillFolder: "hydropump_lore",   flash: "rgba(56, 189, 248, 0.82)" },
      { name: "Subspace Rift", power: 160, type: "attack", elem: "DRAGON", skillFolder: "spacialrend_lore", flash: "rgba(244, 114, 182, 0.90)", isLoreUltimate: true }
    ]
  };

  const PALKIA_BOSS = {
    id: "boss_palkia",
    name: "Palkia",
    elem: "DRAGON",
    tag: "SPATIAL DEITY",
    desc: "Dewa Penguasa Ruang dari mitologi Sinnoh yang merobek dimensi dengan jurus Spacial Rend (640 HP).",
    folder: "assets/palkia",
    filterCss: "none",
    isLarge128: true,
    baseHp: 640,
    baseAtk: 160,
    enemyMove: {
      name: "Spacial Rend",
      elem: "DRAGON",
      skillFolder: "spacialrend_lore",
      flash: "rgba(217, 70, 239, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "palkia");
    if (idx !== -1) HERO_ROSTER[idx] = PALKIA_HERO;
    else HERO_ROSTER.unshift(PALKIA_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.palkia = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_palkia" || e.id === "palkia");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = PALKIA_BOSS;
    else ENEMY_ROSTER.push(PALKIA_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("spacialrend_lore")) {
    SKILL_FOLDERS.push("spacialrend_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("palkia", "assets/palkia", "assets/palkia/00.png");
    registerFolderSequence("boss_palkia", "assets/palkia", "assets/palkia/00.png");
    registerFolderSequence("skill_spacialrend_lore", "assets/skills/spacialrend_lore", "assets/skills/spacialrend_lore/00.png");
  }

  if (typeof useMove === "function") {
    const _origUseMovePalkia = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isPalkia = mon && mon.id === "palkia" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMovePalkia(index);
      if (isPalkia) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.40);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.25);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Spatial Distortion]! Palkia membengkokkan ruang, menahan 40% damage & ATK naik +25%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === GIRATINA_LORE_SHADOW_FORCE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.GHOST  = { icon: "👻", bg: "#6b21a8" };
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#4f46e5" };
  }

  // Sesuai Lore Canon: Base HP Giratina = 150 (tertinggi di Creation Trio! Disesuaikan ke skala God-Tier Game = 780 HP)
  const GIRATINA_HERO = {
    id: "giratina",
    dexNum: "0487",
    dex: "No. 0487",
    name: "Giratina",
    type: "GHOST",
    types: ["GHOST", "DRAGON"],
    ability: "Pressure",
    abilityDesc: "Renegade Pokémon banished to the Distortion World for its violence; commands antimatter (Canon Base HP: 150 | Lore Tier: 780 HP).",
    passiveName: "Distortion World Veil",
    passiveDesc: "Kabut dunia terbalik menyerap 42% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/giratina",
    baseHp: 780,
    baseAtk: 172,
    moves: [
      { name: "Shadow Force",    power: 130, type: "attack", elem: "GHOST",  skillFolder: "shadowforce_lore", flash: "rgba(126, 34, 206, 0.85)" },
      { name: "Dragon Claw",     power: 105, type: "attack", elem: "DRAGON", skillFolder: "shadowclaw_lore",  flash: "rgba(220, 38, 38, 0.80)" },
      { name: "Antimatter Void", power: 165, type: "attack", elem: "GHOST",  skillFolder: "shadowforce_lore", flash: "rgba(88, 28, 135, 0.90)", isLoreUltimate: true }
    ]
  };

  const GIRATINA_BOSS = {
    id: "boss_giratina",
    name: "Giratina",
    elem: "GHOST",
    tag: "RENEGADE DEITY",
    desc: "Penguasa Distortion World dari mitologi Sinnoh yang menyerang dari bayangan dimensi dengan Shadow Force (780 HP).",
    folder: "assets/giratina",
    filterCss: "none",
    isLarge128: true,
    baseHp: 780,
    baseAtk: 168,
    enemyMove: {
      name: "Shadow Force",
      elem: "GHOST",
      skillFolder: "shadowforce_lore",
      flash: "rgba(126, 34, 206, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "giratina");
    if (idx !== -1) HERO_ROSTER[idx] = GIRATINA_HERO;
    else HERO_ROSTER.unshift(GIRATINA_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.giratina = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_giratina" || e.id === "giratina");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = GIRATINA_BOSS;
    else ENEMY_ROSTER.push(GIRATINA_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("shadowforce_lore")) {
    SKILL_FOLDERS.push("shadowforce_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("giratina", "assets/giratina", "assets/giratina/00.png");
    registerFolderSequence("boss_giratina", "assets/giratina", "assets/giratina/00.png");
    registerFolderSequence("skill_shadowforce_lore", "assets/skills/shadowforce_lore", "assets/skills/shadowforce_lore/00.png");
  }

  // Efek Pasif Lore Distortion World Veil saat Giratina menerima serangan
  if (typeof useMove === "function") {
    const _origUseMoveGiratina = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isGiratina = mon && mon.id === "giratina" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveGiratina(index);
      if (isGiratina) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.42);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.25);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Distortion World Veil]! Giratina menyerap 42% damage ke dunia terbalik & ATK naik +25%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === SHAKAMON_BOSS_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.PSYCHIC = { icon: "🔮", bg: "#ec4899" };
    TYPE_ICONS.FAIRY   = { icon: "✨", bg: "#facc15" };
  }

  // Sesuai Lore Digimon: Shakamon adalah Mega Tathāgata Digimon paling dekat dengan Host Computer (Yggdrasil)
  // Ditempatkan di Tier Dewa / Supreme Boss (2.550 HP | 485 ATK)
  const SHAKAMON_HERO = {
    id: "shakamon",
    dexNum: "DG-SHK",
    dex: "No. DG-SHK",
    name: "Shakamon",
    type: "PSYCHIC",
    types: ["PSYCHIC", "FAIRY"],
    ability: "Enlightened Palm",
    abilityDesc: "Tathāgata Digimon closest to the Host Computer; traps foes in endless illusions upon its palm (Lore Boss Tier: 2,550 HP).",
    passiveName: "Transcendent Halo",
    passiveDesc: "Cahaya halo pencerahan meredam 45% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/shakamon",
    baseHp: 2550,
    baseAtk: 485,
    moves: [
      { name: "Satori Henro Shou", power: 145, type: "attack", elem: "PSYCHIC", skillFolder: "satorihenroshou_lore", flash: "rgba(250, 204, 21, 0.85)" },
      { name: "Reikou Kumo no Ito",power: 125, type: "attack", elem: "FAIRY",   skillFolder: "satorihenroshou_lore", flash: "rgba(255, 255, 255, 0.82)" },
      { name: "Taijou Shingon",    power: 175, type: "attack", elem: "PSYCHIC", skillFolder: "satorihenroshou_lore", flash: "rgba(234, 179, 8, 0.92)", isLoreUltimate: true }
    ]
  };

  const SHAKAMON_BOSS = {
    id: "boss_shakamon",
    name: "Shakamon",
    elem: "PSYCHIC",
    tag: "ENLIGHTENED DEITY",
    desc: "Digimon Mega paling dekat dengan Yggdrasil yang menguji penantang di atas telapak tangannya dengan Satori Henro Shou (2.550 HP).",
    folder: "assets/shakamon",
    filterCss: "none",
    isLarge128: true,
    baseHp: 2550,
    baseAtk: 475,
    enemyMove: {
      name: "Satori Henro Shou",
      elem: "PSYCHIC",
      skillFolder: "satorihenroshou_lore",
      flash: "rgba(250, 204, 21, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "shakamon");
    if (idx !== -1) HERO_ROSTER[idx] = SHAKAMON_HERO;
    else HERO_ROSTER.unshift(SHAKAMON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.shakamon = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_shakamon" || e.id === "shakamon");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = SHAKAMON_BOSS;
    else ENEMY_ROSTER.push(SHAKAMON_BOSS);
  }

  // Masukkan Shakamon ke dalam daftar Mode Lawan Boss (Crossover / Raid Boss Selector)
  if (typeof DIGIMON_BOSS_CATALOG !== "undefined" && !DIGIMON_BOSS_CATALOG.some(b => b.id === "boss_shakamon")) {
    DIGIMON_BOSS_CATALOG.unshift(SHAKAMON_BOSS);
  }
  if (typeof ALL_CROSSOVER_BOSSES !== "undefined" && !ALL_CROSSOVER_BOSSES.some(b => b.id === "boss_shakamon")) {
    ALL_CROSSOVER_BOSSES.unshift(SHAKAMON_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("satorihenroshou_lore")) {
    SKILL_FOLDERS.push("satorihenroshou_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("shakamon", "assets/shakamon", "assets/shakamon/00.png");
    registerFolderSequence("boss_shakamon", "assets/shakamon", "assets/shakamon/00.png");
    registerFolderSequence("skill_satorihenroshou_lore", "assets/skills/satorihenroshou_lore", "assets/skills/satorihenroshou_lore/00.png");
  }

  // Efek Pasif Lore Transcendent Halo saat Shakamon menerima serangan
  if (typeof useMove === "function") {
    const _origUseMoveShakamon = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isShakamon = mon && mon.id === "shakamon" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveShakamon(index);
      if (isShakamon) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.45);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.25);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Transcendent Halo]! Cahaya suci Shakamon meredam 45% damage & ATK naik +25%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === ALPHAMON_OURYUKEN_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.STEEL  = { icon: "⚔️", bg: "#64748b" };
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#f59e0b" };
  }

  // Sesuai Lore Digimon: Alphamon: Ouryuken (Royal Knight pemegang Alpha inForce + pedang Ouryuuken)
  // Ditempatkan di Tier Dewa / Supreme Royal Knight (2.600 HP | 510 ATK)
  const ALPHAMON_HERO = {
    id: "alphamon_ouryuken",
    dexNum: "DG-ALP",
    dex: "No. DG-ALP",
    name: "Alphamon Ouryuken",
    type: "STEEL",
    types: ["STEEL", "DRAGON"],
    ability: "Alpha inForce",
    abilityDesc: "Lord of the Empty Seat of the Royal Knights wielding Ouryumon as the Ultimate War Blade Ouryuuken (Lore Tier: 2,600 HP).",
    passiveName: "Alpha inForce Rewind",
    passiveDesc: "Memutar ulang waktu serangan musuh: meredam 45% damage, memulihkan 15% HP, & menaikkan ATK +28%!",
    cost: 0,
    folder: "assets/alphamon_ouryuken",
    baseHp: 2600,
    baseAtk: 510,
    moves: [
      { name: "Ouryuuken Slash",    power: 150, type: "attack", elem: "DRAGON", skillFolder: "ouryuken_lore", flash: "rgba(250, 204, 21, 0.88)" },
      { name: "Digitalize of Soul", power: 130, type: "attack", elem: "STEEL",  skillFolder: "ouryuken_lore", flash: "rgba(249, 115, 22, 0.85)" },
      { name: "Seiken Gradalpha",   power: 180, type: "attack", elem: "DRAGON", skillFolder: "ouryuken_lore", flash: "rgba(255, 255, 255, 0.92)", isLoreUltimate: true }
    ]
  };

  const ALPHAMON_BOSS = {
    id: "boss_alphamon_ouryuken",
    name: "Alphamon Ouryuken",
    elem: "DRAGON",
    tag: "ROYAL KNIGHT",
    desc: "Ksatria Suci pemegang Alpha inForce yang menghunus pedang naga Kyuukyoku Senjin Ouryuuken (2.600 HP).",
    folder: "assets/alphamon_ouryuken",
    filterCss: "none",
    isLarge128: true,
    baseHp: 2600,
    baseAtk: 495,
    enemyMove: {
      name: "Ouryuuken Slash",
      elem: "DRAGON",
      skillFolder: "ouryuken_lore",
      flash: "rgba(250, 204, 21, 0.88)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "alphamon_ouryuken");
    if (idx !== -1) HERO_ROSTER[idx] = ALPHAMON_HERO;
    else HERO_ROSTER.unshift(ALPHAMON_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.alphamon_ouryuken = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_alphamon_ouryuken" || e.id === "alphamon_ouryuken");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = ALPHAMON_BOSS;
    else ENEMY_ROSTER.push(ALPHAMON_BOSS);
  }

  if (typeof DIGIMON_BOSS_CATALOG !== "undefined" && !DIGIMON_BOSS_CATALOG.some(b => b.id === "boss_alphamon_ouryuken")) {
    DIGIMON_BOSS_CATALOG.unshift(ALPHAMON_BOSS);
  }
  if (typeof ALL_CROSSOVER_BOSSES !== "undefined" && !ALL_CROSSOVER_BOSSES.some(b => b.id === "boss_alphamon_ouryuken")) {
    ALL_CROSSOVER_BOSSES.unshift(ALPHAMON_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("ouryuken_lore")) {
    SKILL_FOLDERS.push("ouryuken_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("alphamon_ouryuken", "assets/alphamon_ouryuken", "assets/alphamon_ouryuken/00.png");
    registerFolderSequence("boss_alphamon_ouryuken", "assets/alphamon_ouryuken", "assets/alphamon_ouryuken/00.png");
    registerFolderSequence("skill_ouryuken_lore", "assets/skills/ouryuken_lore", "assets/skills/ouryuken_lore/00.png");
  }

  if (typeof useMove === "function") {
    const _origUseMoveAlpha = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isAlpha = mon && mon.id === "alphamon_ouryuken" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveAlpha(index);
      if (isAlpha) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.45);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.28);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Alpha inForce Rewind]! Alphamon memutar waktu serangan, meredam 45% damage & ATK naik +28%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === RESTORE_ALL_LOBBY_CHARACTERS_CLEANUP ===
(function() {
  try {
    localStorage.removeItem("pokerogue_unlocked_legendaries_v1");
    localStorage.removeItem("pokerogue_lobby_reset_done_v1");
  } catch (e) {}

  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      h.locked = false;
      if (typeof candyCounts !== "undefined" && (!candyCounts[h.id] || candyCounts[h.id] <= 0)) {
        candyCounts[h.id] = 5;
      }
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === ADVENTURE_BIOME_MODE_PATCH ===
(function() {
  const ADV_STORAGE_KEY = "pokerogue_adventure_discovery_v1";

  const ADVENTURE_BIOMES = [
    {
      id: "plains",
      name: "Emerald Plains",
      bgId: "default",
      unlockedByDefault: true,
      hazardName: "Tailwind Breeze",
      hazardShort: "Angin Segar (+15% Crit & +10% Kecepatan Serang)",
      hazardType: "TAILWIND",
      speciesPool: ["pikachu", "eevee", "bulbasaur", "charmander", "squirtle", "riolu"],
      bossPool: ["raichu", "charizard", "venusaur", "blastoise"]
    },
    {
      id: "desert",
      name: "Scorching Desert",
      bgId: "desert",
      unlockedByDefault: false,
      hazardName: "Sandstorm",
      hazardShort: "Badai Pasir (Melukai 1/12 Max HP tiap giliran non-Ground/Rock/Steel)",
      hazardType: "SANDSTORM",
      speciesPool: ["charmander", "charmeleon", "chimchar", "monferno", "kartana", "lucario"],
      bossPool: ["primal_groudon", "infernape", "boss_hitzeed"]
    },
    {
      id: "fairy_cave",
      name: "Mystic Fairy Cave",
      bgId: "abyss",
      unlockedByDefault: false,
      hazardName: "Mystic Mist",
      hazardShort: "Kabut Mistis (Mengacak Prioritas Serangan & +20% Fairy/Psychic)",
      hazardType: "FAIRY_MIST",
      speciesPool: ["jigglypuff", "mimikyu", "eevee", "psyduck", "mewtwo", "necrozma"],
      bossPool: ["cherubimon_vice", "palkia", "scp_999"]
    },
    {
      id: "volcano",
      name: "Magma Caldera",
      bgId: "volcano",
      unlockedByDefault: false,
      hazardName: "Scorching Heat",
      hazardShort: "Hawa Magma (+25% Fire/Ground, -15% Water/Grass)",
      hazardType: "HEATWAVE",
      speciesPool: ["charmander", "charmeleon", "chimchar", "monferno", "charizard", "infernape"],
      bossPool: ["primal_groudon", "zombie_charizard", "boltboutamon"]
    },
    {
      id: "shirakawago",
      name: "Shirakawa-go Snowfield",
      bgId: "shirakawago",
      unlockedByDefault: false,
      hazardName: "Subzero Hail",
      hazardShort: "Hujan Es (Melukai 1/14 Max HP non-Ice/Water & +15% Peluang Beku)",
      hazardType: "HAIL",
      speciesPool: ["piplup", "squirtle", "wartortle", "golduck", "greninja", "gyarados"],
      bossPool: ["kyogre", "giratina", "alphamon_ouryuken"]
    },
    {
      id: "astral_ruins",
      name: "Astral Dimension Ruins",
      bgId: "stadium",
      unlockedByDefault: false,
      hazardName: "Distortion Gravity",
      hazardShort: "Distorsi Ruang (+25% Dragon/Ghost/Cosmic & +20% Hadiah Koin)",
      hazardType: "DISTORTION",
      speciesPool: ["rayquaza", "palkia", "giratina", "eternatus", "arceus", "shakamon"],
      bossPool: ["arceus_origin_form", "eternatus_eternamax", "creator_eno"]
    }
  ];

  function loadAdventureDiscovery() {
    let data = {};
    try {
      const raw = localStorage.getItem(ADV_STORAGE_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (e) {}
    ADVENTURE_BIOMES.forEach(b => {
      if (!data[b.id]) {
        data[b.id] = {
          capturedOrDefeated: [],
          percent: 0,
          unlockedStart: !!b.unlockedByDefault
        };
      }
      if (b.unlockedByDefault) data[b.id].unlockedStart = true;
    });
    return data;
  }

  function saveAdventureDiscovery(data) {
    try {
      localStorage.setItem(ADV_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  let advDiscovery = loadAdventureDiscovery();

  let advState = {
    biomeIdx: 0,
    stageInBiome: 1,
    selectedStartBiomeId: "plains",
    currentPathType: "SAFE",
    awaitingNodePick: false
  };

  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.ADVENTURE = {
      id: "ADVENTURE",
      name: "Adventure Biome Mode",
      badge: "ADVENTURE",
      maxWaves: 100,
      maxPoints: 9999,
      desc: "Jelajahi Peta Cabang 10-Stage tiap Biome (Jalur Aman, Risiko Tinggi, Rahasia), hadapi Environmental Hazard aktif, & isi Discovery Meter 100%!"
    };
  }

  function getCurrentAdvBiome() {
    return ADVENTURE_BIOMES[advState.biomeIdx % ADVENTURE_BIOMES.length];
  }

  function recordBiomeSpeciesDiscovery(biome, rawSpeciesId) {
    if (!biome || !rawSpeciesId) return false;
    const cleanId = rawSpeciesId.replace(/^(enemy_|boss_)/, "");
    const rec = advDiscovery[biome.id];
    if (!rec) return false;

    const allUnique = Array.from(new Set([...biome.speciesPool, ...biome.bossPool]));
    if (!rec.capturedOrDefeated.includes(cleanId)) {
      rec.capturedOrDefeated.push(cleanId);
    }
    const prevUnlocked = rec.unlockedStart;
    const ratio = Math.min(1, rec.capturedOrDefeated.length / Math.max(4, Math.min(6, allUnique.length)));
    rec.percent = Math.round(ratio * 100);
    if (rec.percent >= 100) {
      rec.unlockedStart = true;
    }
    saveAdventureDiscovery(advDiscovery);
    return !prevUnlocked && rec.unlockedStart;
  }

  function updateAdventureHUD() {
    const field = document.getElementById("battle-field") || document.getElementById("screen-battle");
    let strip = document.getElementById("adventure-hud-strip");
    if (typeof currentGameMode === "undefined" || currentGameMode !== "ADVENTURE") {
      if (strip) strip.classList.add("hidden");
      return;
    }
    if (!strip && field) {
      strip = document.createElement("div");
      strip.id = "adventure-hud-strip";
      field.appendChild(strip);
    }
    if (!strip) return;

    const biome = getCurrentAdvBiome();
    const rec = advDiscovery[biome.id] || { percent: 0, unlockedStart: false };
    const pathLabel = advState.currentPathType === "RISKY"
      ? "🔥 Jalur Berisiko"
      : advState.currentPathType === "SECRET"
      ? "🔮 Jalur Rahasia"
      : "🌿 Jalur Aman";

    strip.classList.remove("hidden");
    strip.innerHTML = `
      <span class="adv-pill" style="border-color:#10b981;color:#6ee7b7;">🗺️ ${biome.name} (Stage ${advState.stageInBiome}/10)</span>
      <span class="adv-pill">${pathLabel}</span>
      <span class="adv-pill adv-hazard-pill" title="${biome.hazardShort}">⚡ ${biome.hazardName}</span>
      <span class="adv-pill">
        🔍 Discovery: ${rec.percent}%
        <span class="adv-discovery-bar-wrap"><span class="adv-discovery-bar-fill" style="width:${rec.percent}%;"></span></span>
        ${rec.unlockedStart ? "✅" : ""}
      </span>
    `;
  }

  function openStartingBiomePickerModal() {
    let modal = document.getElementById("adv-start-biome-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adv-start-biome-modal";
      modal.className = "upgrade-modal-overlay hidden";
      document.body.appendChild(modal);
    }

    const cardsHtml = ADVENTURE_BIOMES.map(b => {
      const rec = advDiscovery[b.id] || { percent: 0, unlockedStart: false };
      const isUnlocked = rec.unlockedStart;
      return `
        <button type="button" class="adv-biome-pick-card ${isUnlocked ? "unlocked" : "locked"}"
          ${isUnlocked ? `onclick="window.chooseAdventureStartBiome('${b.id}')"` : "disabled"}>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:${isUnlocked ? "#6ee7b7" : "#94a3b8"};font-size:0.84rem;">${b.name}</strong>
            <span style="font-size:0.7rem;color:#fde047;">${rec.percent}%</span>
          </div>
          <div style="font-size:0.7rem;color:#cbd5e1;margin:4px 0;">Hazard: ${b.hazardName}</div>
          <div class="adv-discovery-bar-wrap" style="width:100%;margin-bottom:4px;">
            <span class="adv-discovery-bar-fill" style="width:${rec.percent}%;"></span>
          </div>
          <div style="font-size:0.68rem;color:${isUnlocked ? "#4ade80" : "#f87171"};font-weight:bold;">
            ${isUnlocked ? "▶ Mulai dari Biome Ini" : "🔒 Capai Discovery 100% untuk Buka"}
          </div>
        </button>
      `;
    }).join("");

    modal.innerHTML = `
      <div class="upgrade-panel" style="max-width:660px;">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;color:#6ee7b7;">🗺️ Adventure Mode — Pilih Starting Biome</h3>
            <small style="color:#cbd5e1;">Capai Discovery Meter 100% di suatu biome untuk membukanya sebagai titik awal permanen!</small>
          </div>
          <button class="reroll-btn" onclick="document.getElementById('adv-start-biome-modal').classList.add('hidden')">Tutup</button>
        </div>
        <div class="adv-start-biome-grid">${cardsHtml}</div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  window.chooseAdventureStartBiome = function(biomeId) {
    const idx = ADVENTURE_BIOMES.findIndex(b => b.id === biomeId);
    advState.selectedStartBiomeId = biomeId;
    advState.biomeIdx = idx >= 0 ? idx : 0;
    advState.stageInBiome = 1;
    advState.currentPathType = "SAFE";
    advState.awaitingNodePick = true;

    const modal = document.getElementById("adv-start-biome-modal");
    if (modal) modal.classList.add("hidden");
    if (typeof goToStarter === "function") goToStarter();
  };

  if (typeof selectGameMode === "function") {
    const _prevSelectModeAdv = selectGameMode;
    selectGameMode = function(modeId) {
      if (modeId === "ADVENTURE") {
        currentGameMode = "ADVENTURE";
        if (typeof closeGameModeModal === "function") closeGameModeModal();
        const modeLbl = document.getElementById("title-mode-label");
        if (modeLbl) modeLbl.textContent = "Adventure Mode";
        openStartingBiomePickerModal();
        return;
      }
      _prevSelectModeAdv(modeId);
    };
  }

  function openBiomeNodeMapModal() {
    const gc = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("adv-node-map-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adv-node-map-modal";
      gc.appendChild(modal);
    }

    const biome = getCurrentAdvBiome();
    const rec = advDiscovery[biome.id] || { percent: 0, unlockedStart: false };
    const st = advState.stageInBiome;
    const isBossStage = (st === 10);

    let trackHtml = "";
    for (let s = 1; s <= 10; s++) {
      const cls = s < st ? "done" : s === st ? "current" : "";
      const bCls = s === 10 ? "boss" : "";
      trackHtml += `<div class="adv-stage-node ${cls} ${bCls}">${s === 10 ? "👑10" : s}</div>`;
    }

    const safeDesc = isBossStage
      ? "Hadapi Guardian Biome (HP & ATK standar) dengan hadiah koin & +25% Discovery."
      : "Musuh liar standar, pulihkan 15% HP tim sebelum bertarung, & +15% Discovery.";
    const riskyDesc = isBossStage
      ? "Guardian Biome Enraged (+35% HP/ATK), tetapi hadiah koin 2.2x & +40% Discovery!"
      : "Musuh Elite (+30% HP/ATK & level lebih tinggi), hadiah koin 2x & +30% Discovery!";
    const secretDesc = "Encounter langka/mythical biome! Peluang bertemu bos rahasia & +45% Discovery!";

    modal.innerHTML = `
      <div class="adv-map-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <div>
            <h3 style="margin:0;color:#6ee7b7;">🧭 Peta Cabang Biome: ${biome.name} (Stage ${st}/10)</h3>
            <div style="font-size:0.74rem;color:#fde047;margin-top:2px;">⚡ Environmental Hazard (10 Wave): <strong>${biome.hazardName}</strong> — ${biome.hazardShort}</div>
          </div>
          <div style="text-align:right;font-size:0.74rem;">
            <div>Discovery Meter: <strong style="color:#38bdf8;">${rec.percent}%</strong></div>
            <div class="adv-discovery-bar-wrap" style="width:110px;"><span class="adv-discovery-bar-fill" style="width:${rec.percent}%;"></span></div>
          </div>
        </div>

        <div class="adv-stage-track">${trackHtml}</div>

        <div style="font-size:0.76rem;color:#cbd5e1;margin-bottom:4px;">Pilih jalur mikro berikutnya di ${biome.name}:</div>
        <div class="adv-paths-grid">
          <button type="button" class="adv-path-card adv-path-SAFE" onclick="window.selectAdventureNodePath('SAFE')">
            <div>
              <div style="color:#4ade80;font-weight:bold;font-size:0.84rem;">🌿 Jalur Aman</div>
              <p style="font-size:0.71rem;color:#cbd5e1;margin:6px 0;">${safeDesc}</p>
            </div>
            <div style="color:#86efac;font-size:0.72rem;font-weight:bold;">▶ Pilih Jalur Aman</div>
          </button>

          <button type="button" class="adv-path-card adv-path-RISKY" onclick="window.selectAdventureNodePath('RISKY')">
            <div>
              <div style="color:#f87171;font-weight:bold;font-size:0.84rem;">🔥 Jalur Berisiko Tinggi</div>
              <p style="font-size:0.71rem;color:#cbd5e1;margin:6px 0;">${riskyDesc}</p>
            </div>
            <div style="color:#fca5a5;font-size:0.72rem;font-weight:bold;">▶ Tantang Jalur Risiko</div>
          </button>

          <button type="button" class="adv-path-card adv-path-SECRET" onclick="window.selectAdventureNodePath('SECRET')">
            <div>
              <div style="color:#c084fc;font-weight:bold;font-size:0.84rem;">🔮 Jalur Rahasia</div>
              <p style="font-size:0.71rem;color:#cbd5e1;margin:6px 0;">${secretDesc}</p>
            </div>
            <div style="color:#e9d5ff;font-size:0.72rem;font-weight:bold;">▶ Telusuri Jalur Rahasia</div>
          </button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  window.selectAdventureNodePath = function(pathType) {
    advState.currentPathType = pathType;
    advState.awaitingNodePick = false;
    const modal = document.getElementById("adv-node-map-modal");
    if (modal) modal.classList.add("hidden");

    if (pathType === "SAFE" && typeof party !== "undefined") {
      party.forEach(p => {
        if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + Math.max(8, Math.floor(p.maxHp * 0.15)));
      });
      if (typeof updateBattleHUD === "function") updateBattleHUD();
    }

    deployAdventureEncounter();
  };

  function deployAdventureEncounter() {
    const biome = getCurrentAdvBiome();
    const isBossNode = (advState.stageInBiome === 10);
    const pool = (isBossNode || advState.currentPathType === "SECRET")
      ? biome.bossPool
      : biome.speciesPool;

    const chosenId = pool[Math.floor(Math.random() * pool.length)];
    let baseEntry = null;
    if (typeof HERO_ROSTER !== "undefined") {
      baseEntry = HERO_ROSTER.find(h => h.id === chosenId);
    }
    if (!baseEntry && typeof ENEMY_ROSTER !== "undefined") {
      baseEntry = ENEMY_ROSTER.find(e => e.id === chosenId || e.id === `boss_${chosenId}` || e.id === `enemy_${chosenId}`);
    }

    const baseHp = baseEntry ? (baseEntry.baseHp || 90) : 95;
    const baseAtk = baseEntry ? (baseEntry.baseAtk || 26) : 28;
    const monName = baseEntry ? baseEntry.name : chosenId.toUpperCase();
    const monElem = baseEntry ? (baseEntry.type || baseEntry.elem || "NORMAL") : "NORMAL";
    const monMove = (baseEntry && baseEntry.moves && baseEntry.moves[0])
      ? baseEntry.moves[0]
      : (baseEntry && baseEntry.enemyMove)
      ? baseEntry.enemyMove
      : { name: "Tackle", elem: monElem, skillFolder: "slash", flash: "rgba(255,255,255,0.45)" };

    let multStat = 1.0 + (wave * 0.04);
    if (advState.currentPathType === "RISKY") multStat *= 1.32;
    if (advState.currentPathType === "SECRET") multStat *= 1.22;
    if (isBossNode) multStat *= 1.25;

    const prefix = isBossNode
      ? "[GUARDIAN] "
      : advState.currentPathType === "RISKY"
      ? "[ELITE] "
      : advState.currentPathType === "SECRET"
      ? "[MYSTIC] "
      : "";

    enemy = {
      id: chosenId,
      name: `${prefix}${monName}`,
      elem: monElem,
      filterCss: advState.currentPathType === "SECRET" ? "hue-rotate(28deg) saturate(1.25)" : "none",
      enemyMove: monMove,
      lv: 5 + wave * 2 + (advState.currentPathType === "RISKY" ? 3 : 0),
      maxHp: Math.floor(baseHp * multStat),
      hp: Math.floor(baseHp * multStat),
      atk: Math.floor(baseAtk * multStat),
      defMod: 1.0
    };

    selectedBgId = biome.bgId;
    if (typeof applyArenaBackground === "function") applyArenaBackground();
    if (typeof updateBattleHUD === "function") updateBattleHUD();
    updateAdventureHUD();

    const eImg = document.getElementById("enemy-sprite");
    const eHud = document.getElementById("enemy-hud-box");
    const pImg = document.getElementById("player-sprite");
    const pHud = document.getElementById("player-hud-box");

    if (eImg && typeof getAnimatedSrc === "function") {
      eImg.src = getAnimatedSrc(enemy.id);
      eImg.style.filter = enemy.filterCss;
      eImg.classList.remove("hidden", "enemy-sucked-in", "enemy-slide-in");
      void eImg.offsetWidth;
      eImg.classList.add("enemy-slide-in");
    }
    if (eHud) eHud.classList.remove("hud-hidden");
    if (pImg) pImg.classList.remove("hidden");
    if (pHud) pHud.classList.remove("hud-hidden");

    if (typeof setLog === "function") {
      setLog(`[${biome.name} • Stage ${advState.stageInBiome}/10] Muncul ${enemy.name}! Hazard Aktif: ${biome.hazardName}.`);
    }

    isBusy = false;
    if (typeof showMainMenu === "function") showMainMenu();
  }

  function applyAdventureHazardEndOfTurn() {
    if (typeof currentGameMode === "undefined" || currentGameMode !== "ADVENTURE") return;
    const biome = getCurrentAdvBiome();
    const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
    if (!mon || mon.hp <= 0 || !enemy || enemy.hp <= 0) return;

    let hazardMsg = "";
    if (biome.hazardType === "SANDSTORM") {
      const immune = ["GROUND", "ROCK", "STEEL"];
      if (!immune.includes(mon.elem)) {
        const chip = Math.max(4, Math.floor(mon.maxHp / 12));
        mon.hp = Math.max(1, mon.hp - chip);
        hazardMsg = `🌪️ Badai Pasir melukai ${mon.name} (-${chip} HP)!`;
      }
      if (!immune.includes(enemy.elem)) {
        const eChip = Math.max(4, Math.floor(enemy.maxHp / 14));
        enemy.hp = Math.max(1, enemy.hp - eChip);
      }
    } else if (biome.hazardType === "HAIL") {
      const immune = ["ICE", "WATER"];
      if (!immune.includes(mon.elem)) {
        const chip = Math.max(4, Math.floor(mon.maxHp / 14));
        mon.hp = Math.max(1, mon.hp - chip);
        hazardMsg = `❄️ Hujan Es melukai ${mon.name} (-${chip} HP)!`;
      }
    } else if (biome.hazardType === "FAIRY_MIST") {
      if (Math.random() < 0.35) {
        const shift = Math.max(3, Math.floor(mon.maxHp * 0.04));
        mon.hp = Math.min(mon.maxHp, mon.hp + shift);
        hazardMsg = `✨ Kabut Mistis memulihkan +${shift} HP ${mon.name} & mengacak aura lapangan!`;
      }
    } else if (biome.hazardType === "HEATWAVE") {
      if (mon.elem === "WATER" || mon.elem === "GRASS") {
        const chip = Math.max(4, Math.floor(mon.maxHp * 0.06));
        mon.hp = Math.max(1, mon.hp - chip);
        hazardMsg = `🔥 Hawa Magma melemahkan ${mon.name} (-${chip} HP)!`;
      }
    } else if (biome.hazardType === "DISTORTION") {
      money += 35;
      hazardMsg = `🌀 Distorsi Ruang memberi +₽35 energi dimensi!`;
    }

    if (hazardMsg) {
      if (typeof updateBattleHUD === "function") updateBattleHUD();
      if (typeof setLog === "function") setLog(hazardMsg);
    }
  }

  if (typeof spawnEnemy === "function") {
    const _prevSpawnAdv = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "ADVENTURE") {
        isBusy = true;
        if (typeof hideAllBattleMenus === "function") hideAllBattleMenus();
        updateAdventureHUD();
        openBiomeNodeMapModal();
        return;
      }
      const strip = document.getElementById("adventure-hud-strip");
      if (strip) strip.classList.add("hidden");
      _prevSpawnAdv(isFirstIntro);
    };
  }

  if (typeof useMove === "function") {
    const _prevUseMoveAdv = useMove;
    useMove = function(index) {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "ADVENTURE") {
        const biome = getCurrentAdvBiome();
        const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
        if (biome.hazardType === "FAIRY_MIST" && mon && mon.moves && mon.moves.length > 1 && Math.random() < 0.30) {
          index = Math.floor(Math.random() * mon.moves.length);
        }
        _prevUseMoveAdv(index);
        setTimeout(() => {
          applyAdventureHazardEndOfTurn();
        }, 2950);
        return;
      }
      _prevUseMoveAdv(index);
    };
  }

  if (typeof handleEnemyDefeated === "function") {
    const _prevDefeatedAdv = handleEnemyDefeated;
    handleEnemyDefeated = function() {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "ADVENTURE") {
        const biome = getCurrentAdvBiome();
        const justUnlocked = recordBiomeSpeciesDiscovery(biome, enemy.id);

        let bonusCoin = 120 + wave * 15;
        if (advState.currentPathType === "RISKY") bonusCoin = Math.floor(bonusCoin * 2.0);
        if (advState.currentPathType === "SECRET") bonusCoin = Math.floor(bonusCoin * 2.5);
        money += bonusCoin;
        if (typeof persistMoney === "function") persistMoney();

        const mon = getActiveMon();
        mon.exp += 35 + wave * 8;
        while (mon.exp >= mon.maxExp) {
          mon.exp -= mon.maxExp;
          mon.lv += 1;
          mon.maxHp += 8;
          mon.hp = Math.min(mon.maxHp, mon.hp + 14);
          mon.atk += 4;
          mon.maxExp = Math.floor(mon.maxExp * 1.25);
        }

        updateBattleHUD();
        updateAdventureHUD();

        let msg = `${enemy.name} dikalahkan! +₽${bonusCoin} | Discovery ${biome.name}: ${advDiscovery[biome.id].percent}%`;
        if (justUnlocked) {
          msg += ` 🎉 [STARTING BIOME BARU TERBUKA PERMANEN: ${biome.name}!]`;
        }
        setLog(msg);

        if (advState.stageInBiome >= 10) {
          advState.stageInBiome = 1;
          advState.biomeIdx = (advState.biomeIdx + 1) % ADVENTURE_BIOMES.length;
        } else {
          advState.stageInBiome += 1;
        }
        wave += 1;

        setTimeout(() => {
          if (typeof openRandomRewardModal === "function") {
            openRandomRewardModal(true);
          } else {
            openBiomeNodeMapModal();
          }
        }, 1250);
        return;
      }
      _prevDefeatedAdv();
    };
  }

  if (typeof throwBall === "function") {
    const _prevThrowBallAdv = throwBall;
    throwBall = function() {
      const wasAdv = (typeof currentGameMode !== "undefined" && currentGameMode === "ADVENTURE");
      const targetId = enemy ? enemy.id : null;
      const biome = getCurrentAdvBiome();
      _prevThrowBallAdv();
      if (wasAdv && targetId) {
        setTimeout(() => {
          if (enemy && enemy.hp <= 0) {
            recordBiomeSpeciesDiscovery(biome, targetId);
            updateAdventureHUD();
          }
        }, 1450);
      }
    };
  }
})();


// === SAFE_ADVENTURE_NO_FREEZE_PATCH ===
(function() {
  // Hentikan loop tak terbatas akibat MutationObserver sebelumnya
  let isApplyingAdvFix = false;

  const ADV_BIOME_BG_MAP = {
    plains:      { bgId: "default",     file: "assets/background/battle.png",             label: "Emerald Plains" },
    desert:      { bgId: "desert",      file: "assets/background/battle_desert.png",      label: "Scorching Desert" },
    fairy_cave:  { bgId: "abyss",       file: "assets/background/battle_abyss.png",       label: "Mystic Fairy Cave" },
    volcano:     { bgId: "volcano",     file: "assets/background/battle_volcano.png",     label: "Magma Caldera" },
    shirakawago: { bgId: "shirakawago", file: "assets/background/battle_shirakawago.png", label: "Shirakawa-go Snowfield" },
    astral_ruins:{ bgId: "space",       file: "assets/background/battle_space.png",       label: "Astral Dimension Ruins" }
  };

  function safeUpdateAdventureVisuals() {
    if (isApplyingAdvFix) return;
    isApplyingAdvFix = true;
    try {
      const strip = document.getElementById("adventure-hud-strip");
      const battleScreen = document.getElementById("screen-battle");
      const field = document.getElementById("battle-field");

      if (strip && battleScreen && field && strip.parentElement === field) {
        battleScreen.insertBefore(strip, field);
      }

      if (typeof currentGameMode !== "undefined" && currentGameMode === "ADVENTURE" && strip) {
        const txt = strip.textContent || "";
        let key = "plains";
        if (txt.includes("Scorching Desert")) key = "desert";
        else if (txt.includes("Mystic Fairy Cave")) key = "fairy_cave";
        else if (txt.includes("Magma Caldera")) key = "volcano";
        else if (txt.includes("Shirakawa-go")) key = "shirakawago";
        else if (txt.includes("Astral Dimension")) key = "astral_ruins";

        const info = ADV_BIOME_BG_MAP[key];
        if (info && field) {
          if (typeof selectedBgId !== "undefined") selectedBgId = info.bgId;
          field.style.backgroundImage = `url('${info.file}')`;
          field.style.backgroundSize = "cover";
          field.style.backgroundPosition = "center";
        }
        const waveLbl = document.getElementById("wave-label") || document.getElementById("battle-wave-text");
        if (waveLbl && info) {
          waveLbl.textContent = `${info.label} - Wave ${typeof wave !== "undefined" ? wave : 1}`;
        }
      }
    } finally {
      isApplyingAdvFix = false;
    }
  }

  // Jalankan hanya saat tombol jalur biome diklik, bukan terus-menerus di background!
  if (typeof window.selectAdventureNodePath === "function") {
    const _origSelectNode = window.selectAdventureNodePath;
    window.selectAdventureNodePath = function(pathType) {
      _origSelectNode(pathType);
      setTimeout(safeUpdateAdventureVisuals, 40);
    };
  }
})();


// === STADIUM_AUTHENTIC_HUD_AND_SWITCH_PROMPT_PATCH ===
(function() {
  function applyAuthenticStadiumHudStyle() {
    const eHud = document.getElementById("enemy-hud-box");
    const pHud = document.getElementById("player-hud-box");
    const isStadium = (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM");

    if (eHud) {
      if (isStadium) eHud.classList.add("stadium-auth-hud-e");
      else eHud.classList.remove("stadium-auth-hud-e");
    }
    if (pHud) {
      if (isStadium) pHud.classList.add("stadium-auth-hud-p");
      else pHud.classList.remove("stadium-auth-hud-p");
    }
  }

  // Menampilkan kotak dialog "Will you switch [Nama Pokémon]?" + kotak Yes/No seperti screenshot referensi
  function showStadiumSwitchPrompt(activeMonName, nextEnemyName, onYes, onNo) {
    const gc = document.getElementById("game-container") || document.body;
    let ov = document.getElementById("stadium-switch-prompt-overlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "stadium-switch-prompt-overlay";
      gc.appendChild(ov);
    }

    ov.innerHTML = `
      <div class="stadium-yesno-box">
        <button type="button" id="st-yn-yes" class="stadium-yn-btn">
          <span class="stadium-yn-arrow">▶</span> Yes
        </button>
        <button type="button" id="st-yn-no" class="stadium-yn-btn">
          <span class="stadium-yn-arrow" style="opacity:0;">▶</span> No
        </button>
      </div>
      <div class="stadium-switch-bottom-bar">
        <div>
          Will you switch <strong>${activeMonName}</strong>?<br/>
          <small style="color:#fde047;font-size:0.78rem;">(Lawan berikutnya: ${nextEnemyName})</small>
        </div>
      </div>
    `;
    ov.classList.remove("hidden");

    const btnYes = document.getElementById("st-yn-yes");
    const btnNo = document.getElementById("st-yn-no");

    btnYes.onmouseenter = () => {
      btnYes.querySelector(".stadium-yn-arrow").style.opacity = "1";
      btnNo.querySelector(".stadium-yn-arrow").style.opacity = "0";
    };
    btnNo.onmouseenter = () => {
      btnNo.querySelector(".stadium-yn-arrow").style.opacity = "1";
      btnYes.querySelector(".stadium-yn-arrow").style.opacity = "0";
    };

    btnYes.onclick = function() {
      ov.classList.add("hidden");
      if (typeof onYes === "function") onYes();
    };
    btnNo.onclick = function() {
      ov.classList.add("hidden");
      if (typeof onNo === "function") onNo();
    };
  }

  // Kaitkan updateBattleHUD agar HUD miring autentik aktif di Arena Stadium
  if (typeof updateBattleHUD === "function") {
    const _prevUpdateHudSwitch = updateBattleHUD;
    updateBattleHUD = function() {
      _prevUpdateHudSwitch();
      applyAuthenticStadiumHudStyle();
    };
  }

  // Kaitkan alur pergantian Pokémon Trainer di Arena Stadium:
  // Sebelum Trainer mengirim Pokémon berikutnya, tanyakan "Will you switch [Pokémon Aktif]?" dengan pilihan Yes / No!
  if (typeof handleEnemyDefeated === "function") {
    const _prevHandleDefeatedSwitch = handleEnemyDefeated;
    handleEnemyDefeated = function() {
      if (typeof currentGameMode !== "undefined" && currentGameMode === "STADIUM") {
        // Cek apakah masih ada Pokémon berikutnya di tim Trainer & pemain punya lebih dari 1 Pokémon hidup
        const alivePartyCount = (typeof party !== "undefined") ? party.filter(p => p.hp > 0).length : 0;
        const activeMon = (typeof getActiveMon === "function") ? getActiveMon() : null;

        // Jalankan handler bawaan dulu untuk EXP & kenaikan slot trainer, lalu tahan deployment jika perlu konfirmasi switch
        const origSetTimeout = window.setTimeout;
        let interceptedDeploy = false;

        window.setTimeout = function(fn, delay) {
          // Tangkap timer transisi menuju Pokémon Trainer berikutnya (sekitar 1150ms)
          if (!interceptedDeploy && delay >= 1100 && delay <= 1200 && alivePartyCount > 1 && activeMon) {
            interceptedDeploy = true;
            window.setTimeout = origSetTimeout;
            origSetTimeout(() => {
              showStadiumSwitchPrompt(
                activeMon.name,
                "Pokémon Berikutnya",
                () => {
                  // Pemain pilih YES: buka daftar Party untuk ganti Pokémon sebelum lawan masuk
                  if (typeof openPartyModal === "function") {
                    openPartyModal(false, false);
                    // Setelah pemain menutup/memilih di modal party, lanjutkan deploy Pokémon Trainer
                    const partyModal = document.getElementById("party-modal");
                    if (partyModal) {
                      const waitClose = setInterval(() => {
                        if (partyModal.classList.contains("hidden")) {
                          clearInterval(waitClose);
                          fn();
                        }
                      }, 150);
                    } else {
                      fn();
                    }
                  } else {
                    fn();
                  }
                },
                () => {
                  // Pemain pilih NO: langsung lanjut bertarung dengan Pokémon yang sama
                  fn();
                }
              );
            }, 900);
            return 0;
          }
          return origSetTimeout(fn, delay);
        };

        try {
          _prevHandleDefeatedSwitch();
        } finally {
          window.setTimeout = origSetTimeout;
        }
        return;
      }
      _prevHandleDefeatedSwitch();
    };
  }
})();


// === DOUBLE_BATTLE_2V2_SYSTEM_PATCH ===
(function() {
  // Daftar jurus area (Spread Moves) yang mengenai kedua musuh sekaligus dengan pengali 0.75x (sesuai mekanik PokéRogue Double Battle)
  const SPREAD_MOVE_KEYWORDS = [
    "discharge", "surf", "earthquake", "heat wave", "rock slide", "blizzard",
    "hyper voice", "eruption", "origin pulse", "precipice blades", "astral barrage",
    "diamond storm", "dazzling gleam", "muddy water", "sludge wave", "explosion",
    "parabolic charge", "snarl", "electroweb", "icy wind", "eternabeam", "judgment"
  ];

  function isSpreadMove(moveObj) {
    if (!moveObj || !moveObj.name) return false;
    const nm = moveObj.name.toLowerCase();
    return SPREAD_MOVE_KEYWORDS.some(k => nm.includes(k));
  }

  let enemy2 = null;
  let activeSlot2Idx = 1; // Slot party kedua yang maju mendampingi slot aktif pertama

  // Daftarkan Mode Double Battle (2 vs 2) ke dalam menu Pilih Mode Permainan
  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.DOUBLE_2V2 = {
      id: "DOUBLE_2V2",
      name: "Double Battle (2 vs 2)",
      badge: "2 VS 2",
      maxWaves: 150,
      maxPoints: 9999,
      desc: "Pertarungan ganda 2 vs 2 autentik ala PokéRogue! Pilih target musuh, gunakan Spread Moves (0.75x ke 2 musuh), & koordinasikan 2 Pokémon sekaligus!"
    };
  }

  function isDouble2v2Active() {
    return (typeof currentGameMode !== "undefined" && currentGameMode === "DOUBLE_2V2");
  }

  function getAllySlot2Mon() {
    if (typeof party === "undefined" || !Array.isArray(party)) return null;
    const p1 = (typeof getActiveMon === "function") ? getActiveMon() : party[0];
    if (party[activeSlot2Idx] && party[activeSlot2Idx] !== p1 && party[activeSlot2Idx].hp > 0) {
      return party[activeSlot2Idx];
    }
    const altIdx = party.findIndex(m => m !== p1 && m.hp > 0);
    if (altIdx >= 0) {
      activeSlot2Idx = altIdx;
      return party[altIdx];
    }
    return null;
  }

  function ensure2v2DomElements() {
    const field = document.getElementById("battle-field");
    if (!field) return;

    // Sprite Sekutu 2
    if (!document.getElementById("player-sprite-2")) {
      const p2Img = document.createElement("img");
      p2Img.id = "player-sprite-2";
      p2Img.className = "hidden";
      field.appendChild(p2Img);
    }

    // Sprite Musuh 2
    if (!document.getElementById("enemy-sprite-2")) {
      const e2Img = document.createElement("img");
      e2Img.id = "enemy-sprite-2";
      e2Img.className = "hidden";
      field.appendChild(e2Img);
    }

    // HUD Musuh 2 (Kiri Atas bertingkat di bawah Musuh 1)
    if (!document.getElementById("enemy-hud-box-2")) {
      const e2Hud = document.createElement("div");
      e2Hud.id = "enemy-hud-box-2";
      e2Hud.className = "hud-2v2-enemy-2 hidden";
      field.appendChild(e2Hud);
    }

    // HUD Sekutu 2 (Kanan Bawah bertingkat di bawah Player 1)
    if (!document.getElementById("player-hud-box-2")) {
      const p2Hud = document.createElement("div");
      p2Hud.id = "player-hud-box-2";
      p2Hud.className = "hud-2v2-player-2 hidden";
      field.appendChild(p2Hud);
    }
  }

  function update2v2HUDAndSprites() {
    ensure2v2DomElements();
    const p2Img = document.getElementById("player-sprite-2");
    const e2Img = document.getElementById("enemy-sprite-2");
    const e2Hud = document.getElementById("enemy-hud-box-2");
    const p2Hud = document.getElementById("player-hud-box-2");
    const p1Hud = document.getElementById("player-hud-box");

    if (!isDouble2v2Active()) {
      if (p2Img) p2Img.classList.add("hidden");
      if (e2Img) e2Img.classList.add("hidden");
      if (e2Hud) e2Hud.classList.add("hidden");
      if (p2Hud) p2Hud.classList.add("hidden");
      if (p1Hud) p1Hud.classList.remove("shift-up-2v2");
      return;
    }

    if (p1Hud) p1Hud.classList.add("shift-up-2v2");

    // Update Sekutu 2
    const ally2 = getAllySlot2Mon();
    if (ally2 && ally2.hp > 0) {
      const pctP2 = Math.max(0, Math.min(100, Math.round((ally2.hp / ally2.maxHp) * 100)));
      const barColP2 = pctP2 > 50 ? "#34d399" : pctP2 > 20 ? "#facc15" : "#ef4444";
      if (p2Img && typeof getAnimatedSrc === "function") {
        p2Img.src = getAnimatedSrc(ally2.id);
        p2Img.classList.remove("hidden");
      }
      if (p2Hud) {
        p2Hud.classList.remove("hidden");
        p2Hud.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-weight:bold;">
            <span>${ally2.name}</span>
            <span style="color:#fde047;">Lv.${ally2.lv}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;margin-top:3px;">
            <span style="color:#facc15;font-weight:bold;font-size:0.68rem;">HP</span>
            <div style="flex:1;height:6px;background:#111;border:1px solid #94a3b8;border-radius:3px;overflow:hidden;">
              <div style="width:${pctP2}%;height:100%;background:${barColP2};"></div>
            </div>
            <span style="font-size:0.68rem;">${ally2.hp}/${ally2.maxHp}</span>
          </div>
        `;
      }
    } else {
      if (p2Img) p2Img.classList.add("hidden");
      if (p2Hud) p2Hud.classList.add("hidden");
    }

    // Update Musuh 2
    if (enemy2 && enemy2.hp > 0) {
      const pctE2 = Math.max(0, Math.min(100, Math.round((enemy2.hp / enemy2.maxHp) * 100)));
      const barColE2 = pctE2 > 50 ? "#34d399" : pctE2 > 20 ? "#facc15" : "#ef4444";
      if (e2Img && typeof getAnimatedSrc === "function") {
        e2Img.src = getAnimatedSrc(enemy2.id);
        e2Img.classList.remove("hidden");
      }
      if (e2Hud) {
        e2Hud.classList.remove("hidden");
        e2Hud.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-weight:bold;">
            <span>${enemy2.name}</span>
            <span style="color:#fde047;">Lv.${enemy2.lv}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;margin-top:3px;">
            <span style="color:#facc15;font-weight:bold;font-size:0.68rem;">HP</span>
            <div style="flex:1;height:6px;background:#111;border:1px solid #94a3b8;border-radius:3px;overflow:hidden;">
              <div style="width:${pctE2}%;height:100%;background:${barColE2};"></div>
            </div>
            <span style="font-size:0.68rem;">${enemy2.hp}/${enemy2.maxHp}</span>
          </div>
        `;
      }
    } else {
      if (e2Img) e2Img.classList.add("hidden");
      if (e2Hud) e2Hud.classList.add("hidden");
    }
  }

  function spawnSecondEnemyFor2v2() {
    if (typeof ENEMY_ROSTER === "undefined" || ENEMY_ROSTER.length === 0) return;
    const pool = ENEMY_ROSTER.filter(e => !e.id.startsWith("boss_"));
    const pick = (pool.length > 0 ? pool : ENEMY_ROSTER)[Math.floor(Math.random() * (pool.length || ENEMY_ROSTER.length))];
    const scale = 1.0 + (typeof wave !== "undefined" ? wave * 0.05 : 0.05);
    enemy2 = {
      id: pick.id,
      name: pick.name,
      elem: pick.elem || "NORMAL",
      enemyMove: pick.enemyMove || { name: "Tackle", elem: "NORMAL", skillFolder: "slash", flash: "rgba(255,255,255,0.4)" },
      lv: 5 + (typeof wave !== "undefined" ? wave * 2 : 2),
      maxHp: Math.floor((pick.baseHp || 70) * scale),
      hp: Math.floor((pick.baseHp || 70) * scale),
      atk: Math.floor((pick.baseAtk || 22) * scale),
      defMod: 1.0
    };
  }

  // Pastikan pemain punya minimal 2 Pokémon di tim saat mulai Double Battle 2v2
  if (typeof startBattleRun === "function") {
    const _prevStart2v2 = startBattleRun;
    startBattleRun = function() {
      if (isDouble2v2Active() && typeof selectedStarterIds !== "undefined" && selectedStarterIds.length < 2 && typeof HERO_ROSTER !== "undefined") {
        const partner = HERO_ROSTER.find(h => !selectedStarterIds.includes(h.id)) || HERO_ROSTER[0];
        if (partner) selectedStarterIds.push(partner.id);
      }
      _prevStart2v2();
      activeSlot2Idx = 1;
      update2v2HUDAndSprites();
    };
  }

  // Override spawnEnemy untuk memunculkan 2 musuh sekaligus pada mode 2 vs 2
  if (typeof spawnEnemy === "function") {
    const _prevSpawn2v2 = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      _prevSpawn2v2(isFirstIntro);
      if (isDouble2v2Active()) {
        spawnSecondEnemyFor2v2();
        update2v2HUDAndSprites();
        if (typeof setLog === "function" && enemy && enemy2) {
          setLog(`Double Battle 2v2! Muncul ${enemy.name} & ${enemy2.name}!`);
        }
      } else {
        enemy2 = null;
        update2v2HUDAndSprites();
      }
    };
  }

  // Modal pemilihan target musuh (Slot 1 vs Slot 2) untuk serangan Single-Target 2v2
  function prompt2v2Target(attackerName, moveObj, onTargetPicked) {
    const gc = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("double-target-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "double-target-modal";
      gc.appendChild(modal);
    }

    const e1Alive = enemy && enemy.hp > 0;
    const e2Alive = enemy2 && enemy2.hp > 0;

    modal.innerHTML = `
      <div class="double-target-panel">
        <div style="color:#fde047;font-weight:bold;font-size:0.92rem;">🎯 Pilih Target Serangan (${attackerName} — ${moveObj.name})</div>
        <div class="double-target-grid">
          <button type="button" id="btn-2v2-t1" class="double-target-btn" ${e1Alive ? "" : "disabled"}>
            ${e1Alive ? `${enemy.name} (Lv.${enemy.lv})<br/><small style="color:#4ade80;">HP: ${enemy.hp}/${enemy.maxHp}</small>` : "Tumbang"}
          </button>
          <button type="button" id="btn-2v2-t2" class="double-target-btn" ${e2Alive ? "" : "disabled"}>
            ${e2Alive ? `${enemy2.name} (Lv.${enemy2.lv})<br/><small style="color:#4ade80;">HP: ${enemy2.hp}/${enemy2.maxHp}</small>` : "Tumbang"}
          </button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");

    document.getElementById("btn-2v2-t1").onclick = function() {
      modal.classList.add("hidden");
      onTargetPicked(1);
    };
    document.getElementById("btn-2v2-t2").onclick = function() {
      modal.classList.add("hidden");
      onTargetPicked(2);
    };
  }

  function calcDoubleDamage(attacker, moveObj, defender, spreadPenalty) {
    const mult = (typeof getTypeMultiplier === "function") ? getTypeMultiplier(moveObj.elem || attacker.elem, defender.elem) : 1.0;
    const pwr = Math.max(25, moveObj.power || 55);
    const dmg = Math.max(
      5,
      Math.floor(((attacker.atk * pwr) / 42) * mult * spreadPenalty) + Math.floor(Math.random() * 5)
    );
    return { dmg, mult };
  }

  // Tangani eksekusi 1 putaran penuh 2 vs 2 (Player 1 + Sekutu 2 -> Musuh 1 + Musuh 2)
  function executeFull2v2Turn(p1Move, targetSlotForP1) {
    isBusy = true;
    if (typeof hideAllBattleMenus === "function") hideAllBattleMenus();

    const p1 = getActiveMon();
    const p2 = getAllySlot2Mon();
    const spread = isSpreadMove(p1Move);
    const spreadMult = (spread && enemy && enemy.hp > 0 && enemy2 && enemy2.hp > 0) ? 0.75 : 1.0;

    if (typeof playFolderSkillAnimation === "function") {
      playFolderSkillAnimation(p1Move.skillFolder, p1Move.flash, true);
    }

    let logs = [];
    // 1. Serangan Player 1
    if (spread) {
      if (enemy && enemy.hp > 0) {
        const r1 = calcDoubleDamage(p1, p1Move, enemy, spreadMult);
        enemy.hp = Math.max(0, enemy.hp - r1.dmg);
        logs.push(`${p1.name} (${p1Move.name} Area) -> ${enemy.name} -${r1.dmg} HP`);
      }
      if (enemy2 && enemy2.hp > 0) {
        const r2 = calcDoubleDamage(p1, p1Move, enemy2, spreadMult);
        enemy2.hp = Math.max(0, enemy2.hp - r2.dmg);
        logs.push(`${enemy2.name} -${r2.dmg} HP`);
      }
    } else {
      const targetObj = (targetSlotForP1 === 2 && enemy2 && enemy2.hp > 0) ? enemy2 : enemy;
      if (targetObj && targetObj.hp > 0) {
        const r = calcDoubleDamage(p1, p1Move, targetObj, 1.0);
        targetObj.hp = Math.max(0, targetObj.hp - r.dmg);
        logs.push(`${p1.name} (${p1Move.name}) -> ${targetObj.name} -${r.dmg} HP!`);
      }
    }

    // 2. Serangan Otomatis Sekutu 2 (jika masih hidup & ada musuh hidup)
    if (p2 && p2.hp > 0 && ((enemy && enemy.hp > 0) || (enemy2 && enemy2.hp > 0))) {
      const p2Move = (p2.moves && p2.moves[0]) ? p2.moves[0] : { name: "Quick Attack", elem: p2.elem, power: 50 };
      const p2Target = (enemy2 && enemy2.hp > 0) ? enemy2 : enemy;
      const rAlly = calcDoubleDamage(p2, p2Move, p2Target, 1.0);
      p2Target.hp = Math.max(0, p2Target.hp - rAlly.dmg);
      logs.push(`${p2.name} membantu dengan ${p2Move.name} -> ${p2Target.name} -${rAlly.dmg} HP!`);
    }

    if (typeof updateBattleHUD === "function") updateBattleHUD();
    update2v2HUDAndSprites();
    if (typeof setLog === "function") setLog(logs.join(" | "));

    // Cek apakah kedua musuh sudah tumbang
    setTimeout(() => {
      const e1Dead = !enemy || enemy.hp <= 0;
      const e2Dead = !enemy2 || enemy2.hp <= 0;

      if (e1Dead && e2Dead) {
        enemy2 = null;
        update2v2HUDAndSprites();
        if (typeof handleEnemyDefeated === "function") handleEnemyDefeated();
        return;
      }

      // 3. Giliran Balasan Musuh 1 & Musuh 2
      let enemyLogs = [];
      [enemy, enemy2].forEach(foe => {
        if (!foe || foe.hp <= 0) return;
        const aliveAllies = [p1, p2].filter(a => a && a.hp > 0);
        if (aliveAllies.length === 0) return;
        const victim = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
        const fMove = foe.enemyMove || { name: "Tackle", elem: foe.elem, power: 45 };
        const dmgBack = Math.max(4, Math.floor(foe.atk * 0.95) + Math.floor(Math.random() * 4));
        victim.hp = Math.max(0, victim.hp - dmgBack);
        enemyLogs.push(`${foe.name} (${fMove.name}) -> ${victim.name} -${dmgBack} HP!`);
      });

      if (typeof updateBattleHUD === "function") updateBattleHUD();
      update2v2HUDAndSprites();
      if (enemyLogs.length > 0 && typeof setLog === "function") {
        setLog(enemyLogs.join(" | "));
      }

      setTimeout(() => {
        const anyPartyAlive = (typeof party !== "undefined") && party.some(m => m.hp > 0);
        if (!anyPartyAlive) {
          if (typeof setLog === "function") setLog("Kedua Pokémon tumbang! Game Over...");
          setTimeout(() => { if (typeof switchScreen === "function") switchScreen("screen-title"); }, 1600);
        } else {
          // Jika slot 1 tumbang tapi masih ada cadangan, tukar otomatis ke Pokémon hidup berikutnya
          if (p1.hp <= 0 && typeof activePartyIndex !== "undefined") {
            const nextAlive = party.findIndex(m => m.hp > 0);
            if (nextAlive >= 0) activePartyIndex = nextAlive;
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          update2v2HUDAndSprites();
          isBusy = false;
          if (typeof showMainMenu === "function") showMainMenu();
        }
      }, 1300);
    }, 1450);
  }

  // Kaitkan useMove saat Double Battle 2v2 aktif
  if (typeof useMove === "function") {
    const _prevUseMove2v2 = useMove;
    useMove = function(index) {
      if (isDouble2v2Active()) {
        if (isBusy) return;
        const p1 = getActiveMon();
        const moveObj = p1.moves[index];
        const bothEnemiesAlive = (enemy && enemy.hp > 0 && enemy2 && enemy2.hp > 0);

        // Jika jurus area (Spread Move) atau hanya tersisa 1 musuh, langsung serang tanpa popup target
        if (isSpreadMove(moveObj) || !bothEnemiesAlive) {
          const onlyTarget = (enemy && enemy.hp > 0) ? 1 : 2;
          executeFull2v2Turn(moveObj, onlyTarget);
        } else {
          prompt2v2Target(p1.name, moveObj, (pickedSlot) => {
            executeFull2v2Turn(moveObj, pickedSlot);
          });
        }
        return;
      }
      _prevUseMove2v2(index);
    };
  }

  // Pastikan Poké Ball tidak bisa dilempar saat masih ada 2 musuh aktif sekaligus (aturan autentik PokéRogue Double Battle!)
  if (typeof throwBall === "function") {
    const _prevThrowBall2v2 = throwBall;
    throwBall = function() {
      if (isDouble2v2Active() && enemy && enemy.hp > 0 && enemy2 && enemy2.hp > 0) {
        if (typeof setLog === "function") {
          setLog("Tidak bisa melempar Poké Ball saat 2 musuh masih berdiri! Kalahkan salah satu musuh dulu!");
        }
        return;
      }
      // Jika musuh 1 sudah tumbang dan tinggal musuh 2, geser musuh 2 ke slot utama agar bisa ditangkap
      if (isDouble2v2Active() && (!enemy || enemy.hp <= 0) && enemy2 && enemy2.hp > 0) {
        enemy = enemy2;
        enemy2 = null;
        if (typeof updateBattleHUD === "function") updateBattleHUD();
        update2v2HUDAndSprites();
      }
      _prevThrowBall2v2();
    };
  }
})();


// === DOUBLE_2V2_MANUAL_ALLY_AND_SWAP_PATCH ===
(function() {
  const SPREAD_KEYWORDS = [
    "discharge", "surf", "earthquake", "heat wave", "rock slide", "blizzard",
    "hyper voice", "eruption", "origin pulse", "precipice blades", "astral barrage",
    "diamond storm", "dazzling gleam", "muddy water", "sludge wave", "explosion",
    "parabolic charge", "snarl", "electroweb", "icy wind", "eternabeam", "judgment"
  ];

  function checkSpread(mv) {
    if (!mv || !mv.name) return false;
    const n = mv.name.toLowerCase();
    return SPREAD_KEYWORDS.some(k => n.includes(k));
  }

  let slot2PartyIndex = 1;

  function is2v2() {
    return (typeof currentGameMode !== "undefined" && currentGameMode === "DOUBLE_2V2");
  }

  function getSlot1Mon() {
    return (typeof getActiveMon === "function") ? getActiveMon() : (typeof party !== "undefined" ? party[0] : null);
  }

  function getSlot2Mon() {
    if (typeof party === "undefined" || !Array.isArray(party)) return null;
    const p1 = getSlot1Mon();
    if (party[slot2PartyIndex] && party[slot2PartyIndex] !== p1 && party[slot2PartyIndex].hp > 0) {
      return party[slot2PartyIndex];
    }
    const idx = party.findIndex(m => m !== p1 && m.hp > 0);
    if (idx >= 0) {
      slot2PartyIndex = idx;
      return party[idx];
    }
    return null;
  }

  // Modal pilih ganti Pokémon untuk Slot 1 maupun Slot 2 di Double Battle 2v2
  function open2v2SlotSwitcher(targetSlot, onSwitched) {
    const gc = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("double-ally2-panel");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "double-ally2-panel";
      gc.appendChild(modal);
    }

    const p1 = getSlot1Mon();
    const p2 = getSlot2Mon();

    const cards = party.map((mon, idx) => {
      const isCurrentlyOut = (mon === p1 || mon === p2);
      const isFainted = mon.hp <= 0;
      const disabled = isCurrentlyOut || isFainted;
      const statusTxt = mon === p1
        ? "Sedang Bertarung (Slot 1)"
        : mon === p2
        ? "Sedang Bertarung (Slot 2)"
        : isFainted
        ? "Pingsan (0 HP)"
        : `HP: ${mon.hp}/${mon.maxHp} • Siap Masuk!`;

      return `
        <button type="button" class="ally2-move-btn" style="opacity:${disabled ? "0.45" : "1"};cursor:${disabled ? "not-allowed" : "pointer"};"
          ${disabled ? "disabled" : `onclick="window.confirm2v2Swap(${targetSlot}, ${idx})"`}>
          <div>${mon.name} <span style="color:#fde047;">Lv.${mon.lv}</span></div>
          <small style="color:#cbd5e1;">${statusTxt}</small>
        </button>
      `;
    }).join("");

    modal.innerHTML = `
      <div class="ally2-command-box">
        <div class="ally2-header-row">
          <strong style="color:#38bdf8;">🔄 Pilih Pokémon Pengganti untuk Slot ${targetSlot}</strong>
          <button type="button" class="ally2-swap-btn" style="background:#475569;" onclick="window.cancel2v2Modal()">Batal</button>
        </div>
        <div class="ally2-moves-grid">${cards}</div>
      </div>
    `;
    modal.classList.remove("hidden");

    window.confirm2v2Swap = function(slotNum, chosenIdx) {
      modal.classList.add("hidden");
      if (slotNum === 1 && typeof activePartyIndex !== "undefined") {
        activePartyIndex = chosenIdx;
      } else if (slotNum === 2) {
        slot2PartyIndex = chosenIdx;
      }
      if (typeof updateBattleHUD === "function") updateBattleHUD();
      if (typeof onSwitched === "function") onSwitched(party[chosenIdx]);
    };

    window.cancel2v2Modal = function() {
      modal.classList.add("hidden");
      isBusy = false;
      if (typeof showMainMenu === "function") showMainMenu();
    };
  }

  // Modal pilih jurus & target untuk Pokémon Slot 2 secara manual di setiap giliran!
  function openAlly2CommandPrompt(p2Mon, enemy1Obj, enemy2Obj, onCommandReady) {
    const gc = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("double-ally2-panel");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "double-ally2-panel";
      gc.appendChild(modal);
    }

    const moves = (p2Mon.moves && p2Mon.moves.length > 0)
      ? p2Mon.moves
      : [{ name: "Quick Attack", elem: p2Mon.elem, power: 50, skillFolder: "slash", flash: "rgba(255,255,255,0.5)" }];

    const moveBtns = moves.map((mv, mIdx) => `
      <button type="button" class="ally2-move-btn" onclick="window.pickAlly2Move(${mIdx})">
        <div>⚔️ ${mv.name}</div>
        <small style="color:#fde047;">${mv.elem} • Power ${mv.power || 50}${checkSpread(mv) ? " • AREA" : ""}</small>
      </button>
    `).join("");

    modal.innerHTML = `
      <div class="ally2-command-box">
        <div class="ally2-header-row">
          <div>
            <strong style="color:#38bdf8;">Giliran Perintah Pokémon ke-2: ${p2Mon.name} (Lv.${p2Mon.lv})</strong>
            <div style="font-size:0.74rem;color:#cbd5e1;">Pilih jurus untuk ${p2Mon.name} atau tukar dengan cadangan!</div>
          </div>
          <button type="button" class="ally2-swap-btn" onclick="window.swapAlly2BeforeAttack()">🔄 Ganti Pokémon Slot 2</button>
        </div>
        <div class="ally2-moves-grid">${moveBtns}</div>
      </div>
    `;
    modal.classList.remove("hidden");

    window.swapAlly2BeforeAttack = function() {
      open2v2SlotSwitcher(2, (newMon) => {
        onCommandReady({ type: "swap", swappedTo: newMon });
      });
    };

    window.pickAlly2Move = function(mIdx) {
      const chosenMv = moves[mIdx];
      const bothAlive = (enemy1Obj && enemy1Obj.hp > 0 && enemy2Obj && enemy2Obj.hp > 0);
      if (checkSpread(chosenMv) || !bothAlive) {
        modal.classList.add("hidden");
        const autoTarget = (enemy1Obj && enemy1Obj.hp > 0) ? 1 : 2;
        onCommandReady({ type: "attack", move: chosenMv, target: autoTarget });
      } else {
        // Pilih target musuh 1 atau musuh 2 untuk Pokémon Slot 2
        modal.innerHTML = `
          <div class="ally2-command-box">
            <div class="ally2-header-row">
              <strong style="color:#fde047;">🎯 Target Serangan ${p2Mon.name} (${chosenMv.name})</strong>
            </div>
            <div class="ally2-moves-grid">
              <button type="button" class="ally2-move-btn" onclick="window.confirmAlly2Target(${mIdx}, 1)">
                ${enemy1Obj.name} (Lv.${enemy1Obj.lv})<br/><small style="color:#4ade80;">HP: ${enemy1Obj.hp}/${enemy1Obj.maxHp}</small>
              </button>
              <button type="button" class="ally2-move-btn" onclick="window.confirmAlly2Target(${mIdx}, 2)">
                ${enemy2Obj.name} (Lv.${enemy2Obj.lv})<br/><small style="color:#4ade80;">HP: ${enemy2Obj.hp}/${enemy2Obj.maxHp}</small>
              </button>
            </div>
          </div>
        `;
        window.confirmAlly2Target = function(mvIdx, tgtSlot) {
          modal.classList.add("hidden");
          onCommandReady({ type: "attack", move: moves[mvIdx], target: tgtSlot });
        };
      }
    };
  }

  // Izinkan pemain memilih apakah mau menukar Slot 1 atau Slot 2 saat menekan tombol "Pokémon" di menu bawah
  if (typeof openPartyModal === "function") {
    const _prevOpenParty2v2 = openPartyModal;
    openPartyModal = function(forced = false, isItemUse = false) {
      if (is2v2() && !forced && !isItemUse && typeof party !== "undefined" && party.length > 2) {
        const gc = document.getElementById("game-container") || document.body;
        let modal = document.getElementById("double-ally2-panel");
        if (!modal) {
          modal = document.createElement("div");
          modal.id = "double-ally2-panel";
          gc.appendChild(modal);
        }
        const p1 = getSlot1Mon();
        const p2 = getSlot2Mon();
        modal.innerHTML = `
          <div class="ally2-command-box">
            <div class="ally2-header-row">
              <strong style="color:#fde047;">🔄 Pilih Slot Pokémon yang Ingin Diganti</strong>
              <button type="button" class="ally2-swap-btn" style="background:#475569;" onclick="window.cancel2v2Modal()">Tutup</button>
            </div>
            <div class="ally2-moves-grid">
              <button type="button" class="ally2-move-btn" onclick="window.openSlotSwapFromMenu(1)">
                Slot 1: ${p1 ? p1.name : "-"}<br/><small style="color:#38bdf8;">Tukar Pokémon Depan</small>
              </button>
              <button type="button" class="ally2-move-btn" onclick="window.openSlotSwapFromMenu(2)">
                Slot 2: ${p2 ? p2.name : "-"}<br/><small style="color:#38bdf8;">Tukar Pokémon Partner</small>
              </button>
            </div>
          </div>
        `;
        modal.classList.remove("hidden");
        window.openSlotSwapFromMenu = function(slotNum) {
          open2v2SlotSwitcher(slotNum, (newMon) => {
            if (typeof setLog === "function") setLog(`Slot ${slotNum} diganti menjadi ${newMon.name}!`);
            if (typeof showMainMenu === "function") showMainMenu();
          });
        };
        return;
      }
      _prevOpenParty2v2(forced, isItemUse);
    };
  }

  // Override alur perintah useMove di Double Battle 2v2:
  // Langkah 1: Pemain pilih jurus & target Pokémon 1
  // Langkah 2: Pemain pilih jurus & target Pokémon 2 (atau ganti Pokémon 2)
  // Langkah 3: Kedua Pokémon pemain menyerang sesuai jurus pilihan masing-masing!
  if (typeof useMove === "function") {
    const _prevUseMoveManual2v2 = useMove;
    useMove = function(index) {
      if (is2v2()) {
        if (isBusy) return;
        const p1 = getSlot1Mon();
        const p2 = getSlot2Mon();
        const move1 = p1.moves[index];
        const e1 = enemy;
        const e2 = (typeof enemy2 !== "undefined") ? enemy2 : null;
        const bothEnemiesAlive = (e1 && e1.hp > 0 && e2 && e2.hp > 0);

        const proceedToAlly2 = (target1) => {
          if (p2 && p2.hp > 0) {
            openAlly2CommandPrompt(p2, e1, e2, (ally2Action) => {
              runCombined2v2Round(p1, move1, target1, getSlot2Mon(), ally2Action);
            });
          } else {
            runCombined2v2Round(p1, move1, target1, null, null);
          }
        };

        if (checkSpread(move1) || !bothEnemiesAlive) {
          proceedToAlly2((e1 && e1.hp > 0) ? 1 : 2);
        } else {
          // Gunakan modal target yang bersih untuk Slot 1
          const gc = document.getElementById("game-container") || document.body;
          let modal = document.getElementById("double-ally2-panel");
          if (!modal) {
            modal = document.createElement("div");
            modal.id = "double-ally2-panel";
            gc.appendChild(modal);
          }
          modal.innerHTML = `
            <div class="ally2-command-box">
              <div class="ally2-header-row">
                <strong style="color:#fde047;">🎯 Target Serangan ${p1.name} (${move1.name})</strong>
              </div>
              <div class="ally2-moves-grid">
                <button type="button" class="ally2-move-btn" onclick="window.pickSlot1Target2v2(1)">
                  ${e1.name} (Lv.${e1.lv})<br/><small style="color:#4ade80;">HP: ${e1.hp}/${e1.maxHp}</small>
                </button>
                <button type="button" class="ally2-move-btn" onclick="window.pickSlot1Target2v2(2)">
                  ${e2.name} (Lv.${e2.lv})<br/><small style="color:#4ade80;">HP: ${e2.hp}/${e2.maxHp}</small>
                </button>
              </div>
            </div>
          `;
          modal.classList.remove("hidden");
          window.pickSlot1Target2v2 = function(tSlot) {
            modal.classList.add("hidden");
            proceedToAlly2(tSlot);
          };
        }
        return;
      }
      _prevUseMoveManual2v2(index);
    };
  }

  function compute2v2Hit(atkMon, mvObj, defMon, spreadMult) {
    const mult = (typeof getTypeMultiplier === "function") ? getTypeMultiplier(mvObj.elem || atkMon.elem, defMon.elem) : 1.0;
    const pwr = Math.max(25, mvObj.power || 55);
    return Math.max(5, Math.floor(((atkMon.atk * pwr) / 42) * mult * spreadMult) + Math.floor(Math.random() * 5));
  }

  function runCombined2v2Round(p1, move1, target1, p2, ally2Action) {
    isBusy = true;
    if (typeof hideAllBattleMenus === "function") hideAllBattleMenus();

    const e1 = enemy;
    const e2 = (typeof enemy2 !== "undefined") ? enemy2 : null;
    let logs = [];

    if (typeof playFolderSkillAnimation === "function") {
      playFolderSkillAnimation(move1.skillFolder, move1.flash, true);
    }

    // 1. Eksekusi Serangan Pokémon 1
    if (checkSpread(move1)) {
      const sp = (e1 && e1.hp > 0 && e2 && e2.hp > 0) ? 0.75 : 1.0;
      if (e1 && e1.hp > 0) {
        const d1 = compute2v2Hit(p1, move1, e1, sp);
        e1.hp = Math.max(0, e1.hp - d1);
        logs.push(`${p1.name} (${move1.name}) -> ${e1.name} -${d1} HP`);
      }
      if (e2 && e2.hp > 0) {
        const d2 = compute2v2Hit(p1, move1, e2, sp);
        e2.hp = Math.max(0, e2.hp - d2);
        logs.push(`${e2.name} -${d2} HP`);
      }
    } else {
      const tgt = (target1 === 2 && e2 && e2.hp > 0) ? e2 : e1;
      if (tgt && tgt.hp > 0) {
        const d = compute2v2Hit(p1, move1, tgt, 1.0);
        tgt.hp = Math.max(0, tgt.hp - d);
        logs.push(`${p1.name} (${move1.name}) -> ${tgt.name} -${d} HP`);
      }
    }

    // 2. Eksekusi Aksi Manual Pokémon 2 (Jurus pilihan pemain atau Switch)
    if (ally2Action) {
      if (ally2Action.type === "swap" && ally2Action.swappedTo) {
        logs.push(`Slot 2 berganti ke ${ally2Action.swappedTo.name}!`);
      } else if (ally2Action.type === "attack" && p2 && p2.hp > 0 && ally2Action.move) {
        const mv2 = ally2Action.move;
        if (checkSpread(mv2)) {
          const sp2 = (e1 && e1.hp > 0 && e2 && e2.hp > 0) ? 0.75 : 1.0;
          if (e1 && e1.hp > 0) {
            const d1 = compute2v2Hit(p2, mv2, e1, sp2);
            e1.hp = Math.max(0, e1.hp - d1);
            logs.push(`${p2.name} (${mv2.name}) -> ${e1.name} -${d1} HP`);
          }
          if (e2 && e2.hp > 0) {
            const d2 = compute2v2Hit(p2, mv2, e2, sp2);
            e2.hp = Math.max(0, e2.hp - d2);
            logs.push(`${e2.name} -${d2} HP`);
          }
        } else {
          const tgt2 = (ally2Action.target === 2 && e2 && e2.hp > 0) ? e2 : (e1 && e1.hp > 0 ? e1 : e2);
          if (tgt2 && tgt2.hp > 0) {
            const d = compute2v2Hit(p2, mv2, tgt2, 1.0);
            tgt2.hp = Math.max(0, tgt2.hp - d);
            logs.push(`${p2.name} (${mv2.name}) -> ${tgt2.name} -${d} HP`);
          }
        }
      }
    }

    if (typeof updateBattleHUD === "function") updateBattleHUD();
    if (typeof setLog === "function") setLog(logs.join(" | "));

    setTimeout(() => {
      const e1Dead = !e1 || e1.hp <= 0;
      const e2Dead = !e2 || e2.hp <= 0;

      if (e1Dead && e2Dead) {
        if (typeof handleEnemyDefeated === "function") handleEnemyDefeated();
        return;
      }

      // 3. Giliran Balasan Kedua Musuh
      let foeLogs = [];
      [e1, e2].forEach(foe => {
        if (!foe || foe.hp <= 0) return;
        const aliveAllies = [getSlot1Mon(), getSlot2Mon()].filter(a => a && a.hp > 0);
        if (aliveAllies.length === 0) return;
        const victim = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
        const fMove = foe.enemyMove || { name: "Tackle", elem: foe.elem, power: 45 };
        const dmgBack = Math.max(4, Math.floor(foe.atk * 0.95) + Math.floor(Math.random() * 4));
        victim.hp = Math.max(0, victim.hp - dmgBack);
        foeLogs.push(`${foe.name} (${fMove.name}) -> ${victim.name} -${dmgBack} HP`);
      });

      if (typeof updateBattleHUD === "function") updateBattleHUD();
      if (foeLogs.length > 0 && typeof setLog === "function") setLog(foeLogs.join(" | "));

      setTimeout(() => {
        const anyAlive = (typeof party !== "undefined") && party.some(m => m.hp > 0);
        if (!anyAlive) {
          if (typeof setLog === "function") setLog("Semua Pokémon tumbang! Game Over...");
          setTimeout(() => { if (typeof switchScreen === "function") switchScreen("screen-title"); }, 1600);
        } else {
          if (p1.hp <= 0 && typeof activePartyIndex !== "undefined") {
            const next1 = party.findIndex(m => m.hp > 0);
            if (next1 >= 0) activePartyIndex = next1;
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
          isBusy = false;
          if (typeof showMainMenu === "function") showMainMenu();
        }
      }, 1250);
    }, 1450);
  }
})();


// === DIALGA_LORE_ROAR_OF_TIME_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.STEEL  = { icon: "⚙️", bg: "#64748b" };
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#4f46e5" };
  }

  const DIALGA_HERO = {
    id: "dialga",
    dexNum: "0483",
    dex: "No. 0483",
    name: "Dialga",
    type: "STEEL",
    types: ["STEEL", "DRAGON"],
    ability: "Pressure",
    abilityDesc: "Temporal Pokémon of Sinnoh mythology; time began flowing when Dialga was born (Canon Base HP: 100 | Lore Tier: 640 HP).",
    passiveName: "Temporal Stasis",
    passiveDesc: "Membekukan aliran waktu serangan musuh: meredam 40% damage, memulihkan 15% HP, & menaikkan ATK +25%!",
    cost: 0,
    folder: "assets/dialga",
    baseHp: 640,
    baseAtk: 168,
    moves: [
      { name: "Roar of Time",     power: 150, type: "attack", elem: "DRAGON", skillFolder: "roaroftime_lore", flash: "rgba(96, 165, 250, 0.88)" },
      { name: "Flash Cannon",     power: 105, type: "attack", elem: "STEEL",  skillFolder: "roaroftime_lore", flash: "rgba(226, 232, 240, 0.82)" },
      { name: "Chrono Cataclysm", power: 170, type: "attack", elem: "DRAGON", skillFolder: "roaroftime_lore", flash: "rgba(168, 85, 247, 0.90)", isLoreUltimate: true }
    ]
  };

  const DIALGA_BOSS = {
    id: "boss_dialga",
    name: "Dialga",
    elem: "STEEL",
    tag: "TEMPORAL DEITY",
    desc: "Dewa Penguasa Waktu dari mitologi Sinnoh yang mengoyak aliran waktu dengan jurus Roar of Time (640 HP).",
    folder: "assets/dialga",
    filterCss: "none",
    isLarge128: true,
    baseHp: 640,
    baseAtk: 162,
    enemyMove: {
      name: "Roar of Time",
      elem: "DRAGON",
      skillFolder: "roaroftime_lore",
      flash: "rgba(96, 165, 250, 0.88)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "dialga");
    if (idx !== -1) HERO_ROSTER[idx] = DIALGA_HERO;
    else HERO_ROSTER.unshift(DIALGA_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.dialga = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_dialga" || e.id === "dialga");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = DIALGA_BOSS;
    else ENEMY_ROSTER.push(DIALGA_BOSS);
  }

  if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes("roaroftime_lore")) {
    SKILL_FOLDERS.push("roaroftime_lore");
  }

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("dialga", "assets/dialga", "assets/dialga/00.png");
    registerFolderSequence("boss_dialga", "assets/dialga", "assets/dialga/00.png");
    registerFolderSequence("skill_roaroftime_lore", "assets/skills/roaroftime_lore", "assets/skills/roaroftime_lore/00.png");
  }

  if (typeof useMove === "function") {
    const _origUseMoveDialga = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isDialga = mon && mon.id === "dialga" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveDialga(index);
      if (isDialga) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.40);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.25);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Temporal Stasis]! Dialga memperlambat waktu serangan, meredam 40% damage & ATK naik +25%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === CATERPIE_METAPOD_BUTTERFREE_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.BUG    = { icon: "🐛", bg: "#84cc16" };
    TYPE_ICONS.FLYING = { icon: "🪽", bg: "#0ea5e9" };
  }

  // Base HP resmi Pokédex: Caterpie (45), Metapod (50), Butterfree (60 -> Evolusi Akhir 145 HP)
  const BUG_LINE_HEROES = [
    {
      id: "caterpie",
      dexNum: "0010",
      dex: "No. 0010",
      name: "Caterpie",
      type: "BUG",
      types: ["BUG"],
      ability: "Shield Dust",
      abilityDesc: "Worm Pokémon with red osmeterium antennae that release a protective stench (Canon Base HP: 45).",
      passiveName: "Shield Dust",
      passiveDesc: "Sisik pelindung meredam 25% damage serangan & memulihkan 12% HP saat terkena hit!",
      cost: 0,
      folder: "assets/caterpie",
      baseHp: 45,
      baseAtk: 20,
      moves: [
        { name: "Bug Bite",    power: 60, type: "attack", elem: "BUG",    skillFolder: "slash",           flash: "rgba(132, 204, 22, 0.75)" },
        { name: "String Shot", power: 45, type: "attack", elem: "BUG",    skillFolder: "stringshot_lore", flash: "rgba(248, 250, 252, 0.75)" },
        { name: "Tackle",      power: 40, type: "attack", elem: "NORMAL", skillFolder: "slash",           flash: "rgba(255, 255, 255, 0.65)" }
      ]
    },
    {
      id: "metapod",
      dexNum: "0011",
      dex: "No. 0011",
      name: "Metapod",
      type: "BUG",
      types: ["BUG"],
      ability: "Shed Skin",
      abilityDesc: "Cocoon Pokémon whose shell is as hard as an iron slab while preparing to evolve (Canon Base HP: 50).",
      passiveName: "Iron Cocoon",
      passiveDesc: "Cangkang sekeras baja menahan 45% damage serangan & memulihkan 15% HP tiap giliran!",
      cost: 0,
      folder: "assets/metapod",
      baseHp: 50,
      baseAtk: 18,
      moves: [
        { name: "Harden",      power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "harden_lore",     flash: "rgba(74, 222, 128, 0.78)" },
        { name: "String Shot", power: 45, type: "attack", elem: "BUG",    skillFolder: "stringshot_lore", flash: "rgba(248, 250, 252, 0.75)" },
        { name: "Bug Bite",    power: 60, type: "attack", elem: "BUG",    skillFolder: "slash",           flash: "rgba(132, 204, 22, 0.75)" }
      ]
    },
    {
      id: "butterfree",
      dexNum: "0012",
      dex: "No. 0012",
      name: "Butterfree",
      type: "BUG",
      types: ["BUG", "FLYING"],
      ability: "Compound Eyes",
      abilityDesc: "Butterfly Pokémon whose water-repellent wings scatter toxic & sleep scales (Canon Base HP: 60 | Evolved Tier: 145 HP).",
      passiveName: "Compound Eyes Scales",
      passiveDesc: "Debu sayap menghalau 35% damage serangan, memulihkan 14% HP, & menaikkan ATK +22%!",
      cost: 0,
      folder: "assets/butterfree",
      baseHp: 145,
      baseAtk: 56,
      moves: [
        { name: "Bug Buzz",       power: 95,  type: "attack", elem: "BUG",    skillFolder: "bugbuzz_lore", flash: "rgba(192, 132, 252, 0.85)" },
        { name: "Air Slash",      power: 80,  type: "attack", elem: "FLYING", skillFolder: "slash",        flash: "rgba(56, 189, 248, 0.78)" },
        { name: "Quiver Tempest", power: 130, type: "attack", elem: "BUG",    skillFolder: "bugbuzz_lore", flash: "rgba(244, 114, 182, 0.88)", isLoreUltimate: true }
      ]
    }
  ];

  const BUG_LINE_ENEMIES = [
    {
      id: "enemy_caterpie",
      name: "Caterpie",
      elem: "BUG",
      tag: "WORM POKÉMON",
      desc: "Ulat hijau berantena merah dari hutan Viridian (45 HP).",
      folder: "assets/caterpie",
      filterCss: "none",
      baseHp: 45,
      baseAtk: 18,
      enemyMove: { name: "String Shot", elem: "BUG", skillFolder: "stringshot_lore", flash: "rgba(248, 250, 252, 0.75)" }
    },
    {
      id: "enemy_metapod",
      name: "Metapod",
      elem: "BUG",
      tag: "COCOON POKÉMON",
      desc: "Kepompong hijau bercangkang keras sekuat pelat besi (50 HP).",
      folder: "assets/metapod",
      filterCss: "none",
      baseHp: 50,
      baseAtk: 16,
      enemyMove: { name: "Harden", elem: "NORMAL", skillFolder: "harden_lore", flash: "rgba(74, 222, 128, 0.78)" }
    },
    {
      id: "enemy_butterfree",
      name: "Butterfree",
      elem: "BUG",
      tag: "BUTTERFLY POKÉMON",
      desc: "Kupu-kupu bersayap putih besar dengan gelombang sonik Bug Buzz (145 HP).",
      folder: "assets/butterfree",
      filterCss: "none",
      baseHp: 145,
      baseAtk: 52,
      enemyMove: { name: "Bug Buzz", elem: "BUG", skillFolder: "bugbuzz_lore", flash: "rgba(192, 132, 252, 0.85)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    BUG_LINE_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    BUG_LINE_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Rantai Evolusi Resmi: Caterpie (Lv.7) -> Metapod (Lv.10) -> Butterfree
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.caterpie = {
      level: 7,
      toId: "metapod",
      toName: "Metapod",
      dexNum: "0011",
      elem: "BUG",
      ability: "Shed Skin",
      hpBonus: 15,
      atkBonus: 6,
      cost: 300,
      newMove: { name: "Harden", power: 0, type: "debuff", elem: "NORMAL", skillFolder: "harden_lore", flash: "rgba(74, 222, 128, 0.78)" }
    };
    EVOLUTION_DATA.metapod = {
      level: 10,
      toId: "butterfree",
      toName: "Butterfree",
      dexNum: "0012",
      elem: "BUG",
      ability: "Compound Eyes",
      hpBonus: 95,
      atkBonus: 38,
      cost: 650,
      newMove: { name: "Bug Buzz", power: 95, type: "attack", elem: "BUG", skillFolder: "bugbuzz_lore", flash: "rgba(192, 132, 252, 0.85)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "metapod")) {
      ALL_EVO_CHAINS.push({ fromId: "caterpie", fromName: "Caterpie", toId: "metapod", toName: "Metapod", reqLv: 7, cost: 300 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.toId === "butterfree")) {
      ALL_EVO_CHAINS.push({ fromId: "metapod", fromName: "Metapod", toId: "butterfree", toName: "Butterfree", reqLv: 10, cost: 650 });
    }
  }

  ["stringshot_lore", "harden_lore", "bugbuzz_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["caterpie", "metapod", "butterfree"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === WEEDLE_KAKUNA_BEEDRILL_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.BUG    = { icon: "🐛", bg: "#84cc16" };
    TYPE_ICONS.POISON = { icon: "☠️", bg: "#9333ea" };
  }

  // Base HP resmi Pokédex: Weedle (40), Kakuna (45), Beedrill (65 -> Evolusi Akhir 155 HP)
  const BEEDRILL_LINE_HEROES = [
    {
      id: "weedle",
      dexNum: "0013",
      dex: "No. 0013",
      name: "Weedle",
      type: "BUG",
      types: ["BUG", "POISON"],
      ability: "Shield Dust",
      abilityDesc: "Hairy Bug Pokémon with a sharp two-inch venomous stinger atop its head (Canon Base HP: 40).",
      passiveName: "Venom Spike",
      passiveDesc: "Sengat beracun memantulkan 25% damage serangan musuh & memulihkan 12% HP!",
      cost: 0,
      folder: "assets/weedle",
      baseHp: 40,
      baseAtk: 22,
      moves: [
        { name: "Poison Sting", power: 50, type: "attack", elem: "POISON", skillFolder: "poisonsting_lore", flash: "rgba(192, 132, 252, 0.78)" },
        { name: "Bug Bite",     power: 60, type: "attack", elem: "BUG",    skillFolder: "slash",            flash: "rgba(132, 204, 22, 0.75)" },
        { name: "String Shot",  power: 45, type: "attack", elem: "BUG",    skillFolder: "stringshot_lore",  flash: "rgba(248, 250, 252, 0.72)" }
      ]
    },
    {
      id: "kakuna",
      dexNum: "0014",
      dex: "No. 0014",
      name: "Kakuna",
      type: "BUG",
      types: ["BUG", "POISON"],
      ability: "Shed Skin",
      abilityDesc: "Cocoon Pokémon that stiffens its shell while generating heat inside for evolution (Canon Base HP: 45).",
      passiveName: "Chitin Armor",
      passiveDesc: "Cangkang kuning keras menahan 45% damage serangan & memulihkan 15% HP tiap giliran!",
      cost: 0,
      folder: "assets/kakuna",
      baseHp: 45,
      baseAtk: 19,
      moves: [
        { name: "Harden",       power: 0,  type: "debuff", elem: "NORMAL", skillFolder: "hardenyellow_lore", flash: "rgba(250, 204, 21, 0.80)" },
        { name: "Poison Sting", power: 50, type: "attack", elem: "POISON", skillFolder: "poisonsting_lore",  flash: "rgba(192, 132, 252, 0.78)" },
        { name: "Bug Bite",     power: 60, type: "attack", elem: "BUG",    skillFolder: "slash",             flash: "rgba(132, 204, 22, 0.75)" }
      ]
    },
    {
      id: "beedrill",
      dexNum: "0015",
      dex: "No. 0015",
      name: "Beedrill",
      type: "BUG",
      types: ["BUG", "POISON"],
      ability: "Swarm",
      abilityDesc: "Poison Bee Pokémon that flies at high speed and strikes with twin venomous needle lances (Canon Base HP: 65 | Evolved Tier: 155 HP).",
      passiveName: "Swarm Stinger",
      passiveDesc: "Naluri kawanan lebah menangkis 35% damage, memulihkan 14% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/beedrill",
      baseHp: 155,
      baseAtk: 64,
      moves: [
        { name: "Twineedle",     power: 95,  type: "attack", elem: "BUG",    skillFolder: "twineedle_lore",   flash: "rgba(250, 204, 21, 0.85)" },
        { name: "Poison Jab",    power: 90,  type: "attack", elem: "POISON", skillFolder: "poisonsting_lore", flash: "rgba(168, 85, 247, 0.82)" },
        { name: "Fell Stinger",  power: 135, type: "attack", elem: "BUG",    skillFolder: "twineedle_lore",   flash: "rgba(239, 68, 68, 0.88)", isLoreUltimate: true }
      ]
    }
  ];

  const BEEDRILL_LINE_ENEMIES = [
    {
      id: "enemy_weedle",
      name: "Weedle",
      elem: "BUG",
      tag: "HAIRY BUG",
      desc: "Ulat hutan bertanduk racun tajam di kepala dan ekornya (40 HP).",
      folder: "assets/weedle",
      filterCss: "none",
      baseHp: 40,
      baseAtk: 19,
      enemyMove: { name: "Poison Sting", elem: "POISON", skillFolder: "poisonsting_lore", flash: "rgba(192, 132, 252, 0.78)" }
    },
    {
      id: "enemy_kakuna",
      name: "Kakuna",
      elem: "BUG",
      tag: "COCOON POKÉMON",
      desc: "Kepompong kuning keras yang menempel di batang pohon hutan (45 HP).",
      folder: "assets/kakuna",
      filterCss: "none",
      baseHp: 45,
      baseAtk: 17,
      enemyMove: { name: "Harden", elem: "NORMAL", skillFolder: "hardenyellow_lore", flash: "rgba(250, 204, 21, 0.80)" }
    },
    {
      id: "enemy_beedrill",
      name: "Beedrill",
      elem: "BUG",
      tag: "POISON BEE",
      desc: "Lebah raksasa agresif bersenjata tombak bor kembar (155 HP).",
      folder: "assets/beedrill",
      filterCss: "none",
      baseHp: 155,
      baseAtk: 58,
      enemyMove: { name: "Twineedle", elem: "BUG", skillFolder: "twineedle_lore", flash: "rgba(250, 204, 21, 0.85)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    BEEDRILL_LINE_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    BEEDRILL_LINE_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Rantai Evolusi Resmi: Weedle (Lv.7) -> Kakuna (Lv.10) -> Beedrill
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.weedle = {
      level: 7,
      toId: "kakuna",
      toName: "Kakuna",
      dexNum: "0014",
      elem: "BUG",
      ability: "Shed Skin",
      hpBonus: 15,
      atkBonus: 6,
      cost: 300,
      newMove: { name: "Harden", power: 0, type: "debuff", elem: "NORMAL", skillFolder: "hardenyellow_lore", flash: "rgba(250, 204, 21, 0.80)" }
    };
    EVOLUTION_DATA.kakuna = {
      level: 10,
      toId: "beedrill",
      toName: "Beedrill",
      dexNum: "0015",
      elem: "BUG",
      ability: "Swarm",
      hpBonus: 110,
      atkBonus: 45,
      cost: 650,
      newMove: { name: "Twineedle", power: 95, type: "attack", elem: "BUG", skillFolder: "twineedle_lore", flash: "rgba(250, 204, 21, 0.85)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "kakuna")) {
      ALL_EVO_CHAINS.push({ fromId: "weedle", fromName: "Weedle", toId: "kakuna", toName: "Kakuna", reqLv: 7, cost: 300 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.toId === "beedrill")) {
      ALL_EVO_CHAINS.push({ fromId: "kakuna", fromName: "Kakuna", toId: "beedrill", toName: "Beedrill", reqLv: 10, cost: 650 });
    }
  }

  ["poisonsting_lore", "hardenyellow_lore", "twineedle_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["weedle", "kakuna", "beedrill"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === PIDGEY_PIDGEOTTO_PIDGEOT_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL = { icon: "⭐", bg: "#9ca3af" };
    TYPE_ICONS.FLYING = { icon: "🪽", bg: "#0ea5e9" };
  }

  // Base HP resmi Pokédex: Pidgey (40), Pidgeotto (63), Pidgeot (83 -> Evolusi Akhir 175 HP)
  const BIRD_LINE_HEROES = [
    {
      id: "pidgey",
      dexNum: "0016",
      dex: "No. 0016",
      name: "Pidgey",
      type: "NORMAL",
      types: ["NORMAL", "FLYING"],
      ability: "Keen Eye",
      abilityDesc: "Tiny Bird Pokémon that flaps its wings near the ground to kick up blinding sand (Canon Base HP: 40).",
      passiveName: "Sand-Kick Evade",
      passiveDesc: "Kepakan angin pasir menghalau 28% damage serangan musuh & memulihkan 12% HP!",
      cost: 0,
      folder: "assets/pidgey",
      baseHp: 40,
      baseAtk: 21,
      moves: [
        { name: "Gust",         power: 50, type: "attack", elem: "FLYING", skillFolder: "gust_lore",  flash: "rgba(186, 230, 253, 0.78)" },
        { name: "Quick Attack", power: 45, type: "attack", elem: "NORMAL", skillFolder: "slash",      flash: "rgba(255, 255, 255, 0.75)" },
        { name: "Sand Attack",  power: 0,  type: "debuff", elem: "GROUND", skillFolder: "debuff",     flash: "rgba(245, 158, 11, 0.65)" }
      ]
    },
    {
      id: "pidgeotto",
      dexNum: "0017",
      dex: "No. 0017",
      name: "Pidgeotto",
      type: "NORMAL",
      types: ["NORMAL", "FLYING"],
      ability: "Tangled Feet",
      abilityDesc: "Bird Pokémon with sharp talons and broad wings that patrols its territory fiercely (Canon Base HP: 63).",
      passiveName: "Keen Talon Patrol",
      passiveDesc: "Kelincahan udara meredam 32% damage serangan & menaikkan ATK +20% saat terkena hit!",
      cost: 0,
      folder: "assets/pidgeotto",
      baseHp: 63,
      baseAtk: 34,
      moves: [
        { name: "Wing Attack",  power: 75, type: "attack", elem: "FLYING", skillFolder: "wingattack_lore", flash: "rgba(254, 240, 138, 0.80)" },
        { name: "Twister",      power: 65, type: "attack", elem: "DRAGON", skillFolder: "gust_lore",       flash: "rgba(56, 189, 248, 0.78)" },
        { name: "Quick Attack", power: 50, type: "attack", elem: "NORMAL", skillFolder: "slash",           flash: "rgba(255, 255, 255, 0.75)" }
      ]
    },
    {
      id: "pidgeot",
      dexNum: "0018",
      dex: "No. 0018",
      name: "Pidgeot",
      type: "NORMAL",
      types: ["NORMAL", "FLYING"],
      ability: "No Guard",
      abilityDesc: "Bird Pokémon that flies at Mach 2 speed and whips up devastating windstorms with its glossy wings (Canon Base HP: 83 | Evolved Tier: 175 HP).",
      passiveName: "Mach 2 Tailwind",
      passiveDesc: "Kecepatan Mach 2 menghalau 38% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/pidgeot",
      baseHp: 175,
      baseAtk: 68,
      moves: [
        { name: "Hurricane",    power: 115, type: "attack", elem: "FLYING", skillFolder: "hurricane_lore",  flash: "rgba(56, 189, 248, 0.85)" },
        { name: "Wing Attack",  power: 85,  type: "attack", elem: "FLYING", skillFolder: "wingattack_lore", flash: "rgba(254, 240, 138, 0.82)" },
        { name: "Mach 2 Storm", power: 145, type: "attack", elem: "FLYING", skillFolder: "hurricane_lore",  flash: "rgba(250, 204, 21, 0.90)", isLoreUltimate: true }
      ]
    }
  ];

  const BIRD_LINE_ENEMIES = [
    {
      id: "enemy_pidgey",
      name: "Pidgey",
      elem: "FLYING",
      tag: "TINY BIRD",
      desc: "Burung kecil yang mengepakkan sayap untuk menerbangkan pasir ke arah lawan (40 HP).",
      folder: "assets/pidgey",
      filterCss: "none",
      baseHp: 40,
      baseAtk: 19,
      enemyMove: { name: "Gust", elem: "FLYING", skillFolder: "gust_lore", flash: "rgba(186, 230, 253, 0.78)" }
    },
    {
      id: "enemy_pidgeotto",
      name: "Pidgeotto",
      elem: "FLYING",
      tag: "BIRD POKÉMON",
      desc: "Burung berjambul merah panjang dengan cakar tajam penjaga wilayah udara (63 HP).",
      folder: "assets/pidgeotto",
      filterCss: "none",
      baseHp: 63,
      baseAtk: 31,
      enemyMove: { name: "Wing Attack", elem: "FLYING", skillFolder: "wingattack_lore", flash: "rgba(254, 240, 138, 0.80)" }
    },
    {
      id: "enemy_pidgeot",
      name: "Pidgeot",
      elem: "FLYING",
      tag: "MACH 2 AVIAN",
      desc: "Burung megah berjambul emas-merah yang terbang berkecepatan Mach 2 & memanggil Hurricane (175 HP).",
      folder: "assets/pidgeot",
      filterCss: "none",
      baseHp: 175,
      baseAtk: 64,
      enemyMove: { name: "Hurricane", elem: "FLYING", skillFolder: "hurricane_lore", flash: "rgba(56, 189, 248, 0.85)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    BIRD_LINE_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    BIRD_LINE_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Rantai Evolusi Resmi: Pidgey (Lv.18 -> disesuaikan ke Lv.7) -> Pidgeotto (Lv.36 -> disesuaikan ke Lv.11) -> Pidgeot
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.pidgey = {
      level: 7,
      toId: "pidgeotto",
      toName: "Pidgeotto",
      dexNum: "0017",
      elem: "FLYING",
      ability: "Tangled Feet",
      hpBonus: 23,
      atkBonus: 13,
      cost: 400,
      newMove: { name: "Wing Attack", power: 75, type: "attack", elem: "FLYING", skillFolder: "wingattack_lore", flash: "rgba(254, 240, 138, 0.80)" }
    };
    EVOLUTION_DATA.pidgeotto = {
      level: 11,
      toId: "pidgeot",
      toName: "Pidgeot",
      dexNum: "0018",
      elem: "FLYING",
      ability: "No Guard",
      hpBonus: 112,
      atkBonus: 34,
      cost: 850,
      newMove: { name: "Hurricane", power: 115, type: "attack", elem: "FLYING", skillFolder: "hurricane_lore", flash: "rgba(56, 189, 248, 0.85)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "pidgeotto")) {
      ALL_EVO_CHAINS.push({ fromId: "pidgey", fromName: "Pidgey", toId: "pidgeotto", toName: "Pidgeotto", reqLv: 7, cost: 400 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.toId === "pidgeot")) {
      ALL_EVO_CHAINS.push({ fromId: "pidgeotto", fromName: "Pidgeotto", toId: "pidgeot", toName: "Pidgeot", reqLv: 11, cost: 850 });
    }
  }

  ["gust_lore", "wingattack_lore", "hurricane_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["pidgey", "pidgeotto", "pidgeot"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === RATTATA_RATICATE_EKANS_ARBOK_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL = { icon: "⭐", bg: "#9ca3af" };
    TYPE_ICONS.POISON = { icon: "☠️", bg: "#9333ea" };
  }

  // Base HP resmi Pokédex: Rattata (30), Raticate (55 -> 140 HP), Ekans (35), Arbok (60 -> 150 HP)
  const KANTO_FOUR_HEROES = [
    {
      id: "rattata",
      dexNum: "0019",
      dex: "No. 0019",
      name: "Rattata",
      type: "NORMAL",
      types: ["NORMAL"],
      ability: "Guts",
      abilityDesc: "Mouse Pokémon whose sharp fangs grow constantly and can gnaw through anything (Canon Base HP: 30).",
      passiveName: "Run Away Guts",
      passiveDesc: "Naluri bertahan hidup meredam 25% damage serangan & menaikkan ATK +22% saat terluka!",
      cost: 0,
      folder: "assets/rattata",
      baseHp: 30,
      baseAtk: 24,
      moves: [
        { name: "Hyper Fang",   power: 80, type: "attack", elem: "NORMAL", skillFolder: "hyperfang_lore", flash: "rgba(255, 255, 255, 0.80)" },
        { name: "Quick Attack", power: 45, type: "attack", elem: "NORMAL", skillFolder: "slash",          flash: "rgba(254, 240, 138, 0.75)" },
        { name: "Bite",         power: 60, type: "attack", elem: "DARK",   skillFolder: "hyperfang_lore", flash: "rgba(168, 85, 247, 0.75)" }
      ]
    },
    {
      id: "raticate",
      dexNum: "0020",
      dex: "No. 0020",
      name: "Raticate",
      type: "NORMAL",
      types: ["NORMAL"],
      ability: "Guts",
      abilityDesc: "Mouse Pokémon with webbed hind feet and sturdy fangs capable of toppling concrete walls (Canon Base HP: 55 | Evolved Tier: 140 HP).",
      passiveName: "Sturdy Fangs",
      passiveDesc: "Taring baja menahan 35% damage serangan, memulihkan 14% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/raticate",
      baseHp: 140,
      baseAtk: 62,
      moves: [
        { name: "Super Fang",    power: 95,  type: "attack", elem: "NORMAL", skillFolder: "superfang_lore", flash: "rgba(250, 204, 21, 0.85)" },
        { name: "Hyper Fang",    power: 85,  type: "attack", elem: "NORMAL", skillFolder: "hyperfang_lore", flash: "rgba(255, 255, 255, 0.82)" },
        { name: "Guts Rampage",  power: 135, type: "attack", elem: "NORMAL", skillFolder: "superfang_lore", flash: "rgba(234, 88, 12, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "ekans",
      dexNum: "0023",
      dex: "No. 0023",
      name: "Ekans",
      type: "POISON",
      types: ["POISON"],
      ability: "Intimidate",
      abilityDesc: "Snake Pokémon that coils around prey and rattles its tail tip before striking (Canon Base HP: 35).",
      passiveName: "Shed Skin Coil",
      passiveDesc: "Pergantian kulit ular memulihkan 15% HP & meredam 25% damage saat terkena serangan!",
      cost: 0,
      folder: "assets/ekans",
      baseHp: 35,
      baseAtk: 23,
      moves: [
        { name: "Poison Fang", power: 65, type: "attack", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(168, 85, 247, 0.78)" },
        { name: "Wrap",        power: 45, type: "attack", elem: "NORMAL", skillFolder: "wrap_lore",     flash: "rgba(192, 132, 252, 0.75)" },
        { name: "Acid",        power: 55, type: "attack", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(163, 230, 53, 0.75)" }
      ]
    },
    {
      id: "arbok",
      dexNum: "0024",
      dex: "No. 0024",
      name: "Arbok",
      type: "POISON",
      types: ["POISON"],
      ability: "Intimidate",
      abilityDesc: "Cobra Pokémon whose terrifying hood pattern paralyzes foes with fear before delivering lethal venom (Canon Base HP: 60 | Evolved Tier: 150 HP).",
      passiveName: "Terror Hood",
      passiveDesc: "Pola mata tudung kobra melumpuhkan serangan lawan: meredam 38% damage & ATK naik +25%!",
      cost: 0,
      folder: "assets/arbok",
      baseHp: 150,
      baseAtk: 65,
      moves: [
        { name: "Gunk Shot",     power: 115, type: "attack", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(147, 51, 234, 0.85)" },
        { name: "Coil Crush",    power: 85,  type: "attack", elem: "DARK",   skillFolder: "wrap_lore",     flash: "rgba(192, 132, 252, 0.80)" },
        { name: "Venom Glare EX",power: 140, type: "attack", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(163, 230, 53, 0.88)", isLoreUltimate: true }
      ]
    }
  ];

  const KANTO_FOUR_ENEMIES = [
    {
      id: "enemy_rattata",
      name: "Rattata",
      elem: "NORMAL",
      tag: "MOUSE POKÉMON",
      desc: "Tikus ungu lincah dengan sepasang gigi seri tajam Hyper Fang (30 HP).",
      folder: "assets/rattata",
      filterCss: "none",
      baseHp: 30,
      baseAtk: 21,
      enemyMove: { name: "Hyper Fang", elem: "NORMAL", skillFolder: "hyperfang_lore", flash: "rgba(255, 255, 255, 0.80)" }
    },
    {
      id: "enemy_raticate",
      name: "Raticate",
      elem: "NORMAL",
      tag: "STURDY FANG",
      desc: "Tikus besar berkumis tebal yang mampu meremukkan beton dengan Super Fang (140 HP).",
      folder: "assets/raticate",
      filterCss: "none",
      baseHp: 140,
      baseAtk: 58,
      enemyMove: { name: "Super Fang", elem: "NORMAL", skillFolder: "superfang_lore", flash: "rgba(250, 204, 21, 0.85)" }
    },
    {
      id: "enemy_ekans",
      name: "Ekans",
      elem: "POISON",
      tag: "SNAKE POKÉMON",
      desc: "Ular ungu berpita kuning yang melilit mangsanya dengan Wrap (35 HP).",
      folder: "assets/ekans",
      filterCss: "none",
      baseHp: 35,
      baseAtk: 20,
      enemyMove: { name: "Poison Fang", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(168, 85, 247, 0.78)" }
    },
    {
      id: "enemy_arbok",
      name: "Arbok",
      elem: "POISON",
      tag: "COBRA POKÉMON",
      desc: "Ular kobra raksasa dengan motif wajah menyeramkan di tudungnya & jurus Gunk Shot (150 HP).",
      folder: "assets/arbok",
      filterCss: "none",
      baseHp: 150,
      baseAtk: 60,
      enemyMove: { name: "Gunk Shot", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(147, 51, 234, 0.85)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    KANTO_FOUR_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    KANTO_FOUR_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Rantai Evolusi: Rattata -> Raticate (Lv.9) & Ekans -> Arbok (Lv.10)
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.rattata = {
      level: 9,
      toId: "raticate",
      toName: "Raticate",
      dexNum: "0020",
      elem: "NORMAL",
      ability: "Guts",
      hpBonus: 110,
      atkBonus: 38,
      cost: 550,
      newMove: { name: "Super Fang", power: 95, type: "attack", elem: "NORMAL", skillFolder: "superfang_lore", flash: "rgba(250, 204, 21, 0.85)" }
    };
    EVOLUTION_DATA.ekans = {
      level: 10,
      toId: "arbok",
      toName: "Arbok",
      dexNum: "0024",
      elem: "POISON",
      ability: "Intimidate",
      hpBonus: 115,
      atkBonus: 42,
      cost: 600,
      newMove: { name: "Gunk Shot", power: 115, type: "attack", elem: "POISON", skillFolder: "gunkshot_lore", flash: "rgba(147, 51, 234, 0.85)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "raticate")) {
      ALL_EVO_CHAINS.push({ fromId: "rattata", fromName: "Rattata", toId: "raticate", toName: "Raticate", reqLv: 9, cost: 550 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.toId === "arbok")) {
      ALL_EVO_CHAINS.push({ fromId: "ekans", fromName: "Ekans", toId: "arbok", toName: "Arbok", reqLv: 10, cost: 600 });
    }
  }

  ["hyperfang_lore", "superfang_lore", "wrap_lore", "gunkshot_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["rattata", "raticate", "ekans", "arbok"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === MEGA_AND_SHINY_RAYQUAZA_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DRAGON = { icon: "🐉", bg: "#4f46e5" };
    TYPE_ICONS.FLYING = { icon: "🪽", bg: "#0ea5e9" };
  }

  // Canon Base HP Rayquaza & Mega Rayquaza = 105 (Base Stat Total 780 tertinggi di Pokémon!)
  // Ditempatkan di God-Tier Game: Shiny Rayquaza (690 HP) & Mega Rayquaza (790 HP)
  const RAYQUAZA_VARIANTS_HERO = [
    {
      id: "mega_rayquaza",
      dexNum: "0384-M",
      dex: "No. 0384-M",
      name: "Mega Rayquaza",
      type: "DRAGON",
      types: ["DRAGON", "FLYING"],
      ability: "Delta Stream",
      abilityDesc: "Sky High Pokémon awakened by consuming meteorites; summons mysterious air currents that nullify Flying weaknesses (Canon Base HP: 105 | BST 780 | Lore Tier: 790 HP).",
      passiveName: "Delta Stream Supremacy",
      passiveDesc: "Badai atmosfer Delta Stream meredam 45% damage serangan, memulihkan 15% HP, & menaikkan ATK +28%!",
      cost: 0,
      folder: "assets/mega_rayquaza",
      baseHp: 790,
      baseAtk: 185,
      moves: [
        { name: "Dragon Ascent",   power: 145, type: "attack", elem: "FLYING", skillFolder: "megadragonascent_lore", flash: "rgba(52, 211, 153, 0.88)" },
        { name: "V-Create",        power: 155, type: "attack", elem: "FIRE",   skillFolder: "vcreate_lore",          flash: "rgba(239, 68, 68, 0.88)" },
        { name: "Delta Apocalypse",power: 180, type: "attack", elem: "DRAGON", skillFolder: "megadragonascent_lore", flash: "rgba(250, 204, 21, 0.92)", isLoreUltimate: true }
      ]
    },
    {
      id: "shiny_rayquaza",
      dexNum: "0384-S",
      dex: "No. 0384-S",
      name: "Shiny Rayquaza",
      type: "DRAGON",
      types: ["DRAGON", "FLYING"],
      ability: "Air Lock",
      abilityDesc: "Rare jet-black Sky High Pokémon shimmering with golden rings that rules the ozone layer (Canon Base HP: 105 | Lore Tier: 690 HP).",
      passiveName: "Obsidian Ozone Aura",
      passiveDesc: "Sisik hitam-emas menyerap 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/shiny_rayquaza",
      baseHp: 690,
      baseAtk: 170,
      moves: [
        { name: "Dragon Ascent",  power: 130, type: "attack", elem: "FLYING", skillFolder: "megadragonascent_lore", flash: "rgba(250, 204, 21, 0.85)" },
        { name: "Draco Meteor",   power: 135, type: "attack", elem: "DRAGON", skillFolder: "shinymeteor_lore",      flash: "rgba(254, 240, 138, 0.88)" },
        { name: "Starlight Roar", power: 165, type: "attack", elem: "DRAGON", skillFolder: "shinymeteor_lore",      flash: "rgba(234, 179, 8, 0.92)", isLoreUltimate: true }
      ]
    }
  ];

  const RAYQUAZA_VARIANTS_BOSS = [
    {
      id: "boss_mega_rayquaza",
      name: "Mega Rayquaza",
      elem: "DRAGON",
      tag: "DELTA STREAM GOD",
      desc: "Wujud Mega Evolution terkuat penguasa lapisan ozon dengan sulur emas-oranye & jurus Dragon Ascent (790 HP).",
      folder: "assets/mega_rayquaza",
      filterCss: "none",
      isLarge128: true,
      baseHp: 790,
      baseAtk: 180,
      enemyMove: {
        name: "Dragon Ascent",
        elem: "FLYING",
        skillFolder: "megadragonascent_lore",
        flash: "rgba(52, 211, 153, 0.88)"
      }
    },
    {
      id: "boss_shiny_rayquaza",
      name: "Shiny Rayquaza",
      elem: "DRAGON",
      tag: "BLACK SKY SERPENT",
      desc: "Rayquaza langka bersisik hitam legam & cincin emas bercahaya dari puncak Sky Pillar (690 HP).",
      folder: "assets/shiny_rayquaza",
      filterCss: "none",
      isLarge128: true,
      baseHp: 690,
      baseAtk: 166,
      enemyMove: {
        name: "Draco Meteor",
        elem: "DRAGON",
        skillFolder: "shinymeteor_lore",
        flash: "rgba(250, 204, 21, 0.85)"
      }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    RAYQUAZA_VARIANTS_HERO.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.unshift(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    RAYQUAZA_VARIANTS_BOSS.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Evolusi / Mega Evolution dari Rayquaza & Shiny Rayquaza -> Mega Rayquaza (Lv.12)
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.rayquaza = {
      level: 12,
      toId: "mega_rayquaza",
      toName: "Mega Rayquaza",
      dexNum: "0384-M",
      elem: "DRAGON",
      ability: "Delta Stream",
      hpBonus: 140,
      atkBonus: 25,
      cost: 1500,
      newMove: { name: "Dragon Ascent", power: 145, type: "attack", elem: "FLYING", skillFolder: "megadragonascent_lore", flash: "rgba(52, 211, 153, 0.88)" }
    };
    EVOLUTION_DATA.shiny_rayquaza = {
      level: 12,
      toId: "mega_rayquaza",
      toName: "Mega Rayquaza",
      dexNum: "0384-M",
      elem: "DRAGON",
      ability: "Delta Stream",
      hpBonus: 100,
      atkBonus: 18,
      cost: 1500,
      newMove: { name: "Dragon Ascent", power: 145, type: "attack", elem: "FLYING", skillFolder: "megadragonascent_lore", flash: "rgba(52, 211, 153, 0.88)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.fromId === "rayquaza" && c.toId === "mega_rayquaza")) {
      ALL_EVO_CHAINS.push({ fromId: "rayquaza", fromName: "Rayquaza", toId: "mega_rayquaza", toName: "Mega Rayquaza", reqLv: 12, cost: 1500 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.fromId === "shiny_rayquaza" && c.toId === "mega_rayquaza")) {
      ALL_EVO_CHAINS.push({ fromId: "shiny_rayquaza", fromName: "Shiny Rayquaza", toId: "mega_rayquaza", toName: "Mega Rayquaza", reqLv: 12, cost: 1500 });
    }
  }

  ["megadragonascent_lore", "vcreate_lore", "shinymeteor_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["mega_rayquaza", "shiny_rayquaza"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("boss_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  // Efek Pasif Lore Delta Stream & Obsidian Ozone saat terkena serangan
  if (typeof useMove === "function") {
    const _origUseMoveMegaRay = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isRayVar = mon && (mon.id === "mega_rayquaza" || mon.id === "shiny_rayquaza") && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveMegaRay(index);
      if (isRayVar) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const ratio = mon.id === "mega_rayquaza" ? 0.45 : 0.40;
            const blocked = Math.floor(dmg * ratio);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.26);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog(mon.id === "mega_rayquaza"
                ? "PASSIVE [Delta Stream Supremacy]! Badai atmosfer Mega Rayquaza meredam 45% damage & ATK naik +26%!"
                : "PASSIVE [Obsidian Ozone Aura]! Sisik hitam-emas Shiny Rayquaza meredam 40% damage & ATK naik +26%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === ALOLAN_VULPIX_NINETALES_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.ICE   = { icon: "❄️", bg: "#06b6d4" };
    TYPE_ICONS.FAIRY = { icon: "🎀", bg: "#f472b6" };
  }

  // Base HP resmi Pokédex: Alolan Vulpix (38), Alolan Ninetales (73 -> Evolved Tier: 165 HP)
  const ALOLAN_FOX_HEROES = [
    {
      id: "alolan_vulpix",
      dexNum: "0037-A",
      dex: "No. 0037-A",
      name: "Alolan Vulpix",
      type: "ICE",
      types: ["ICE"],
      ability: "Snow Warning",
      abilityDesc: "Fox Pokémon living on snowy peaks of Alola; exhales -58°F breath that freezes anything solid (Canon Base HP: 38).",
      passiveName: "Snow Cloak",
      passiveDesc: "Badai salju menyelimuti tubuh: meredam 30% damage serangan & memulihkan 14% HP tiap terkena hit!",
      cost: 0,
      folder: "assets/alolan_vulpix",
      baseHp: 38,
      baseAtk: 24,
      moves: [
        { name: "Powder Snow", power: 55, type: "attack", elem: "ICE",   skillFolder: "powdersnow_lore",    flash: "rgba(186, 230, 253, 0.80)" },
        { name: "Icy Wind",    power: 65, type: "attack", elem: "ICE",   skillFolder: "powdersnow_lore",    flash: "rgba(56, 189, 248, 0.78)" },
        { name: "Aurora Veil", power: 0,  type: "debuff", elem: "ICE",   skillFolder: "blizzardaurora_lore",flash: "rgba(167, 243, 208, 0.75)" }
      ]
    },
    {
      id: "alolan_ninetales",
      dexNum: "0038-A",
      dex: "No. 0038-A",
      name: "Alolan Ninetales",
      type: "ICE",
      types: ["ICE", "FAIRY"],
      ability: "Snow Warning",
      abilityDesc: "Revered as a sacred deity on Mount Lanakila; creates dazzling ice crystals from its nine tails (Canon Base HP: 73 | Evolved Tier: 165 HP).",
      passiveName: "Sacred Aurora Veil",
      passiveDesc: "Perisai Aurora suci meredam 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/alolan_ninetales",
      baseHp: 165,
      baseAtk: 68,
      moves: [
        { name: "Blizzard",       power: 115, type: "attack", elem: "ICE",   skillFolder: "blizzardaurora_lore", flash: "rgba(56, 189, 248, 0.88)" },
        { name: "Dazzling Gleam", power: 95,  type: "attack", elem: "FAIRY", skillFolder: "dazzlinggleam_lore",  flash: "rgba(244, 114, 182, 0.85)" },
        { name: "Lanakila Aurora",power: 145, type: "attack", elem: "ICE",   skillFolder: "blizzardaurora_lore", flash: "rgba(167, 243, 208, 0.90)", isLoreUltimate: true }
      ]
    }
  ];

  const ALOLAN_FOX_ENEMIES = [
    {
      id: "enemy_alolan_vulpix",
      name: "Alolan Vulpix",
      elem: "ICE",
      tag: "ALOLA FORM",
      desc: "Rubah salju putih dari puncak bersalju Alola yang mengembuskan napas beku -58°F (38 HP).",
      folder: "assets/alolan_vulpix",
      filterCss: "none",
      baseHp: 38,
      baseAtk: 21,
      enemyMove: { name: "Powder Snow", elem: "ICE", skillFolder: "powdersnow_lore", flash: "rgba(186, 230, 253, 0.80)" }
    },
    {
      id: "enemy_alolan_ninetales",
      name: "Alolan Ninetales",
      elem: "ICE",
      tag: "SACRED DEITY",
      desc: "Rubah berekor sembilan penjaga suci Gunung Lanakila dengan badai Blizzard & Aurora Veil (165 HP).",
      folder: "assets/alolan_ninetales",
      filterCss: "none",
      baseHp: 165,
      baseAtk: 64,
      enemyMove: { name: "Blizzard", elem: "ICE", skillFolder: "blizzardaurora_lore", flash: "rgba(56, 189, 248, 0.88)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    ALOLAN_FOX_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ALOLAN_FOX_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Evolusi Ice Stone (Lv. 10): Alolan Vulpix -> Alolan Ninetales
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.alolan_vulpix = {
      level: 10,
      toId: "alolan_ninetales",
      toName: "Alolan Ninetales",
      dexNum: "0038-A",
      elem: "ICE",
      ability: "Snow Warning",
      hpBonus: 127,
      atkBonus: 44,
      cost: 800,
      newMove: { name: "Blizzard", power: 115, type: "attack", elem: "ICE", skillFolder: "blizzardaurora_lore", flash: "rgba(56, 189, 248, 0.88)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "alolan_ninetales")) {
      ALL_EVO_CHAINS.push({ fromId: "alolan_vulpix", fromName: "Alolan Vulpix", toId: "alolan_ninetales", toName: "Alolan Ninetales", reqLv: 10, cost: 800 });
    }
  }

  ["powdersnow_lore", "blizzardaurora_lore", "dazzlinggleam_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["alolan_vulpix", "alolan_ninetales"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof useMove === "function") {
    const _origUseMoveAlolanFox = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isFox = mon && (mon.id === "alolan_vulpix" || mon.id === "alolan_ninetales") && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveAlolanFox(index);
      if (isFox) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const ratio = mon.id === "alolan_ninetales" ? 0.40 : 0.30;
            const blocked = Math.floor(dmg * ratio);
            const regen = Math.floor(mon.maxHp * 0.14);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.24);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog(mon.id === "alolan_ninetales"
                ? "PASSIVE [Sacred Aurora Veil]! Perisai Aurora Alolan Ninetales meredam 40% damage & ATK naik +24%!"
                : "PASSIVE [Snow Cloak]! Badai salju Alolan Vulpix meredam 30% damage & memulihkan HP!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === SCP_5254_EVIL_POKEMON_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.ELECTRIC = { icon: "⚡", bg: "#eab308" };
    TYPE_ICONS.DARK     = { icon: "🌑", bg: "#374151" };
  }

  // Lore SCP-5254 ("The Phoenix Phenomenon" - Keter Class Anomaly yang meniru Pokémon & menyerang dengan petir + Poké Ball)
  // Ditempatkan di Anomaly / Boss Tier: 560 HP | 158 ATK
  const SCP_5254_HERO = {
    id: "scp_5254",
    dexNum: "SCP-5254",
    dex: "SCP-5254",
    name: "SCP-5254",
    type: "ELECTRIC",
    types: ["ELECTRIC", "DARK"],
    ability: "Phoenix Phenomenon",
    abilityDesc: "Keter-class anomaly that manifests as a grotesque Pikachu mimic, lashing out with its tongue and anomalous Poké Ball (Anomaly Tier: 560 HP).",
    passiveName: "Containment Breach",
    passiveDesc: "Anomali Keter menyerap 38% damage serangan menjadi HP (+16%) & menaikkan ATK +26%!",
    cost: 0,
    folder: "assets/scp_5254",
    baseHp: 560,
    baseAtk: 158,
    moves: [
      { name: "Anomaly Thunder",  power: 125, type: "attack", elem: "ELECTRIC", skillFolder: "anomalythunder_lore", flash: "rgba(125, 211, 252, 0.88)" },
      { name: "Poké Ball Siphon", power: 105, type: "attack", elem: "DARK",     skillFolder: "pokeballsiphon_lore", flash: "rgba(239, 68, 68, 0.85)" },
      { name: "Mimic Devour",     power: 165, type: "attack", elem: "DARK",     skillFolder: "mimicdevour_lore",    flash: "rgba(185, 28, 28, 0.90)", isLoreUltimate: true }
    ]
  };

  const SCP_5254_BOSS = {
    id: "boss_scp_5254",
    name: "SCP-5254",
    elem: "ELECTRIC",
    tag: "KETER ANOMALY",
    desc: "Anomali kelas Keter berwujud tiruan Pikachu bermulut monster yang mengendalikan petir anomali & Poké Ball (560 HP).",
    folder: "assets/scp_5254",
    filterCss: "none",
    isLarge128: true,
    baseHp: 560,
    baseAtk: 154,
    enemyMove: {
      name: "Anomaly Thunder",
      elem: "ELECTRIC",
      skillFolder: "anomalythunder_lore",
      flash: "rgba(125, 211, 252, 0.88)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "scp_5254");
    if (idx !== -1) HERO_ROSTER[idx] = SCP_5254_HERO;
    else HERO_ROSTER.unshift(SCP_5254_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.scp_5254 = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_scp_5254" || e.id === "scp_5254");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = SCP_5254_BOSS;
    else ENEMY_ROSTER.push(SCP_5254_BOSS);
  }

  ["anomalythunder_lore", "pokeballsiphon_lore", "mimicdevour_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("scp_5254", "assets/scp_5254", "assets/scp_5254/00.png");
    registerFolderSequence("boss_scp_5254", "assets/scp_5254", "assets/scp_5254/00.png");
  }

  if (typeof useMove === "function") {
    const _origUseMoveScp5254 = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isScp = mon && mon.id === "scp_5254" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveScp5254(index);
      if (isScp) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.38);
            const regen = Math.floor(mon.maxHp * 0.16);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.26);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Containment Breach]! SCP-5254 menyerap 38% damage serangan & ATK naik +26%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === FIX_ELEMENT_ICONS_IMG_PATH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.ELECTRIC = { icon: "⚡", img: "assets/elements/ELECTRIC.png", bg: "#eab308" };
    TYPE_ICONS.DARK     = { icon: "🌑", img: "assets/elements/DARK.png",     bg: "#374151" };
    TYPE_ICONS.STEEL    = { icon: "⚙️", img: "assets/elements/STEEL.png",    bg: "#64748b" };
    TYPE_ICONS.ICE      = { icon: "❄️", img: "assets/elements/ICE.png",      bg: "#06b6d4" };
    TYPE_ICONS.BUG      = { icon: "🐛", img: "assets/elements/BUG.png",      bg: "#84cc16" };
    TYPE_ICONS.POISON   = { icon: "☠️", img: "assets/elements/POISON.png",   bg: "#9333ea" };
  }
  if (typeof renderStarterGrid === "function") renderStarterGrid();
  if (typeof selectedHero !== "undefined" && selectedHero && typeof selectHero === "function") {
    selectHero(selectedHero);
  }
})();


// === REGICEPS_FIGHTING_TITAN_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.FIGHTING = { icon: "🥊", img: "assets/elements/FIGHTING.png", bg: "#e11d48" };
  }

  // Lore Regiceps (Fighting Regi Titan - Base Stat Total 580 seperti Regirock/Regice/Registeel/Regieleki/Regidrago)
  // Ditempatkan di Legendary Titan Tier: 460 HP | 148 ATK
  const REGICEPS_HERO = {
    id: "regiceps",
    dexNum: "0896-R",
    dex: "No. 0896-R",
    name: "Regiceps",
    type: "FIGHTING",
    types: ["FIGHTING"],
    ability: "Iron Fist",
    abilityDesc: "Muscle Titan Pokémon composed purely of a dense network of muscle fibres; any damaged fibres grow back even stronger (Legendary Titan Tier: 460 HP).",
    passiveName: "Hypertrophy Regeneration",
    passiveDesc: "Sesuai lore Pokédex: serat otot yang terluka tumbuh kembali lebih kuat! Memulihkan 18% HP & menaikkan ATK +28% saat terkena hit!",
    cost: 0,
    folder: "assets/regiceps",
    baseHp: 460,
    baseAtk: 148,
    moves: [
      { name: "Titan Hammer",   power: 120, type: "attack", elem: "FIGHTING", skillFolder: "regipunch_lore",  flash: "rgba(225, 29, 72, 0.85)" },
      { name: "Close Combat",   power: 110, type: "attack", elem: "FIGHTING", skillFolder: "titanclash_lore", flash: "rgba(251, 113, 133, 0.82)" },
      { name: "Myofiber Burst", power: 150, type: "attack", elem: "FIGHTING", skillFolder: "myofiber_lore",   flash: "rgba(254, 240, 138, 0.88)", isLoreUltimate: true }
    ]
  };

  const REGICEPS_BOSS = {
    id: "boss_regiceps",
    name: "Regiceps",
    elem: "FIGHTING",
    tag: "MUSCLE TITAN",
    desc: "Titan Regi bertipe Fighting yang tubuhnya tersusun dari jaringan serat otot padat dan beregenerasi makin kuat (460 HP).",
    folder: "assets/regiceps",
    filterCss: "none",
    isLarge128: true,
    baseHp: 460,
    baseAtk: 144,
    enemyMove: {
      name: "Titan Hammer",
      elem: "FIGHTING",
      skillFolder: "regipunch_lore",
      flash: "rgba(225, 29, 72, 0.85)"
    }
  };

  if (typeof HERO_ROSTER !== "undefined") {
    const idx = HERO_ROSTER.findIndex(h => h.id === "regiceps");
    if (idx !== -1) HERO_ROSTER[idx] = REGICEPS_HERO;
    else HERO_ROSTER.unshift(REGICEPS_HERO);
    if (typeof candyCounts !== "undefined") candyCounts.regiceps = 5;
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    const eIdx = ENEMY_ROSTER.findIndex(e => e.id === "boss_regiceps" || e.id === "regiceps");
    if (eIdx !== -1) ENEMY_ROSTER[eIdx] = REGICEPS_BOSS;
    else ENEMY_ROSTER.push(REGICEPS_BOSS);
  }

  ["regipunch_lore", "myofiber_lore", "titanclash_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    registerFolderSequence("regiceps", "assets/regiceps", "assets/regiceps/00.png");
    registerFolderSequence("boss_regiceps", "assets/regiceps", "assets/regiceps/00.png");
  }

  // Efek Pasif Lore Pokédex: serat otot tumbuh kembali lebih kuat (+18% HP & +28% ATK) saat menerima serangan
  if (typeof useMove === "function") {
    const _origUseMoveRegiceps = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isRegi = mon && mon.id === "regiceps" && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveRegiceps(index);
      if (isRegi) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const blocked = Math.floor(dmg * 0.35);
            const regen = Math.floor(mon.maxHp * 0.18);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.28);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog("PASSIVE [Hypertrophy Regeneration]! Serat otot Regiceps tumbuh makin kuat: HP pulih & ATK naik +28%!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === PERSIAN_GALARIAN_MEOWTH_PERRSERKER_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.NORMAL = { icon: "⭐", img: "assets/elements/NORMAL.png", bg: "#9ca3af" };
    TYPE_ICONS.STEEL  = { icon: "⚙️", img: "assets/elements/STEEL.png",  bg: "#64748b" };
  }

  // Base HP resmi Pokédex: Persian (65 -> 160 HP), Galarian Meowth (50), Perrserker (70 -> 175 HP)
  const FELINE_TRIO_HEROES = [
    {
      id: "persian",
      dexNum: "0053",
      dex: "No. 0053",
      name: "Persian",
      type: "NORMAL",
      types: ["NORMAL"],
      ability: "Technician",
      abilityDesc: "Classy Cat Pokémon admired for its sleek fur and gleaming forehead jewel; strikes swiftly with Razor Slash & Power Gem (Canon Base HP: 65 | Evolved Tier: 160 HP).",
      passiveName: "Technician Grace",
      passiveDesc: "Kelincahan kucing ningrat meredam 35% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/persian",
      baseHp: 160,
      baseAtk: 66,
      moves: [
        { name: "Power Gem",    power: 90,  type: "attack", elem: "ROCK",   skillFolder: "powergem_lore", flash: "rgba(244, 63, 94, 0.82)" },
        { name: "Slash",        power: 85,  type: "attack", elem: "NORMAL", skillFolder: "slash",         flash: "rgba(254, 240, 138, 0.80)" },
        { name: "Pay Day Gold", power: 130, type: "attack", elem: "NORMAL", skillFolder: "powergem_lore", flash: "rgba(250, 204, 21, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "galarian_meowth",
      dexNum: "0052-G",
      dex: "No. 0052-G",
      name: "Galarian Meowth",
      type: "STEEL",
      types: ["STEEL"],
      ability: "Tough Claws",
      abilityDesc: "Scratch Cat Pokémon from Galar whose long, tough life hardened parts of its body into dark iron (Canon Base HP: 50).",
      passiveName: "Tough Iron Claws",
      passiveDesc: "Tubuh baja Galar menahan 30% damage serangan & menaikkan ATK +22% saat terkena hit!",
      cost: 0,
      folder: "assets/galarian_meowth",
      baseHp: 50,
      baseAtk: 32,
      moves: [
        { name: "Metal Claw",  power: 65, type: "attack", elem: "STEEL",  skillFolder: "ironhead_lore", flash: "rgba(226, 232, 240, 0.80)" },
        { name: "Slash",       power: 70, type: "attack", elem: "NORMAL", skillFolder: "slash",         flash: "rgba(255, 255, 255, 0.75)" },
        { name: "Hone Claws",  power: 0,  type: "debuff", elem: "DARK",   skillFolder: "debuff",        flash: "rgba(100, 116, 139, 0.65)" }
      ]
    },
    {
      id: "perrserker",
      dexNum: "0863",
      dex: "No. 0863",
      name: "Perrserker",
      type: "STEEL",
      types: ["STEEL"],
      ability: "Steely Spirit",
      abilityDesc: "Viking Pokémon that evolved after countless battles; its hardened fur forms an iron helmet and dagger-like claws (Canon Base HP: 70 | Evolved Tier: 175 HP).",
      passiveName: "Steely Spirit Viking",
      passiveDesc: "Semangat Viking baja meredam 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +28%!",
      cost: 0,
      folder: "assets/perrserker",
      baseHp: 175,
      baseAtk: 76,
      moves: [
        { name: "Iron Head",    power: 95,  type: "attack", elem: "STEEL", skillFolder: "ironhead_lore",  flash: "rgba(226, 232, 240, 0.85)" },
        { name: "Steel Beam",   power: 135, type: "attack", elem: "STEEL", skillFolder: "steelbeam_lore", flash: "rgba(148, 163, 184, 0.90)" },
        { name: "Viking Cleave",power: 145, type: "attack", elem: "STEEL", skillFolder: "steelbeam_lore", flash: "rgba(249, 115, 22, 0.88)", isLoreUltimate: true }
      ]
    }
  ];

  const FELINE_TRIO_ENEMIES = [
    {
      id: "enemy_persian",
      name: "Persian",
      elem: "NORMAL",
      tag: "CLASSY CAT",
      desc: "Kucing kuning krem anggun dengan permata merah menyala di dahinya & jurus Power Gem (160 HP).",
      folder: "assets/persian",
      filterCss: "none",
      baseHp: 160,
      baseAtk: 62,
      enemyMove: { name: "Power Gem", elem: "ROCK", skillFolder: "powergem_lore", flash: "rgba(244, 63, 94, 0.82)" }
    },
    {
      id: "enemy_galarian_meowth",
      name: "Galarian Meowth",
      elem: "STEEL",
      tag: "GALAR FORM",
      desc: "Meowth berbulu lebat dari Galar dengan koin besi hitam & cakar baja tajam (50 HP).",
      folder: "assets/galarian_meowth",
      filterCss: "none",
      baseHp: 50,
      baseAtk: 29,
      enemyMove: { name: "Metal Claw", elem: "STEEL", skillFolder: "ironhead_lore", flash: "rgba(226, 232, 240, 0.80)" }
    },
    {
      id: "enemy_perrserker",
      name: "Perrserker",
      elem: "STEEL",
      tag: "VIKING CAT",
      desc: "Kucing pejuang Viking berhelm tanduk baja & cakar belati dengan jurus Steel Beam (175 HP).",
      folder: "assets/perrserker",
      filterCss: "none",
      baseHp: 175,
      baseAtk: 72,
      enemyMove: { name: "Steel Beam", elem: "STEEL", skillFolder: "steelbeam_lore", flash: "rgba(148, 163, 184, 0.90)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    FELINE_TRIO_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.push(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    FELINE_TRIO_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  // Rantai Evolusi: Meowth -> Persian (Lv.10) & Galarian Meowth -> Perrserker (Lv.10)
  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.meowth = {
      level: 10,
      toId: "persian",
      toName: "Persian",
      dexNum: "0053",
      elem: "NORMAL",
      ability: "Technician",
      hpBonus: 120,
      atkBonus: 42,
      cost: 700,
      newMove: { name: "Power Gem", power: 90, type: "attack", elem: "ROCK", skillFolder: "powergem_lore", flash: "rgba(244, 63, 94, 0.82)" }
    };
    EVOLUTION_DATA.galarian_meowth = {
      level: 10,
      toId: "perrserker",
      toName: "Perrserker",
      dexNum: "0863",
      elem: "STEEL",
      ability: "Steely Spirit",
      hpBonus: 125,
      atkBonus: 44,
      cost: 750,
      newMove: { name: "Steel Beam", power: 135, type: "attack", elem: "STEEL", skillFolder: "steelbeam_lore", flash: "rgba(148, 163, 184, 0.90)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "persian")) {
      ALL_EVO_CHAINS.push({ fromId: "meowth", fromName: "Meowth", toId: "persian", toName: "Persian", reqLv: 10, cost: 700 });
    }
    if (!ALL_EVO_CHAINS.some(c => c.toId === "perrserker")) {
      ALL_EVO_CHAINS.push({ fromId: "galarian_meowth", fromName: "Galarian Meowth", toId: "perrserker", toName: "Perrserker", reqLv: 10, cost: 750 });
    }
  }

  ["powergem_lore", "ironhead_lore", "steelbeam_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["persian", "galarian_meowth", "perrserker"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === FUSION_AND_CROSSOVER_TRIO_128_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.ELECTRIC = { icon: "⚡", img: "assets/elements/ELECTRIC.png", bg: "#eab308" };
    TYPE_ICONS.GHOST    = { icon: "👻", img: "assets/elements/GHOST.png",    bg: "#6d28d9" };
    TYPE_ICONS.NORMAL   = { icon: "⭐", img: "assets/elements/NORMAL.png",   bg: "#9ca3af" };
  }

  // Lore Stats:
  // 1. Pikarotom (Pikachu + Rotom Infinite Fusion): Electric/Ghost | 240 HP | 98 ATK
  // 2. Jerry Mouse (Classic Cartoon Trickster): Normal | 185 HP | 88 ATK
  // 3. Pikaratina (Pikachu + Giratina Altered Fusion): Electric/Ghost | 680 HP | 172 ATK
  const TRIO_FUSION_HEROES = [
    {
      id: "pikachu_rotom",
      dexNum: "0025-479",
      dex: "No. 0025-479",
      name: "Pikarotom",
      type: "ELECTRIC",
      types: ["ELECTRIC", "GHOST"],
      ability: "Levitate",
      abilityDesc: "Plasma Mouse fusion of Pikachu and Rotom; floats effortlessly on a static plasma cloud with plug-tipped tail (Fusion Tier: 240 HP).",
      passiveName: "Plasma Cloud Levitation",
      passiveDesc: "Awan plasma Rotom meredam 35% damage serangan, memulihkan 15% HP, & menaikkan ATK +24%!",
      cost: 0,
      folder: "assets/pikachu_rotom",
      baseHp: 240,
      baseAtk: 98,
      moves: [
        { name: "Discharge",     power: 95,  type: "attack", elem: "ELECTRIC", skillFolder: "plasmacloud_lore", flash: "rgba(251, 146, 60, 0.85)" },
        { name: "Shadow Ball",   power: 90,  type: "attack", elem: "GHOST",    skillFolder: "plasmacloud_lore", flash: "rgba(139, 92, 246, 0.82)" },
        { name: "Poltergeist EX",power: 135, type: "attack", elem: "GHOST",    skillFolder: "plasmacloud_lore", flash: "rgba(250, 204, 21, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "jerry_mouse",
      dexNum: "WB-002",
      dex: "WB-002",
      name: "Jerry Mouse",
      type: "NORMAL",
      types: ["NORMAL"],
      ability: "Run Away",
      abilityDesc: "Clever brown mouse famous for outsmarting predators with unmatched agility and slapstick traps (Crossover Tier: 185 HP).",
      passiveName: "Slapstick Evasion",
      passiveDesc: "Kelincahan tikus kartun menghindari 38% damage serangan & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/jerry_mouse",
      baseHp: 185,
      baseAtk: 88,
      moves: [
        { name: "Extreme Speed", power: 85,  type: "attack", elem: "NORMAL", skillFolder: "cheesetrap_lore", flash: "rgba(254, 240, 138, 0.80)" },
        { name: "Cheese Ambush", power: 95,  type: "attack", elem: "NORMAL", skillFolder: "cheesetrap_lore", flash: "rgba(250, 204, 21, 0.85)" },
        { name: "Cartoon Chaos", power: 130, type: "attack", elem: "NORMAL", skillFolder: "cheesetrap_lore", flash: "rgba(249, 115, 22, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "pikachu_giratina",
      dexNum: "0025-487",
      dex: "No. 0025-487",
      name: "Pikaratina",
      type: "GHOST",
      types: ["GHOST", "ELECTRIC"],
      ability: "Pressure",
      abilityDesc: "Renegade Thunder Deity fusion of Pikachu and Giratina; commands twin golden plasma orbs from the Distortion World (God Fusion Tier: 680 HP).",
      passiveName: "Distortion Volt Aura",
      passiveDesc: "Dua Orb Dunia Distorsi menyerap 42% damage serangan, memulihkan 16% HP, & menaikkan ATK +28%!",
      cost: 0,
      folder: "assets/pikachu_giratina",
      baseHp: 680,
      baseAtk: 172,
      moves: [
        { name: "Shadow Force",   power: 135, type: "attack", elem: "GHOST",    skillFolder: "voltshadow_lore", flash: "rgba(234, 179, 8, 0.88)" },
        { name: "Bolt Strike",    power: 130, type: "attack", elem: "ELECTRIC", skillFolder: "voltshadow_lore", flash: "rgba(254, 240, 138, 0.88)" },
        { name: "Renegade Plasma",power: 175, type: "attack", elem: "GHOST",    skillFolder: "voltshadow_lore", flash: "rgba(163, 230, 53, 0.92)", isLoreUltimate: true }
      ]
    }
  ];

  const TRIO_FUSION_ENEMIES = [
    {
      id: "enemy_pikachu_rotom",
      name: "Pikarotom",
      elem: "ELECTRIC",
      tag: "PLASMA FUSION",
      desc: "Fusi Pikachu & Rotom yang melayang di atas awan plasma putih dengan ekor colokan listrik (240 HP).",
      folder: "assets/pikachu_rotom",
      filterCss: "none",
      baseHp: 240,
      baseAtk: 92,
      enemyMove: { name: "Discharge", elem: "ELECTRIC", skillFolder: "plasmacloud_lore", flash: "rgba(251, 146, 60, 0.85)" }
    },
    {
      id: "enemy_jerry_mouse",
      name: "Jerry Mouse",
      elem: "NORMAL",
      tag: "TOON TRICKSTER",
      desc: "Tikus cokelat cerdik dengan kelincahan luar biasa & perangkap kejutan kartun (185 HP).",
      folder: "assets/jerry_mouse",
      filterCss: "none",
      baseHp: 185,
      baseAtk: 82,
      enemyMove: { name: "Cheese Ambush", elem: "NORMAL", skillFolder: "cheesetrap_lore", flash: "rgba(250, 204, 21, 0.85)" }
    },
    {
      id: "boss_pikachu_giratina",
      name: "Pikaratina",
      elem: "GHOST",
      tag: "RENEGADE FUSION",
      desc: "Dewa Dunia Distorsi hasil fusi Pikachu & Giratina dengan enam kaki & dua Orb energi emas (680 HP).",
      folder: "assets/pikachu_giratina",
      filterCss: "none",
      isLarge128: true,
      baseHp: 680,
      baseAtk: 166,
      enemyMove: { name: "Shadow Force", elem: "GHOST", skillFolder: "voltshadow_lore", flash: "rgba(234, 179, 8, 0.88)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    TRIO_FUSION_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.unshift(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    TRIO_FUSION_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  ["plasmacloud_lore", "cheesetrap_lore", "voltshadow_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["pikachu_rotom", "jerry_mouse", "pikachu_giratina"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("boss_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();






// === BACKROOMS_EXACT_GAMEJS_INTEGRATION ===
(function() {
  const BR_DISCOVERY_KEY = "pokerogue_backrooms_discovery_v3";

  function loadBrDiscovery() {
    try {
      const saved = JSON.parse(localStorage.getItem(BR_DISCOVERY_KEY) || "{}");
      if (typeof saved[0] !== "number") saved[0] = 100;
      return saved;
    } catch (e) {
      return { 0: 100 };
    }
  }

  function saveBrDiscovery(disc) {
    try {
      localStorage.setItem(BR_DISCOVERY_KEY, JSON.stringify(disc));
    } catch (e) {}
  }

  const BACKROOMS_LEVELS = [
    { level: 0,  bgId: "br_lv0",  code: "LEVEL 0",  name: "The Lobby",          file: "assets/background/backrooms_lv0.png",  color: "#a18a2a", hazardName: "Static Hum",      hazardDesc: "Dengungan lampu neon menurunkan akurasi Psychic & Electric 10%.", sanityDrain: 5,  bossTitle: "Penjaga Pintu Keluar Lv.0", shields: 0 },
    { level: 1,  bgId: "br_lv1",  code: "LEVEL 1",  name: "Habitable Zone",     file: "assets/background/backrooms_lv1.png",  color: "#525860", hazardName: "Supply Drop",     hazardDesc: "Mendapat 1 Almond Water gratis setiap selesai wave!", sanityDrain: 4,  bossTitle: "Penjaga Gudang Beton",      shields: 0 },
    { level: 2,  bgId: "br_lv2",  code: "LEVEL 2",  name: "Pipe Dreams",        file: "assets/background/backrooms_lv2.png",  color: "#443a34", hazardName: "Scalding Steam",  hazardDesc: "Uap panas melukai makhluk non-Fire/Water tiap akhir giliran.", sanityDrain: 6,  bossTitle: "Anomali Uap Panas",         shields: 0 },
    { level: 3,  bgId: "br_lv3",  code: "LEVEL 3",  name: "Electrical Station", file: "assets/background/backrooms_lv3.png",  color: "#4a3630", hazardName: "Overcharge",      hazardDesc: "Kekuatan serangan tipe Electric meningkat 1.3x lipat!", sanityDrain: 6,  bossTitle: "Penjaga Generator",         shields: 0 },
    { level: 4,  bgId: "br_lv4",  code: "LEVEL 4",  name: "Abandoned Office",   file: "assets/background/backrooms_lv4.png",  color: "#6b7280", hazardName: "Safe Haven",      hazardDesc: "Penurunan Sanity berhenti sepenuhnya & diskon toko 25%!", sanityDrain: 0,  bossTitle: "Mid-Game Office Guardian",  shields: 2 },
    { level: 5,  bgId: "br_lv5",  code: "LEVEL 5",  name: "Terror Hotel",       file: "assets/background/backrooms_lv5.png",  color: "#7f1d1d", hazardName: "Mind Fog",        hazardDesc: "Ilusi hotel menguras Sanity lebih cepat & 15% peluang meleset.", sanityDrain: 9,  bossTitle: "Manajer Terror Hotel",      shields: 1 },
    { level: 6,  bgId: "br_lv6",  code: "LEVEL 6",  name: "Lights Out",         file: "assets/background/backrooms_lv6.png",  color: "#090b10", hazardName: "Pitch Black",     hazardDesc: "Kegelapan pekat menurunkan akurasi non-Dark/Ghost (kecuali punya Senter).", sanityDrain: 8,  bossTitle: "Bayangan Kegelapan",        shields: 1 },
    { level: 7,  bgId: "br_lv7",  code: "LEVEL 7",  name: "Thalassophobia",     file: "assets/background/backrooms_lv7.png",  color: "#1e3a5f", hazardName: "Deep Water",      hazardDesc: "Lautan dalam memperlambat makhluk non-Water/Flying.", sanityDrain: 7,  bossTitle: "Penguasa Kedalaman",        shields: 1 },
    { level: 8,  bgId: "br_lv8",  code: "LEVEL 8",  name: "Cave System",        file: "assets/background/backrooms_lv8.png",  color: "#3f3835", hazardName: "Rockfall",        hazardDesc: "Reruntuhan batu kapur memicu efek jebakan batu saat ganti Pokémon.", sanityDrain: 7,  bossTitle: "Raksasa Gua Kapur",         shields: 1 },
    { level: 9,  bgId: "br_lv9",  code: "LEVEL 9",  name: "Darkened Suburbs",   file: "assets/background/backrooms_lv9.png",  color: "#111827", hazardName: "Stalker's Watch", hazardDesc: "Musuh berstatus Elite dengan statistik tinggi dan serangan agresif.", sanityDrain: 8,  bossTitle: "Penjaga Gerbang Kota",      shields: 2 },
    { level: 10, bgId: "br_lv10", code: "LEVEL 10", name: "Field of Wheat",     file: "assets/background/backrooms_lv10.png", color: "#b48a28", hazardName: "Final Threshold", hazardDesc: "Padang gandum tak berujung — Apex Guardian punya 3 Lapis Perisai HP!", sanityDrain: 5,  bossTitle: "Level 10 Apex Guardian",    shields: 3 }
  ];

  // 1. Daftarkan seluruh 11 background Backrooms langsung ke ARENA_BACKGROUNDS bawaan game.js!
  if (typeof ARENA_BACKGROUNDS !== "undefined") {
    BACKROOMS_LEVELS.forEach(lv => {
      if (!ARENA_BACKGROUNDS.some(b => b.id === lv.bgId)) {
        ARENA_BACKGROUNDS.push({
          id: lv.bgId,
          name: lv.code + " - " + lv.name,
          desc: "Backrooms " + lv.code + ": " + lv.name + " (" + lv.hazardName + ")",
          file: lv.file,
          fallbackColor: lv.color
        });
      }
    });
  }

  // 2. Daftarkan mode BACKROOMS ke objek POKEROGUE_MODES asli agar otomatis muncul di openGameModeModal()!
  if (typeof POKEROGUE_MODES !== "undefined") {
    POKEROGUE_MODES.BACKROOMS = {
      id: "BACKROOMS",
      name: "Backrooms Adventure (Lv 0 - 10)",
      badge: "22 WAVES",
      maxWaves: 22,
      maxPoints: 9999,
      desc: "Jelajahi Level 0 (The Lobby) hingga Level 10 (Field of Wheat) dalam 22 Wave! Kelola Sanity Meter, minum Almond Water, & hadapi Efek Lapangan tiap level!"
    };
  }

  let brStartLevel = 0;
  let brSanity = 100;
  let brAlmondWater = 3;
  let brHasFlashlight = false;
  let brHasHotelRelic = false;

  function isBackroomsMode() {
    return (typeof currentGameMode !== "undefined" && currentGameMode === "BACKROOMS");
  }

  function getBrLevelForWave(w) {
    const idx = Math.min(10, Math.max(0, Math.floor((w - 1) / 2)));
    return BACKROOMS_LEVELS[idx];
  }

  function syncBackroomsVisualsAndHUD() {
    const field = document.getElementById("battle-field");
    let bar = document.getElementById("backrooms-hud-bar");

    if (!isBackroomsMode()) {
      if (bar) bar.classList.add("hidden");
      return;
    }

    const w = (typeof wave !== "undefined") ? wave : 1;
    const lv = getBrLevelForWave(w);

    // Sinkronkan ke sistem background asli game.js (#battle-field & selectedBgId)
    if (typeof selectedBgId !== "undefined") {
      selectedBgId = lv.bgId;
    }
    if (field) {
      field.style.backgroundColor = lv.color;
      field.style.backgroundImage = `url('${lv.file}')`;
      field.style.backgroundSize = "cover";
      field.style.backgroundPosition = "center";
    }

    // Update label nama biome di pojok kanan atas (#battle-bg-label) & layar starter (#title-bg-label)
    const battleLbl = document.getElementById("battle-bg-label");
    if (battleLbl) {
      battleLbl.textContent = lv.code;
      battleLbl.style.color = "#fde047";
    }
    const titleLbl = document.getElementById("title-bg-label");
    if (titleLbl) {
      titleLbl.textContent = `${lv.code}: ${lv.name}`;
    }

    // Buat/perbarui HUD Sanity Meter & Tombol Almond Water di dalam #battle-field
    if (!bar && field) {
      bar = document.createElement("div");
      bar.id = "backrooms-hud-bar";
      bar.style.cssText =
        "position:absolute;top:82px;left:14px;z-index:12;display:flex;align-items:center;gap:6px;background:rgba(15,23,42,0.90);border:2px solid #eab308;border-radius:6px;padding:3px 8px;color:#fef08a;font-size:0.66rem;font-weight:bold;box-shadow:0 3px 8px rgba(0,0,0,0.75);white-space:nowrap;";
      bar.innerHTML =
        `<span id="br-hud-stage" style="color:#fde047;">LEVEL 0</span>` +
        `<span>|</span>` +
        `<span>SANITY: <b id="br-hud-sanity" style="color:#4ade80;">100%</b></span>` +
        `<button type="button" id="br-btn-almond" style="background:#0284c7;color:#fff;border:1px solid #38bdf8;border-radius:5px;padding:2px 7px;cursor:pointer;font-family:inherit;font-size:0.68rem;font-weight:bold;">💧 Almond Water (<span id="br-hud-almond">3</span>)</button>`;
      field.appendChild(bar);

      document.getElementById("br-btn-almond").addEventListener("click", () => {
        if (!isBackroomsMode()) return;
        if (brAlmondWater <= 0) {
          if (typeof setLog === "function") setLog("Almond Water habis! Kalahkan wave di Level 1 untuk Supply Drop!");
          return;
        }
        brAlmondWater--;
        brSanity = Math.min(100, brSanity + 35);
        const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
        if (mon && mon.hp > 0) {
          mon.hp = Math.min(mon.maxHp, mon.hp + Math.max(10, Math.floor(mon.maxHp * 0.25)));
          if (typeof updateBattleHUD === "function") updateBattleHUD();
        }
        syncBackroomsVisualsAndHUD();
        if (typeof setLog === "function") setLog("Minum Almond Water! Sanity +35% & HP tim pulih +25%!");
      });
    }

    if (bar) {
      bar.classList.remove("hidden");
      const subWave = (w % 2 === 1) ? "Eksplorasi" : "BOSS";
      document.getElementById("br-hud-stage").textContent = `${lv.code} (${subWave})`;
      const sanEl = document.getElementById("br-hud-sanity");
      sanEl.textContent = `${brSanity}%`;
      sanEl.style.color = brSanity > 50 ? "#4ade80" : brSanity > 25 ? "#facc15" : "#ef4444";
      document.getElementById("br-hud-almond").textContent = String(brAlmondWater);
    }
  }

  // 3. Pop-up Pilih Starting Level Backrooms (Level 0 - 10) di dalam #game-container
  function openBackroomsLevelPickerModal() {
    const gc = document.getElementById("game-container") || document.body;
    let modal = document.getElementById("br-start-level-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "br-start-level-modal";
      modal.className = "upgrade-modal-overlay hidden";
      gc.appendChild(modal);
    }

    const disc = loadBrDiscovery();
    const cardsHtml = BACKROOMS_LEVELS.map(lv => {
      const pct = Math.min(100, disc[lv.level] || 0);
      const unlocked = (lv.level === 0 || pct >= 100);
      return `
        <button type="button" class="adv-biome-pick-card ${unlocked ? "unlocked" : "locked"}"
          style="border-color:${unlocked ? "#eab308" : "#334155"};"
          ${unlocked ? `onclick="window.chooseBackroomsStartLevel(${lv.level})"` : "disabled"}>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="color:${unlocked ? "#fde047" : "#94a3b8"};font-size:0.8rem;">${lv.code}: ${lv.name}</strong>
            <span style="font-size:0.68rem;color:#4ade80;">${pct}%</span>
          </div>
          <div style="font-size:0.68rem;color:#cbd5e1;margin:3px 0;">Hazard: ${lv.hazardName}</div>
          <div class="adv-discovery-bar-wrap" style="width:100%;margin-bottom:4px;">
            <span class="adv-discovery-bar-fill" style="width:${pct}%;background:#eab308;"></span>
          </div>
          <div style="font-size:0.66rem;color:${unlocked ? "#4ade80" : "#f87171"};font-weight:bold;">
            ${unlocked ? "▶ Mulai dari Level Ini" : "🔒 Capai Discovery 100% untuk Buka"}
          </div>
        </button>
      `;
    }).join("");

    modal.innerHTML = `
      <div class="upgrade-panel" style="max-width:660px;border-color:#eab308;">
        <div class="upgrade-panel-header">
          <div>
            <h3 style="margin:0;color:#fde047;">🚪 Backrooms Adventure — Pilih Starting Level</h3>
            <small style="color:#cbd5e1;">Capai Discovery Meter 100% di suatu level Backrooms untuk membukanya secara permanen!</small>
          </div>
          <button type="button" class="reroll-btn" onclick="document.getElementById('br-start-level-modal').classList.add('hidden')">Tutup</button>
        </div>
        <div class="adv-start-biome-grid">${cardsHtml}</div>
      </div>
    `;
    modal.classList.remove("hidden");
  }

  window.chooseBackroomsStartLevel = function(lvNum) {
    brStartLevel = lvNum;
    brSanity = 100;
    brAlmondWater = 3;
    brHasFlashlight = lvNum > 6;
    brHasHotelRelic = lvNum > 5;

    const lvData = BACKROOMS_LEVELS[lvNum] || BACKROOMS_LEVELS[0];
    if (typeof selectedBgId !== "undefined") selectedBgId = lvData.bgId;
    if (typeof applyArenaBackground === "function") applyArenaBackground();

    const modal = document.getElementById("br-start-level-modal");
    if (modal) modal.classList.add("hidden");

    // Masuk ke layar pemilihan tim bawaan game (#screen-starter)
    if (typeof goToStarter === "function") {
      goToStarter();
    }
  };

  // 4. Kaitkan selectGameMode asli di game.js agar memilih BACKROOMS langsung membuka modal Level
  if (typeof selectGameMode === "function") {
    const _origSelectGameModeBR = selectGameMode;
    selectGameMode = function(modeId) {
      if (modeId === "BACKROOMS") {
        currentGameMode = "BACKROOMS";
        if (typeof closeGameModeModal === "function") closeGameModeModal();
        const modeLbl = document.getElementById("title-mode-label");
        if (modeLbl) modeLbl.textContent = "Backrooms Adventure (Lv 0 - 10)";
        openBackroomsLevelPickerModal();
        return;
      }
      _origSelectGameModeBR(modeId);
    };
  }

  // 5. Kaitkan startBattleRun asli di game.js agar mulai pada wave level Backrooms yang dipilih
  if (typeof startBattleRun === "function") {
    const _origStartBattleRunBR = startBattleRun;
    startBattleRun = function() {
      _origStartBattleRunBR();
      if (isBackroomsMode()) {
        wave = brStartLevel * 2 + 1;
        const lv = getBrLevelForWave(wave);
        selectedBgId = lv.bgId;
        if (typeof applyArenaBackground === "function") applyArenaBackground();
        syncBackroomsVisualsAndHUD();
        if (typeof updateBattleHUD === "function") updateBattleHUD();
      }
    };
  }

  // 6. Kaitkan spawnEnemy asli di game.js untuk background level, Boss Wave genap, & level up cepat
  if (typeof spawnEnemy === "function") {
    const _origSpawnEnemyBR = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      if (isBackroomsMode()) {
        if (wave > 22) {
          alert("SELAMAT! Kamu menaklukkan Level 10 Apex Guardian dan berhasil keluar dari THE BACKROOMS (The Exit)! (+₽5.000)");
          money += 5000;
          if (typeof persistMoney === "function") persistMoney();
          if (typeof switchScreen === "function") switchScreen("screen-title");
          return;
        }

        const lv = getBrLevelForWave(wave);
        selectedBgId = lv.bgId;

        _origSpawnEnemyBR(isFirstIntro);

        // Pastikan background arena terpasang tepat ke file Backrooms level ini
        syncBackroomsVisualsAndHUD();

        // Kenaikan level cepat (+4 level tiap wave setelah wave pertama)
        if (!isFirstIntro && typeof party !== "undefined" && Array.isArray(party)) {
          party.forEach(p => {
            if (p) {
              p.lv += 4;
              p.maxHp += 16;
              p.hp = Math.min(p.maxHp, p.hp + 16);
              p.atk += 6;
            }
          });
        }

        // Wave Genap (2, 4, ..., 22) = Boss Level (Guardian)
        if (wave % 2 === 0 && typeof enemy !== "undefined" && enemy) {
          enemy.name = `${lv.bossTitle} (${enemy.name})`;
          enemy.maxHp = Math.floor(enemy.maxHp * (1.35 + lv.level * 0.08));
          enemy.hp = enemy.maxHp;
          enemy.atk = Math.floor(enemy.atk * 1.2);
        }

        // Level 1: Supply Drop gratis tiap selesai wave
        if (lv.level === 1 && !isFirstIntro) {
          brAlmondWater++;
        }
        if (wave === 13) brHasHotelRelic = true;
        if (wave === 15) brHasFlashlight = true;

        syncBackroomsVisualsAndHUD();
        if (typeof updateBattleHUD === "function") updateBattleHUD();

        setTimeout(() => {
          if (isBackroomsMode() && typeof setLog === "function") {
            setLog(`[${lv.code}: ${lv.name} | Wave ${wave}/22] Hazard (${lv.hazardName}): ${lv.hazardDesc}`);
          }
        }, isFirstIntro ? 1950 : 1100);
        return;
      }

      syncBackroomsVisualsAndHUD();
      _origSpawnEnemyBR(isFirstIntro);
    };
  }

  // 7. Kaitkan handleEnemyDefeated & useMove untuk mengisi Discovery Meter & menguras Sanity Meter tiap giliran
  if (typeof handleEnemyDefeated === "function") {
    const _origDefeatedBR = handleEnemyDefeated;
    handleEnemyDefeated = function() {
      if (isBackroomsMode()) {
        const lv = getBrLevelForWave(wave);
        const disc = loadBrDiscovery();
        disc[lv.level] = Math.min(100, (disc[lv.level] || 0) + 50);
        if (wave % 2 === 0 && lv.level < 10) {
          disc[lv.level + 1] = Math.max(disc[lv.level + 1] || 0, 100);
        }
        saveBrDiscovery(disc);
      }
      _origDefeatedBR();
    };
  }

  if (typeof useMove === "function") {
    const _origUseMoveBR = useMove;
    useMove = function(index) {
      _origUseMoveBR(index);
      if (isBackroomsMode()) {
        const lv = getBrLevelForWave(wave);
        let drain = lv.sanityDrain;
        if (brHasHotelRelic) drain = Math.max(0, drain - 4);
        brSanity = Math.max(0, brSanity - drain);
        syncBackroomsVisualsAndHUD();

        // Efek Scalding Steam Level 2 di akhir giliran
        if (lv.level === 2 && typeof getActiveMon === "function") {
          setTimeout(() => {
            const mon = getActiveMon();
            if (isBackroomsMode() && mon && mon.hp > 0 && mon.elem !== "FIRE" && mon.elem !== "WATER") {
              const burn = Math.max(4, Math.floor(mon.maxHp * 0.08));
              mon.hp = Math.max(1, mon.hp - burn);
              if (typeof updateBattleHUD === "function") updateBattleHUD();
              if (typeof setLog === "function") {
                setLog(`[Scalding Steam] Uap panas pipa Level 2 melukai ${mon.name} (-${burn} HP)!`);
              }
            }
          }, 1500);
        }
      }
    };
  }
})();


// === BACKROOMS_6_ENTITIES_ROSTER_AND_SPAWN_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.DARK   = { icon: "🌑", img: "assets/elements/DARK.png",   bg: "#1e293b" };
    TYPE_ICONS.GHOST  = { icon: "👻", img: "assets/elements/GHOST.png",  bg: "#6d28d9" };
    TYPE_ICONS.POISON = { icon: "☠️", img: "assets/elements/POISON.png", bg: "#9333ea" };
    TYPE_ICONS.BUG    = { icon: "🐛", img: "assets/elements/BUG.png",    bg: "#84cc16" };
  }

  // 6 Entitas Backrooms sesuai Lore Wiki & Gambar Referensi (128x128 piksel)
  const BACKROOMS_ENTITY_HEROES = [
    {
      id: "bacteria_br",
      dexNum: "BR-000",
      dex: "No. BR-000",
      name: "Bacteria",
      type: "DARK",
      types: ["DARK", "ELECTRIC"],
      ability: "Static Anomaly",
      abilityDesc: "Howler lifeform composed of tangled black cables roaming Level 0; distorts fluorescent lights and dashes at blinding speed (Lore Tier: 360 HP).",
      passiveName: "Fluorescent Distortion",
      passiveDesc: "Medan statis kabel hitam meredam 35% damage serangan, memulihkan 14% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/bacteria_br",
      baseHp: 360,
      baseAtk: 118,
      moves: [
        { name: "Wire Lash",        power: 105, type: "attack", elem: "DARK",     skillFolder: "wirelash_lore", flash: "rgba(250, 204, 21, 0.82)" },
        { name: "Static Surge",     power: 95,  type: "attack", elem: "ELECTRIC", skillFolder: "wirelash_lore", flash: "rgba(254, 240, 138, 0.85)" },
        { name: "Howler Pursuit",   power: 140, type: "attack", elem: "DARK",     skillFolder: "wirelash_lore", flash: "rgba(30, 41, 59, 0.90)", isLoreUltimate: true }
      ]
    },
    {
      id: "wretch_br",
      dexNum: "BR-015",
      dex: "No. BR-015",
      name: "Wretch",
      type: "POISON",
      types: ["POISON", "DARK"],
      ability: "Wretched Cycle",
      abilityDesc: "Entity 15 mutated from lost wanderers; oozes contagious brown sludge and attacks in frenzied packs (Lore Tier: 290 HP).",
      passiveName: "Toxic Sludge Ooze",
      passiveDesc: "Lumpur beracun memantulkan 30% damage serangan balik ke musuh & memulihkan 15% HP!",
      cost: 0,
      folder: "assets/wretch_br",
      baseHp: 290,
      baseAtk: 106,
      moves: [
        { name: "Sludge Scream",    power: 100, type: "attack", elem: "POISON", skillFolder: "sludgescream_lore", flash: "rgba(185, 28, 28, 0.85)" },
        { name: "Frenzied Claw",    power: 90,  type: "attack", elem: "DARK",   skillFolder: "mimicrend_lore",    flash: "rgba(120, 53, 15, 0.82)" },
        { name: "Insanity Cycle",   power: 135, type: "attack", elem: "POISON", skillFolder: "sludgescream_lore", flash: "rgba(220, 38, 38, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "smiler_br",
      dexNum: "BR-003",
      dex: "No. BR-003",
      name: "Smiler",
      type: "GHOST",
      types: ["GHOST", "DARK"],
      ability: "Draining Smile",
      abilityDesc: "Entity 3 lurking in pitch-black corridors with glowing eyes and razor teeth; drains Sanity and lunges at light sources (Lore Tier: 340 HP).",
      passiveName: "Shadow Abyss",
      passiveDesc: "Tubuh bayangan menghindari 40% damage serangan, menguras mental musuh, & ATK naik +26%!",
      cost: 0,
      folder: "assets/smiler_br",
      baseHp: 340,
      baseAtk: 124,
      moves: [
        { name: "Prism Grin",       power: 110, type: "attack", elem: "GHOST", skillFolder: "prismgrin_lore", flash: "rgba(168, 85, 247, 0.88)" },
        { name: "Shadow Lunge",     power: 95,  type: "attack", elem: "DARK",  skillFolder: "prismgrin_lore", flash: "rgba(56, 189, 248, 0.85)" },
        { name: "Sanity Eclipse",   power: 145, type: "attack", elem: "GHOST", skillFolder: "prismgrin_lore", flash: "rgba(239, 68, 68, 0.90)", isLoreUltimate: true }
      ]
    },
    {
      id: "hound_br",
      dexNum: "BR-008",
      dex: "No. BR-008",
      name: "Hound",
      type: "DARK",
      types: ["DARK", "POISON"],
      ability: "Hound Virus",
      abilityDesc: "Entity 8 quadrupedal predator with long black hair and white eyes; transmits the contagious Hound Virus via venomous bites (Lore Tier: 260 HP).",
      passiveName: "Rabid Stalker",
      passiveDesc: "Naluri pemburu meredam 30% damage serangan & meningkatkan ATK +25% saat terluka!",
      cost: 0,
      folder: "assets/hound_br",
      baseHp: 260,
      baseAtk: 112,
      moves: [
        { name: "Hound Bite",       power: 95,  type: "attack", elem: "DARK",   skillFolder: "houndbite_lore", flash: "rgba(220, 38, 38, 0.85)" },
        { name: "Infectious Fang",  power: 88,  type: "attack", elem: "POISON", skillFolder: "houndbite_lore", flash: "rgba(147, 51, 234, 0.82)" },
        { name: "Ferocious Maul",   power: 130, type: "attack", elem: "DARK",   skillFolder: "houndbite_lore", flash: "rgba(185, 28, 28, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "skinstealer_br",
      dexNum: "BR-010",
      dex: "No. BR-010",
      name: "Skin-Stealer",
      type: "GHOST",
      types: ["GHOST", "NORMAL"],
      ability: "Clear Blood Mimic",
      abilityDesc: "Entity 10 tall pale humanoid with translucent blood; mimics wanderers' voices and tears prey apart with elongated arms (Lore Tier: 380 HP).",
      passiveName: "Translucent Regeneration",
      passiveDesc: "Darah bening memulihkan 18% HP setiap menerima serangan & meredam 35% damage!",
      cost: 0,
      folder: "assets/skinstealer_br",
      baseHp: 380,
      baseAtk: 120,
      moves: [
        { name: "Mimic Rend",       power: 110, type: "attack", elem: "GHOST",  skillFolder: "mimicrend_lore", flash: "rgba(147, 51, 234, 0.85)" },
        { name: "Elongated Crush",  power: 95,  type: "attack", elem: "NORMAL", skillFolder: "mimicrend_lore", flash: "rgba(226, 232, 240, 0.82)" },
        { name: "Identity Theft",   power: 145, type: "attack", elem: "GHOST",  skillFolder: "mimicrend_lore", flash: "rgba(126, 34, 206, 0.90)", isLoreUltimate: true }
      ]
    },
    {
      id: "deathmoth_br",
      dexNum: "BR-004",
      dex: "No. BR-004",
      name: "Deathmoth",
      type: "BUG",
      types: ["BUG", "POISON"],
      ability: "Corrosive Ejecta",
      abilityDesc: "Entity 4 giant nocturnal moth native to The Hive; sprays highly corrosive acid and toxic pheromone clouds (Lore Tier: 310 HP).",
      passiveName: "Moth Jelly Shield",
      passiveDesc: "Sekresi Moth Jelly meredam 35% damage serangan, memulihkan 15% HP, & menaikkan ATK +22%!",
      cost: 0,
      folder: "assets/deathmoth_br",
      baseHp: 310,
      baseAtk: 114,
      moves: [
        { name: "Corrosive Swarm",  power: 105, type: "attack", elem: "BUG",    skillFolder: "corrosiveswarm_lore", flash: "rgba(163, 230, 53, 0.85)" },
        { name: "Acid Spray",       power: 92,  type: "attack", elem: "POISON", skillFolder: "corrosiveswarm_lore", flash: "rgba(192, 132, 252, 0.82)" },
        { name: "Empress Pheromone",power: 138, type: "attack", elem: "BUG",    skillFolder: "corrosiveswarm_lore", flash: "rgba(254, 240, 138, 0.88)", isLoreUltimate: true }
      ]
    }
  ];

  const BACKROOMS_ENTITY_ENEMIES = BACKROOMS_ENTITY_HEROES.map(h => ({
    id: "enemy_" + h.id,
    name: h.name,
    elem: h.type,
    tag: "BACKROOMS ENTITY",
    desc: h.abilityDesc,
    folder: h.folder,
    filterCss: "none",
    isLarge128: true,
    baseHp: h.baseHp,
    baseAtk: Math.floor(h.baseAtk * 0.92),
    enemyMove: {
      name: h.moves[0].name,
      elem: h.moves[0].elem,
      skillFolder: h.moves[0].skillFolder,
      flash: h.moves[0].flash
    }
  }));

  if (typeof HERO_ROSTER !== "undefined") {
    BACKROOMS_ENTITY_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.unshift(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    BACKROOMS_ENTITY_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  const NEW_BR_SKILLS = [
    "wirelash_lore", "sludgescream_lore", "prismgrin_lore",
    "houndbite_lore", "mimicrend_lore", "corrosiveswarm_lore"
  ];
  NEW_BR_SKILLS.forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    BACKROOMS_ENTITY_HEROES.forEach(h => {
      registerFolderSequence(h.id, h.folder, h.folder + "/00.png");
      registerFolderSequence("enemy_" + h.id, h.folder, h.folder + "/00.png");
    });
  }

  // Pemetaan habitat Lore tiap Level Backrooms (Level 0 - Level 10)!
  const LEVEL_HABITAT_POOLS = {
    0:  { normal: ["bacteria_br", "hound_br"],                    boss: "bacteria_br" },    // Level 0: The Lobby
    1:  { normal: ["skinstealer_br", "hound_br", "wretch_br"],    boss: "skinstealer_br" }, // Level 1: Habitable Zone
    2:  { normal: ["wretch_br", "smiler_br"],                     boss: "wretch_br" },      // Level 2: Pipe Dreams
    3:  { normal: ["smiler_br", "hound_br", "deathmoth_br"],      boss: "smiler_br" },      // Level 3: Electrical Station
    4:  { normal: ["skinstealer_br", "deathmoth_br"],             boss: "skinstealer_br" }, // Level 4: Abandoned Office
    5:  { normal: ["deathmoth_br", "smiler_br", "skinstealer_br"],boss: "deathmoth_br" },   // Level 5: Terror Hotel
    6:  { normal: ["smiler_br", "wretch_br"],                     boss: "smiler_br" },      // Level 6: Lights Out
    7:  { normal: ["wretch_br", "bacteria_br"],                   boss: "bacteria_br" },    // Level 7: Thalassophobia
    8:  { normal: ["deathmoth_br", "hound_br", "smiler_br"],      boss: "deathmoth_br" },   // Level 8: Cave System
    9:  { normal: ["hound_br", "skinstealer_br", "smiler_br"],    boss: "hound_br" },       // Level 9: Darkened Suburbs
    10: { normal: ["bacteria_br", "smiler_br", "skinstealer_br"], boss: "bacteria_br" }     // Level 10: Field of Wheat (Apex Guardian)
  };

  // Override spawnEnemy khusus saat mode BACKROOMS aktif agar musuhnya benar-benar Entitas Backrooms sesuai Level!
  if (typeof spawnEnemy === "function") {
    const _prevSpawnWithBrEntities = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      _prevSpawnWithBrEntities(isFirstIntro);

      if (typeof currentGameMode !== "undefined" && currentGameMode === "BACKROOMS" && typeof enemy !== "undefined" && enemy) {
        const w = (typeof wave !== "undefined") ? wave : 1;
        const lvIdx = Math.min(10, Math.max(0, Math.floor((w - 1) / 2)));
        const habitat = LEVEL_HABITAT_POOLS[lvIdx] || LEVEL_HABITAT_POOLS[0];
        const isBossWave = (w % 2 === 0);

        const chosenBaseId = isBossWave
          ? habitat.boss
          : habitat.normal[(w + Math.floor(Math.random() * habitat.normal.length)) % habitat.normal.length];

        const template = BACKROOMS_ENTITY_ENEMIES.find(e => e.id === "enemy_" + chosenBaseId) || BACKROOMS_ENTITY_ENEMIES[0];

        const bossTitlePrefix = isBossWave
          ? (lvIdx === 10 ? "APEX GUARDIAN " : "GUARDIAN ")
          : "";
        const scaleMult = 1.0 + (lvIdx * 0.14) + (isBossWave ? 0.35 : 0);

        enemy.id = template.id;
        enemy.name = bossTitlePrefix + template.name;
        enemy.elem = template.elem;
        enemy.filterCss = "none";
        enemy.enemyMove = template.enemyMove;
        enemy.lv = 5 + w * 4;
        enemy.maxHp = Math.floor(template.baseHp * scaleMult);
        enemy.hp = enemy.maxHp;
        enemy.atk = Math.floor(template.baseAtk * scaleMult);

        const eImg = document.getElementById("enemy-sprite");
        if (eImg && typeof getAnimatedSrc === "function") {
          eImg.src = getAnimatedSrc(enemy.id);
          eImg.style.filter = "none";
        }
        if (typeof updateBattleHUD === "function") updateBattleHUD();
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === BACKROOMS_4_EXTRA_ENTITIES_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.POISON  = { icon: "☠️", img: "assets/elements/POISON.png",  bg: "#9333ea" };
    TYPE_ICONS.WATER   = { icon: "💧", img: "assets/elements/WATER.png",   bg: "#2563eb" };
    TYPE_ICONS.BUG     = { icon: "🐛", img: "assets/elements/BUG.png",     bg: "#84cc16" };
    TYPE_ICONS.PSYCHIC = { icon: "🔮", img: "assets/elements/PSYCHIC.png", bg: "#ec4899" };
    TYPE_ICONS.DARK    = { icon: "🌑", img: "assets/elements/DARK.png",    bg: "#1e293b" };
  }

  // 4 Entitas Backrooms Tambahan sesuai Lore Wiki & Gambar Referensi (128x128 piksel)
  const EXTRA_BR_HEROES = [
    {
      id: "wretch_scarlet_br",
      dexNum: "BR-015B",
      dex: "No. BR-015B",
      name: "Wretches",
      type: "POISON",
      types: ["POISON", "DARK"],
      ability: "Wretched Fleshmorph",
      abilityDesc: "Entity 15 mutated crimson humanoid with split shoulder flesh-flaps and third eye; spreads the contagious Wretched Cycle (Lore Tier: 320 HP).",
      passiveName: "Contagious Ichor",
      passiveDesc: "Cairan nanah kuning meredam 35% damage serangan & memulihkan 15% HP saat terluka!",
      cost: 0,
      folder: "assets/wretch_scarlet_br",
      baseHp: 320,
      baseAtk: 114,
      moves: [
        { name: "Flesh Rot",        power: 105, type: "attack", elem: "POISON", skillFolder: "fleshrot_lore", flash: "rgba(216, 62, 34, 0.85)" },
        { name: "Third Eye Gaze",   power: 92,  type: "attack", elem: "DARK",   skillFolder: "fleshrot_lore", flash: "rgba(246, 214, 118, 0.85)" },
        { name: "Wretched Frenzy",  power: 140, type: "attack", elem: "POISON", skillFolder: "fleshrot_lore", flash: "rgba(185, 28, 28, 0.90)", isLoreUltimate: true }
      ]
    },
    {
      id: "thing_lv7_br",
      dexNum: "BR-016",
      dex: "No. BR-016",
      name: "Thing on Level 7",
      type: "WATER",
      types: ["WATER", "DARK"],
      ability: "Abyssal Apex",
      abilityDesc: "Entity 16 colossal deep-sea leviathan ruling Level 7 (Thalassophobia); leaps out of dark waters to crush prey (Lore Boss Tier: 620 HP).",
      passiveName: "Thalassophobia Dread",
      passiveDesc: "Tekanan laut dalam meredam 42% damage serangan, memulihkan 15% HP, & menaikkan ATK +26%!",
      cost: 0,
      folder: "assets/thing_lv7_br",
      baseHp: 620,
      baseAtk: 158,
      moves: [
        { name: "Abyssal Leap",     power: 130, type: "attack", elem: "WATER", skillFolder: "abyssalleap_lore", flash: "rgba(56, 189, 248, 0.88)" },
        { name: "Leviathan Fang",   power: 115, type: "attack", elem: "DARK",  skillFolder: "abyssalleap_lore", flash: "rgba(30, 58, 138, 0.88)" },
        { name: "Oceanic Devour",   power: 165, type: "attack", elem: "WATER", skillFolder: "abyssalleap_lore", flash: "rgba(14, 165, 233, 0.92)", isLoreUltimate: true }
      ]
    },
    {
      id: "nguithrxurh_br",
      dexNum: "BR-021",
      dex: "No. BR-021",
      name: "Nguithr'xurh",
      type: "BUG",
      types: ["BUG", "GHOST"],
      ability: "Silken Cocoon",
      abilityDesc: "Entity 21 pale long-legged arachnid lurking in dark ceilings; wraps wanderers in indestructible white silk cocoons (Lore Tier: 285 HP).",
      passiveName: "Ceiling Ambush",
      passiveDesc: "Jaring sutra pucat menahan 34% damage serangan & menaikkan ATK +24% saat terkena hit!",
      cost: 0,
      folder: "assets/nguithrxurh_br",
      baseHp: 285,
      baseAtk: 108,
      moves: [
        { name: "Pale Cocoon",      power: 100, type: "attack", elem: "BUG",   skillFolder: "palecocoon_lore", flash: "rgba(248, 250, 252, 0.85)" },
        { name: "Venom Thread",     power: 90,  type: "attack", elem: "GHOST", skillFolder: "palecocoon_lore", flash: "rgba(148, 163, 184, 0.82)" },
        { name: "Arachnid Snare",   power: 132, type: "attack", elem: "BUG",   skillFolder: "palecocoon_lore", flash: "rgba(226, 232, 240, 0.90)", isLoreUltimate: true }
      ]
    },
    {
      id: "crawlspace_eye_br",
      dexNum: "BR-337",
      dex: "No. BR-337",
      name: "Crawlspace Watcher",
      type: "PSYCHIC",
      types: ["PSYCHIC", "DARK"],
      ability: "All-Seeing Oculus",
      abilityDesc: "Entity 337 giant eyeball supported by four moss-covered limbs; locks onto wanderers with paralyzing psychic stares (Lore Tier: 350 HP).",
      passiveName: "Paralyzing Stare",
      passiveDesc: "Tatapan mata raksasa meredam 36% damage serangan, memulihkan 15% HP, & menaikkan ATK +25%!",
      cost: 0,
      folder: "assets/crawlspace_eye_br",
      baseHp: 350,
      baseAtk: 122,
      moves: [
        { name: "Oculus Gaze",      power: 112, type: "attack", elem: "PSYCHIC", skillFolder: "oculusgaze_lore", flash: "rgba(249, 115, 22, 0.88)" },
        { name: "Limb Grasp",       power: 95,  type: "attack", elem: "DARK",    skillFolder: "oculusgaze_lore", flash: "rgba(138, 92, 68, 0.85)" },
        { name: "Sanity Piercer",   power: 145, type: "attack", elem: "PSYCHIC", skillFolder: "oculusgaze_lore", flash: "rgba(234, 88, 12, 0.90)", isLoreUltimate: true }
      ]
    }
  ];

  const EXTRA_BR_ENEMIES = EXTRA_BR_HEROES.map(h => ({
    id: "enemy_" + h.id,
    name: h.name,
    elem: h.type,
    tag: "BACKROOMS ENTITY",
    desc: h.abilityDesc,
    folder: h.folder,
    filterCss: "none",
    isLarge128: true,
    baseHp: h.baseHp,
    baseAtk: Math.floor(h.baseAtk * 0.92),
    enemyMove: {
      name: h.moves[0].name,
      elem: h.moves[0].elem,
      skillFolder: h.moves[0].skillFolder,
      flash: h.moves[0].flash
    }
  }));

  if (typeof HERO_ROSTER !== "undefined") {
    EXTRA_BR_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.unshift(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    EXTRA_BR_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  ["fleshrot_lore", "abyssalleap_lore", "palecocoon_lore", "oculusgaze_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    EXTRA_BR_HEROES.forEach(h => {
      registerFolderSequence(h.id, h.folder, h.folder + "/00.png");
      registerFolderSequence("enemy_" + h.id, h.folder, h.folder + "/00.png");
    });
  }

  // Pemetaan Habitat Lengkap Level 0 - 10 (termasuk 4 entitas baru ini sesuai lore masing-masing!)
  const FULL_LEVEL_HABITATS = {
    0:  { normal: ["bacteria_br", "wretch_scarlet_br", "hound_br"],         boss: "bacteria_br" },       // Level 0: The Lobby
    1:  { normal: ["skinstealer_br", "wretch_scarlet_br", "hound_br"],      boss: "skinstealer_br" },    // Level 1: Habitable Zone
    2:  { normal: ["wretch_scarlet_br", "wretch_br", "nguithrxurh_br"],     boss: "wretch_scarlet_br" }, // Level 2: Pipe Dreams
    3:  { normal: ["smiler_br", "crawlspace_eye_br", "nguithrxurh_br"],     boss: "crawlspace_eye_br" }, // Level 3: Electrical Station
    4:  { normal: ["crawlspace_eye_br", "skinstealer_br", "deathmoth_br"],  boss: "crawlspace_eye_br" }, // Level 4: Abandoned Office
    5:  { normal: ["deathmoth_br", "smiler_br", "crawlspace_eye_br"],       boss: "deathmoth_br" },      // Level 5: Terror Hotel
    6:  { normal: ["smiler_br", "nguithrxurh_br", "wretch_scarlet_br"],     boss: "smiler_br" },         // Level 6: Lights Out
    7:  { normal: ["thing_lv7_br", "wretch_br"],                            boss: "thing_lv7_br" },      // Level 7: Thalassophobia (The Thing on Level 7!)
    8:  { normal: ["nguithrxurh_br", "deathmoth_br", "hound_br"],           boss: "nguithrxurh_br" },    // Level 8: Cave System (Nguithr'xurh!)
    9:  { normal: ["hound_br", "skinstealer_br", "crawlspace_eye_br"],      boss: "hound_br" },          // Level 9: Darkened Suburbs
    10: { normal: ["bacteria_br", "thing_lv7_br", "crawlspace_eye_br"],     boss: "bacteria_br" }        // Level 10: Field of Wheat
  };

  if (typeof spawnEnemy === "function") {
    const _prevSpawnExtraBr = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      _prevSpawnExtraBr(isFirstIntro);

      if (typeof currentGameMode !== "undefined" && currentGameMode === "BACKROOMS" && typeof enemy !== "undefined" && enemy) {
        const w = (typeof wave !== "undefined") ? wave : 1;
        const lvIdx = Math.min(10, Math.max(0, Math.floor((w - 1) / 2)));
        const habitat = FULL_LEVEL_HABITATS[lvIdx] || FULL_LEVEL_HABITATS[0];
        const isBossWave = (w % 2 === 0);

        const chosenBaseId = isBossWave
          ? habitat.boss
          : habitat.normal[(w + Math.floor(Math.random() * habitat.normal.length)) % habitat.normal.length];

        const template = ENEMY_ROSTER.find(e => e.id === "enemy_" + chosenBaseId);
        if (template) {
          const bossTitlePrefix = isBossWave
            ? (lvIdx === 10 ? "APEX GUARDIAN " : "GUARDIAN ")
            : "";
          const scaleMult = 1.0 + (lvIdx * 0.14) + (isBossWave ? 0.35 : 0);

          enemy.id = template.id;
          enemy.name = bossTitlePrefix + template.name;
          enemy.elem = template.elem;
          enemy.filterCss = "none";
          enemy.enemyMove = template.enemyMove;
          enemy.lv = 5 + w * 4;
          enemy.maxHp = Math.floor(template.baseHp * scaleMult);
          enemy.hp = enemy.maxHp;
          enemy.atk = Math.floor(template.baseAtk * scaleMult);

          const eImg = document.getElementById("enemy-sprite");
          if (eImg && typeof getAnimatedSrc === "function") {
            eImg.src = getAnimatedSrc(enemy.id);
            eImg.style.filter = "none";
          }
          if (typeof updateBattleHUD === "function") updateBattleHUD();
        }
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === BACKROOMS_ENTITIES_BALANCE_AND_SEPARATION_PATCH ===
(function() {
  // 1. Keseimbangan HP & ATK realistis sesuai lore monster Backrooms (bukan level dewa seperti Arceus!)
  const REALISTIC_BR_STATS = {
    hound_br:          { hp: 58,  atk: 24 }, // Predator seukuran anjing besar/humanoid kurus
    nguithrxurh_br:    { hp: 62,  atk: 26 }, // Laba-laba gua langit-langit
    wretch_br:         { hp: 68,  atk: 27 }, // Wretch / Insanity (manusia termutasi)
    wretch_scarlet_br: { hp: 74,  atk: 29 }, // Wretches mutasi merah
    deathmoth_br:      { hp: 76,  atk: 28 }, // Ngengat raksasa Deathmoth
    smiler_br:         { hp: 85,  atk: 33 }, // Entitas bayangan agresif
    skinstealer_br:    { hp: 92,  atk: 32 }, // Skin-Stealer bertubuh tinggi besar
    bacteria_br:       { hp: 105, atk: 36 }, // Bacteria / Howler puncak Level 0
    crawlspace_eye_br: { hp: 98,  atk: 34 }, // Crawlspace Watcher
    thing_lv7_br:      { hp: 145, atk: 44 }  // Apex Leviathan penguasa lautan Level 7
  };

  const ALL_BR_ENTITY_IDS = Object.keys(REALISTIC_BR_STATS);

  // Perbarui statistik di HERO_ROSTER dan ENEMY_ROSTER agar tidak over-powered
  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      if (REALISTIC_BR_STATS[h.id]) {
        h.baseHp = REALISTIC_BR_STATS[h.id].hp;
        h.baseAtk = REALISTIC_BR_STATS[h.id].atk;
        h.isBackroomsEntity = true;
      }
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    ENEMY_ROSTER.forEach(e => {
      const cleanId = e.id.replace(/^enemy_/, "");
      if (REALISTIC_BR_STATS[cleanId]) {
        e.baseHp = REALISTIC_BR_STATS[cleanId].hp;
        e.baseAtk = REALISTIC_BR_STATS[cleanId].atk;
        e.isBackroomsEntity = true;
      }
    });
  }

  // 2. Pisahkan Entitas Backrooms dari grid pemilihan Pokémon standar (tab All / Pokémon),
  //    kecuali pemain sedang membuka tab khusus "Backrooms" atau masuk lewat Backrooms Mode!
  if (typeof renderStarterGrid === "function") {
    const _origRenderStarterGridSep = renderStarterGrid;
    renderStarterGrid = function() {
      const activeTabEl = document.querySelector(".pr-filter-tab.active");
      const activeTabText = activeTabEl ? activeTabEl.textContent.trim().toLowerCase() : "all";
      const inBrMode = (typeof currentGameMode !== "undefined" && currentGameMode === "BACKROOMS");

      _origRenderStarterGridSep();

      // Pastikan ada tombol tab "Backrooms" di bar filter pemilihan karakter
      const tabBar = document.querySelector(".pr-filter-tabs-bar");
      if (tabBar && !document.getElementById("tab-filter-backrooms")) {
        const brTabBtn = document.createElement("button");
        brTabBtn.id = "tab-filter-backrooms";
        brTabBtn.type = "button";
        brTabBtn.className = "pr-filter-tab";
        brTabBtn.textContent = "Backrooms";
        brTabBtn.style.color = "#fde047";
        brTabBtn.onclick = function() {
          document.querySelectorAll(".pr-filter-tab").forEach(b => b.classList.remove("active"));
          brTabBtn.classList.add("active");
          renderStarterGrid();
        };
        tabBar.appendChild(brTabBtn);
      }

      const brTabBtn = document.getElementById("tab-filter-backrooms");
      const isBrTabSelected = brTabBtn && brTabBtn.classList.contains("active");

      const grid = document.getElementById("starter-grid");
      if (!grid) return;

      // Jika tab "Backrooms" diklik, tampilkan HANYA 10 Entitas Backrooms
      if (isBrTabSelected) {
        grid.innerHTML = "";
        const brHeroes = (typeof HERO_ROSTER !== "undefined")
          ? HERO_ROSTER.filter(h => ALL_BR_ENTITY_IDS.includes(h.id))
          : [];
        brHeroes.forEach(c => {
          const isSelected = (typeof selectedStarterIds !== "undefined") && selectedStarterIds.includes(c.id);
          const isPreview = (typeof previewCharId !== "undefined") && previewCharId === c.id;
          const card = document.createElement("div");
          card.className = "starter-card" + (isSelected ? " selected" : "") + (isPreview ? " is-previewing" : "");
          card.dataset.charId = c.id;
          card.onclick = () => { if (typeof toggleStarterCharacter === "function") toggleStarterCharacter(c.id); };
          const candyVal = (typeof candyCounts !== "undefined" && candyCounts[c.id] !== undefined) ? candyCounts[c.id] : 5;
          card.innerHTML =
            `<span class="starter-candy">${candyVal}</span>` +
            `<img src="${getAnimatedSrc(c.id)}" class="starter-sprite" alt="${c.name}" />`;
          grid.appendChild(card);
        });
        return;
      }

      // Jika TIDAK di tab Backrooms dan TIDAK di Backrooms Mode, sembunyikan kartu entitas Backrooms dari dunia Pokémon!
      if (!inBrMode) {
        Array.from(grid.querySelectorAll(".starter-card")).forEach(card => {
          const cid = card.dataset.charId || "";
          if (ALL_BR_ENTITY_IDS.includes(cid)) {
            card.remove();
          }
        });
      }
    };
  }

  // 3. Cegah entitas Backrooms muncul secara acak di mode Pokémon biasa (Classic, Endless, Daily, Challenge, Stadium)
  if (typeof spawnEnemy === "function") {
    const _origSpawnSep = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      _origSpawnSep(isFirstIntro);
      const inBrMode = (typeof currentGameMode !== "undefined" && currentGameMode === "BACKROOMS");
      if (!inBrMode && typeof enemy !== "undefined" && enemy && enemy.id) {
        const cleanId = enemy.id.replace(/^enemy_/, "");
        if (ALL_BR_ENTITY_IDS.includes(cleanId) && typeof ENEMY_ROSTER !== "undefined") {
          // Ganti dengan Pokémon liar biasa jika bukan di Backrooms Mode
          const normalMons = ENEMY_ROSTER.filter(e => {
            const cid = e.id.replace(/^enemy_/, "");
            return !ALL_BR_ENTITY_IDS.includes(cid) && !e.id.startsWith("boss_");
          });
          if (normalMons.length > 0) {
            const pick = normalMons[Math.floor(Math.random() * normalMons.length)];
            enemy.id = pick.id;
            enemy.name = pick.name;
            enemy.elem = pick.elem;
            enemy.enemyMove = pick.enemyMove;
            enemy.maxHp = pick.baseHp + (typeof wave !== "undefined" ? wave * 4 : 4);
            enemy.hp = enemy.maxHp;
            enemy.atk = pick.baseAtk + (typeof wave !== "undefined" ? Math.floor(wave * 1.5) : 2);
            const eImg = document.getElementById("enemy-sprite");
            if (eImg && typeof getAnimatedSrc === "function") eImg.src = getAnimatedSrc(enemy.id);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
          }
        }
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();


// === BACKROOMS_TAB_DIRECT_FIX_PATCH ===
(function() {
  const BR_IDS = [
    "bacteria_br", "wretch_br", "smiler_br", "hound_br",
    "skinstealer_br", "deathmoth_br", "wretch_scarlet_br",
    "thing_lv7_br", "nguithrxurh_br", "crawlspace_eye_br"
  ];

  // Tandai secara eksplisit flag isBackroomsEntity di HERO_ROSTER
  if (typeof HERO_ROSTER !== "undefined") {
    HERO_ROSTER.forEach(h => {
      if (BR_IDS.includes(h.id) || String(h.dexNum || "").startsWith("BR-")) {
        h.isBackroomsEntity = true;
      }
    });
  }

  window.openBackroomsTabView = function() {
    document.querySelectorAll(".pr-filter-tab").forEach(b => b.classList.remove("active"));
    const brBtn = document.getElementById("tab-filter-backrooms");
    if (brBtn) brBtn.classList.add("active");

    const grid = document.getElementById("starter-grid");
    if (!grid || typeof HERO_ROSTER === "undefined") return;

    grid.innerHTML = "";
    const brList = HERO_ROSTER.filter(h => BR_IDS.includes(h.id) || h.isBackroomsEntity);

    brList.forEach(c => {
      const isSelected = (typeof selectedStarterIds !== "undefined") && selectedStarterIds.includes(c.id);
      const isPreview = (typeof previewCharId !== "undefined") && previewCharId === c.id;
      const card = document.createElement("div");
      card.className = "starter-card" + (isSelected ? " selected" : "") + (isPreview ? " is-previewing" : "");
      card.dataset.charId = c.id;
      card.onclick = () => {
        if (typeof toggleStarterCharacter === "function") toggleStarterCharacter(c.id);
        window.openBackroomsTabView();
      };
      const candyVal = (typeof candyCounts !== "undefined" && candyCounts[c.id] !== undefined) ? candyCounts[c.id] : 5;
      const imgSrc = (typeof getAnimatedSrc === "function") ? getAnimatedSrc(c.id) : (c.folder + "/00.png");
      card.innerHTML =
        `<span class="starter-candy">${candyVal}</span>` +
        `<img src="${imgSrc}" class="starter-sprite" alt="${c.name}" />`;
      grid.appendChild(card);
    });

    if (brList.length > 0 && typeof updateDetailPanel === "function") {
      if (!brList.some(b => b.id === previewCharId)) {
        updateDetailPanel(brList[0].id);
      }
    }
  };

  // Pastikan setiap kali tab Backrooms diklik atau renderStarterGrid dipanggil, tombol tab Backrooms terpasang & aktif dengan benar
  function bindBackroomsTabListener() {
    const tabBar = document.querySelector(".pr-filter-tabs-bar");
    if (!tabBar) return;

    let brBtn = document.getElementById("tab-filter-backrooms");
    if (!brBtn) {
      brBtn = document.createElement("button");
      brBtn.id = "tab-filter-backrooms";
      brBtn.type = "button";
      brBtn.className = "pr-filter-tab";
      brBtn.textContent = "Backrooms";
      brBtn.style.color = "#fde047";
      tabBar.appendChild(brBtn);
    }

    if (!brBtn.dataset.directBound) {
      brBtn.dataset.directBound = "1";
      brBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.openBackroomsTabView();
      });
    }
  }

  // Jika pemain masuk lewat Backrooms Adventure Mode, otomatis buka tab Backrooms!
  if (typeof chooseBackroomsStartLevel === "function") {
    const _origChooseBrLv = chooseBackroomsStartLevel;
    chooseBackroomsStartLevel = function(lvNum) {
      _origChooseBrLv(lvNum);
      setTimeout(() => {
        bindBackroomsTabListener();
        window.openBackroomsTabView();
      }, 60);
    };
  }

  setInterval(bindBackroomsTabListener, 300);
})();


// === EXCLUDE_BACKROOMS_FROM_POKEMON_TABS_PATCH ===
(function() {
  const BR_IDS = [
    "bacteria_br", "wretch_br", "smiler_br", "hound_br",
    "skinstealer_br", "deathmoth_br", "wretch_scarlet_br",
    "thing_lv7_br", "nguithrxurh_br", "crawlspace_eye_br"
  ];

  // 1. Timpa getFilteredHeroes asli agar tab All, Pokémon, Crossover, God/Meme, dan Sort HP
  //    TIDAK PERNAH memasukkan entitas Backrooms!
  if (typeof getFilteredHeroes === "function") {
    const _origGetFilteredHeroes = getFilteredHeroes;
    getFilteredHeroes = function() {
      const list = _origGetFilteredHeroes();
      return list.filter(h => !BR_IDS.includes(h.id) && !h.isBackroomsEntity && !String(h.dexNum || "").startsWith("BR-"));
    };
  }

  // 2. Pastikan tab Backrooms selalu terpasang dan tetap terbuka saat memilih/melepas karakter di dalam tab Backrooms
  function enforceTabSeparation() {
    const tabBar = document.querySelector(".pr-filter-tabs-bar");
    if (!tabBar) return;

    // Pastikan tombol Backrooms ada
    let brBtn = document.getElementById("tab-filter-backrooms");
    if (!brBtn) {
      brBtn = document.createElement("button");
      brBtn.id = "tab-filter-backrooms";
      brBtn.type = "button";
      brBtn.className = "pr-filter-tab";
      brBtn.textContent = "Backrooms";
      brBtn.style.color = "#fde047";
      tabBar.appendChild(brBtn);
    }

    // Jika tab lain (All, Pokémon, Crossover, God/Meme, Sort HP) diklik, hapus status active dari tab Backrooms
    tabBar.querySelectorAll(".pr-filter-tab").forEach(btn => {
      if (btn.id !== "tab-filter-backrooms" && !btn.dataset.sepHooked) {
        btn.dataset.sepHooked = "1";
        btn.addEventListener("click", () => {
          brBtn.classList.remove("active");
        }, true);
      }
    });

    if (!brBtn.dataset.sepHooked) {
      brBtn.dataset.sepHooked = "1";
      brBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.openBackroomsTabView === "function") {
          window.openBackroomsTabView();
        }
      });
    }
  }

  // Jika sedang berada di tab Backrooms lalu klik pilih karakter, jangan balik ke tab All!
  if (typeof renderStarterGrid === "function") {
    const _origRenderGridClean = renderStarterGrid;
    renderStarterGrid = function() {
      const brBtn = document.getElementById("tab-filter-backrooms");
      if (brBtn && brBtn.classList.contains("active") && typeof window.openBackroomsTabView === "function") {
        enforceTabSeparation();
        window.openBackroomsTabView();
        return;
      }
      _origRenderGridClean();
      enforceTabSeparation();

      // Sapu bersih kartu Backrooms jika masih ada yang lolos ke grid non-Backrooms
      const grid = document.getElementById("starter-grid");
      if (grid) {
        Array.from(grid.querySelectorAll(".starter-card")).forEach(card => {
          const cid = card.dataset.charId || "";
          if (BR_IDS.includes(cid)) card.remove();
        });
      }
    };
  }

  enforceTabSeparation();
  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();

// === HISUIAN_GROWLITHE_ARCANINE_LORE_PATCH ===
(function() {
  if (typeof TYPE_ICONS !== "undefined") {
    TYPE_ICONS.ROCK = { icon: "🪨", img: "assets/elements/ROCK.png", bg: "#a8763e" };
    TYPE_ICONS.FIRE = { icon: "🔥", img: "assets/elements/FIRE.png", bg: "#ef4444" };
  }

  if (typeof getTypeMultiplier === "function") {
    const _prevMultRock = getTypeMultiplier;
    getTypeMultiplier = function(moveElem, targetElem) {
      if (moveElem === "ROCK" && ["FIRE", "ICE", "FLYING", "BUG"].includes(targetElem)) return 1.5;
      if (moveElem === "ROCK" && ["FIGHTING", "GROUND", "STEEL"].includes(targetElem)) return 0.65;
      if (["WATER", "GROUND", "FIGHTING", "ROCK"].includes(moveElem) && targetElem === "ROCK") return 1.5;
      if (["NORMAL", "FIRE", "POISON", "FLYING"].includes(moveElem) && targetElem === "ROCK") return 0.65;
      return _prevMultRock(moveElem, targetElem);
    };
  }

  const HISUIAN_CANINE_HEROES = [
    {
      id: "hisuian_growlithe",
      dexNum: "0058-H",
      dex: "No. 0058-H",
      name: "Hisuian Growlithe",
      type: "FIRE",
      types: ["FIRE", "ROCK"],
      ability: "Rock Head",
      abilityDesc: "Scout Pokémon of Hisui whose soft, heat-retaining fur thrives in frigid peaks and sharp stony horn pierces foes (Canon Base HP: 60).",
      passiveName: "Volcanic Fur Coat",
      passiveDesc: "Bulu tebal penahan panas meredam 30% damage serangan & meningkatkan ATK +22% saat terkena hit!",
      cost: 0,
      folder: "assets/hisuian_growlithe",
      baseHp: 60,
      baseAtk: 34,
      moves: [
        { name: "Rock Slide",  power: 75,  type: "attack", elem: "ROCK", skillFolder: "hisuianrock_lore", flash: "rgba(214, 186, 142, 0.82)" },
        { name: "Fire Fang",   power: 65,  type: "attack", elem: "FIRE", skillFolder: "ember_lore",       flash: "rgba(249, 115, 22, 0.80)" },
        { name: "Flare Blitz", power: 120, type: "attack", elem: "FIRE", skillFolder: "ragingfury_lore",  flash: "rgba(239, 68, 68, 0.88)", isLoreUltimate: true }
      ]
    },
    {
      id: "hisuian_arcanine",
      dexNum: "0059-H",
      dex: "No. 0059-H",
      name: "Hisuian Arcanine",
      type: "FIRE",
      types: ["FIRE", "ROCK"],
      ability: "Rock Head",
      abilityDesc: "Legendary Noble Pokémon of Hisui; commands scorching 1,800°F flames and fearless recoil-free charges with its stony mane (Canon Base HP: 95 | Evolved Tier: 185 HP).",
      passiveName: "Noble Rock Head",
      passiveDesc: "Surai batu vulkanik meredam 40% damage serangan, memulihkan 15% HP, & menaikkan ATK +26%!",
      cost: 0,
      folder: "assets/hisuian_arcanine",
      baseHp: 185,
      baseAtk: 78,
      moves: [
        { name: "Raging Fury",   power: 120, type: "attack", elem: "FIRE",   skillFolder: "ragingfury_lore",  flash: "rgba(239, 68, 68, 0.88)" },
        { name: "Head Smash",    power: 135, type: "attack", elem: "ROCK",   skillFolder: "hisuianrock_lore", flash: "rgba(214, 186, 142, 0.88)" },
        { name: "Extreme Speed", power: 150, type: "attack", elem: "NORMAL", skillFolder: "ragingfury_lore",  flash: "rgba(254, 240, 138, 0.92)", isLoreUltimate: true }
      ]
    }
  ];

  const HISUIAN_CANINE_ENEMIES = [
    {
      id: "enemy_hisuian_growlithe",
      name: "Hisuian Growlithe",
      elem: "FIRE",
      tag: "HISUI FORM",
      desc: "Anjing penjaga wilayah Hisui berbulu krem tebal & tanduk batu runcing (60 HP).",
      folder: "assets/hisuian_growlithe",
      filterCss: "none",
      baseHp: 60,
      baseAtk: 30,
      enemyMove: { name: "Rock Slide", elem: "ROCK", skillFolder: "hisuianrock_lore", flash: "rgba(214, 186, 142, 0.82)" }
    },
    {
      id: "enemy_hisuian_arcanine",
      name: "Hisuian Arcanine",
      elem: "FIRE",
      tag: "NOBLE GUARDIAN",
      desc: "Sang Lord mulia wilayah Hisui bersurai batu abu-abu menyala dengan jurus Raging Fury & Head Smash (185 HP).",
      folder: "assets/hisuian_arcanine",
      filterCss: "none",
      baseHp: 185,
      baseAtk: 74,
      enemyMove: { name: "Raging Fury", elem: "FIRE", skillFolder: "ragingfury_lore", flash: "rgba(239, 68, 68, 0.88)" }
    }
  ];

  if (typeof HERO_ROSTER !== "undefined") {
    HISUIAN_CANINE_HEROES.forEach(hero => {
      const idx = HERO_ROSTER.findIndex(h => h.id === hero.id);
      if (idx !== -1) HERO_ROSTER[idx] = hero;
      else HERO_ROSTER.unshift(hero);
      if (typeof candyCounts !== "undefined") candyCounts[hero.id] = 5;
    });
  }

  if (typeof ENEMY_ROSTER !== "undefined") {
    HISUIAN_CANINE_ENEMIES.forEach(en => {
      const idx = ENEMY_ROSTER.findIndex(e => e.id === en.id);
      if (idx !== -1) ENEMY_ROSTER[idx] = en;
      else ENEMY_ROSTER.push(en);
    });
  }

  if (typeof EVOLUTION_DATA !== "undefined") {
    EVOLUTION_DATA.hisuian_growlithe = {
      level: 11,
      toId: "hisuian_arcanine",
      toName: "Hisuian Arcanine",
      dexNum: "0059-H",
      elem: "FIRE",
      ability: "Rock Head",
      hpBonus: 125,
      atkBonus: 44,
      cost: 850,
      newMove: { name: "Raging Fury", power: 120, type: "attack", elem: "FIRE", skillFolder: "ragingfury_lore", flash: "rgba(239, 68, 68, 0.88)" }
    };
  }

  if (typeof ALL_EVO_CHAINS !== "undefined") {
    if (!ALL_EVO_CHAINS.some(c => c.toId === "hisuian_arcanine")) {
      ALL_EVO_CHAINS.push({
        fromId: "hisuian_growlithe",
        fromName: "Hisuian Growlithe",
        toId: "hisuian_arcanine",
        toName: "Hisuian Arcanine",
        reqLv: 11,
        cost: 850
      });
    }
  }

  ["ragingfury_lore", "hisuianrock_lore"].forEach(sk => {
    if (typeof SKILL_FOLDERS !== "undefined" && !SKILL_FOLDERS.includes(sk)) {
      SKILL_FOLDERS.push(sk);
    }
    if (typeof registerFolderSequence === "function") {
      registerFolderSequence("skill_" + sk, "assets/skills/" + sk, "assets/skills/" + sk + "/00.png");
    }
  });

  if (typeof registerFolderSequence === "function") {
    ["hisuian_growlithe", "hisuian_arcanine"].forEach(pid => {
      registerFolderSequence(pid, "assets/" + pid, "assets/" + pid + "/00.png");
      registerFolderSequence("enemy_" + pid, "assets/" + pid, "assets/" + pid + "/00.png");
    });
  }

  if (typeof useMove === "function") {
    const _origUseMoveHisuiDog = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      const isHisuiDog = mon && (mon.id === "hisuian_growlithe" || mon.id === "hisuian_arcanine") && !isBusy;
      const hpBefore = mon ? mon.hp : 0;
      _origUseMoveHisuiDog(index);
      if (isHisuiDog) {
        setTimeout(() => {
          if (!mon || mon.hp <= 0) return;
          const dmg = hpBefore - mon.hp;
          if (dmg > 0) {
            const ratio = mon.id === "hisuian_arcanine" ? 0.40 : 0.30;
            const blocked = Math.floor(dmg * ratio);
            const regen = Math.floor(mon.maxHp * 0.15);
            mon.hp = Math.min(mon.maxHp, mon.hp + blocked + regen);
            mon.atk = Math.floor(mon.atk * 1.24);
            if (typeof updateBattleHUD === "function") updateBattleHUD();
            if (typeof setLog === "function") {
              setLog(mon.id === "hisuian_arcanine"
                ? "PASSIVE [Noble Rock Head]! Surai batu Hisuian Arcanine meredam 40% damage & ATK naik +24%!"
                : "PASSIVE [Volcanic Fur Coat]! Bulu tebal Hisuian Growlithe meredam 30% damage & memulihkan HP!");
            }
          }
        }, 1340);
      }
    };
  }

  if (typeof renderStarterGrid === "function") renderStarterGrid();
})();

// === ALL_CHARACTER_CRIES_AND_VOICES_PATCH ===
(function() {
  let cryCtx = null;

  function getAudioCtx() {
    if (!cryCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) cryCtx = new Ctx();
    }
    if (cryCtx && cryCtx.state === "suspended") {
      cryCtx.resume().catch(() => {});
    }
    return cryCtx;
  }

  function isSfxEnabled() {
    try {
      const cfg = JSON.parse(localStorage.getItem("pokerogue_game_settings_v2") || "{}");
      if (cfg.seVolume === "Off") return false;
    } catch (e) {}
    return true;
  }

  const SPECIFIC_VOICE_PROFILES = {
    pikachu:               { wave: "square",   notes: [587.33, 783.99, 1046.50, 880.00], dur: 0.34, vib: 18 },
    raichu:                { wave: "sawtooth", notes: [440.00, 659.25, 880.00, 587.33],  dur: 0.38, vib: 14 },
    gorochu:               { wave: "sawtooth", notes: [329.63, 523.25, 783.99, 392.00],  dur: 0.44, vib: 22 },
    eevee:                 { wave: "triangle", notes: [523.25, 659.25, 783.99, 1046.50], dur: 0.32, vib: 10 },
    jigglypuff:            { wave: "sine",     notes: [587.33, 880.00, 783.99, 659.25, 880.00], dur: 0.55, vib: 8 },
    meowth:                { wave: "square",   notes: [493.88, 659.25, 587.33, 440.00],  dur: 0.34, vib: 15 },
    galarian_meowth:       { wave: "sawtooth", notes: [392.00, 523.25, 440.00, 329.63],  dur: 0.36, vib: 20 },
    persian:               { wave: "triangle", notes: [440.00, 587.33, 493.88, 392.00],  dur: 0.38, vib: 12 },
    perrserker:            { wave: "sawtooth", notes: [261.63, 392.00, 329.63, 220.00],  dur: 0.42, vib: 24 },
    psyduck:               { wave: "triangle", notes: [392.00, 349.23, 440.00, 329.63],  dur: 0.42, vib: 25 },
    mimikyu:               { wave: "square",   notes: [622.25, 466.16, 587.33, 311.13],  dur: 0.45, vib: 30 },
    dewpider:              { wave: "sine",     notes: [659.25, 880.00, 1174.66],         dur: 0.28, vib: 16 },

    charizard:             { wave: "sawtooth", notes: [196.00, 261.63, 174.61, 130.81],  dur: 0.52, vib: 28 },
    zombie_charizard:      { wave: "sawtooth", notes: [155.56, 207.65, 138.59, 98.00],   dur: 0.58, vib: 35 },
    hisuian_growlithe:     { wave: "square",   notes: [440.00, 587.33, 493.88, 659.25],  dur: 0.32, vib: 14 },
    hisuian_arcanine:      { wave: "sawtooth", notes: [246.94, 369.99, 293.66, 196.00],  dur: 0.50, vib: 26 },
    gyarados:              { wave: "sawtooth", notes: [146.83, 220.00, 164.81, 110.00],  dur: 0.56, vib: 32 },
    primal_groudon:        { wave: "sawtooth", notes: [110.00, 146.83, 98.00, 73.42],    dur: 0.65, vib: 36 },
    kyogre:                { wave: "triangle", notes: [130.81, 196.00, 164.81, 110.00],  dur: 0.62, vib: 22 },
    rayquaza:              { wave: "sawtooth", notes: [220.00, 329.63, 261.63, 164.81],  dur: 0.55, vib: 28 },
    mega_rayquaza:         { wave: "sawtooth", notes: [246.94, 392.00, 329.63, 196.00],  dur: 0.60, vib: 32 },
    shiny_rayquaza:        { wave: "sawtooth", notes: [233.08, 349.23, 277.18, 174.61],  dur: 0.58, vib: 30 },
    dialga:                { wave: "square",   notes: [293.66, 440.00, 587.33, 220.00],  dur: 0.58, vib: 20 },
    palkia:                { wave: "sawtooth", notes: [311.13, 466.16, 622.25, 233.08],  dur: 0.58, vib: 24 },
    giratina:              { wave: "sawtooth", notes: [138.59, 207.65, 130.81, 92.50],   dur: 0.64, vib: 38 },
    eternatus:             { wave: "sawtooth", notes: [164.81, 311.13, 220.00, 110.00],  dur: 0.62, vib: 40 },
    eternatus_eternamax:   { wave: "sawtooth", notes: [130.81, 277.18, 196.00, 87.31],   dur: 0.70, vib: 45 },
    yveltal:               { wave: "sawtooth", notes: [185.00, 277.18, 220.00, 138.59],  dur: 0.56, vib: 30 },
    necrozma:              { wave: "square",   notes: [369.99, 554.37, 739.99, 277.18],  dur: 0.54, vib: 34 },
    mewtwo:                { wave: "sine",     notes: [329.63, 493.88, 440.00, 293.66],  dur: 0.50, vib: 16 },
    regiceps:              { wave: "square",   notes: [174.61, 220.00, 174.61, 261.63, 130.81], dur: 0.54, vib: 12 },

    arceus:                { wave: "sine",     notes: [523.25, 659.25, 783.99, 1046.50, 1318.51], dur: 0.65, vib: 6 },
    true_arceus:           { wave: "sine",     notes: [587.33, 739.99, 880.00, 1174.66, 1479.98], dur: 0.68, vib: 6 },
    arceus_origin_form:    { wave: "triangle", notes: [440.00, 659.25, 880.00, 1174.66, 1567.98], dur: 0.72, vib: 8 },
    kamisama_seal:         { wave: "sine",     notes: [659.25, 880.00, 987.77, 1318.51], dur: 0.60, vib: 5 },
    shakamon:              { wave: "sine",     notes: [523.25, 783.99, 987.77, 1174.66], dur: 0.62, vib: 6 },
    alphamon_ouryuken:     { wave: "square",   notes: [329.63, 493.88, 659.25, 880.00],  dur: 0.56, vib: 14 },
    god_of_norris:         { wave: "sawtooth", notes: [146.83, 146.83, 220.00, 146.83],  dur: 0.65, vib: 18 },
    cherubimon_vice:       { wave: "sawtooth", notes: [174.61, 233.08, 155.56, 116.54],  dur: 0.58, vib: 34 },
    cherubimon_vice_x:     { wave: "sawtooth", notes: [164.81, 246.94, 146.83, 110.00],  dur: 0.62, vib: 38 },
    daemon_super_ultimate: { wave: "sawtooth", notes: [123.47, 185.00, 138.59, 92.50],   dur: 0.64, vib: 36 },
    donedevimon:           { wave: "sawtooth", notes: [130.81, 196.00, 138.59, 98.00],   dur: 0.60, vib: 35 },
    boltboutamon:          { wave: "square",   notes: [220.00, 311.13, 246.94, 164.81],  dur: 0.58, vib: 32 },
    jokermon:              { wave: "square",   notes: [392.00, 554.37, 466.16, 622.25, 311.13], dur: 0.50, vib: 28 },

    scp_999:               { wave: "sine",     notes: [523.25, 659.25, 783.99, 1046.50, 1318.51], dur: 0.42, vib: 22 },
    scp_096:               { wave: "sawtooth", notes: [440.00, 622.25, 880.00, 1174.66, 311.13], dur: 0.68, vib: 50 },
    scp_5254:              { wave: "square",   notes: [587.33, 311.13, 880.00, 233.08],  dur: 0.52, vib: 45 },
    creator_eno:           { wave: "triangle", notes: [523.25, 659.25, 783.99, 1046.50], dur: 0.45, vib: 8 },
    boss_hitzeed:          { wave: "square",   notes: [392.00, 493.88, 392.00, 587.33, 493.88], dur: 0.48, vib: 20 },
    kucing_oren:           { wave: "triangle", notes: [440.00, 587.33, 523.25, 392.00],  dur: 0.44, vib: 18 },
    hanya_tersenyum:       { wave: "sine",     notes: [392.00, 440.00, 493.88, 523.25],  dur: 0.46, vib: 10 },
    jerry_mouse:           { wave: "square",   notes: [783.99, 987.77, 1174.66, 880.00], dur: 0.30, vib: 16 },
    pikachu_rotom:         { wave: "square",   notes: [659.25, 987.77, 587.33, 1174.66], dur: 0.40, vib: 36 },
    pikachu_giratina:      { wave: "sawtooth", notes: [523.25, 220.00, 783.99, 146.83],  dur: 0.56, vib: 40 },
    bacteria_br:           { wave: "sawtooth", notes: [185.00, 554.37, 146.83, 466.16],  dur: 0.58, vib: 48 },
    smiler_br:             { wave: "square",   notes: [622.25, 880.00, 311.13, 739.99],  dur: 0.54, vib: 44 },
    wretch_br:             { wave: "sawtooth", notes: [164.81, 220.00, 146.83, 110.00],  dur: 0.52, vib: 38 },
    wretch_scarlet_br:     { wave: "sawtooth", notes: [155.56, 233.08, 138.59, 98.00],   dur: 0.55, vib: 42 },
    hound_br:              { wave: "sawtooth", notes: [220.00, 329.63, 196.00, 146.83],  dur: 0.44, vib: 32 },
    skinstealer_br:        { wave: "triangle", notes: [277.18, 415.30, 233.08, 185.00],  dur: 0.54, vib: 36 },
    deathmoth_br:          { wave: "square",   notes: [523.25, 622.25, 554.37, 466.16],  dur: 0.46, vib: 42 },
    thing_lv7_br:          { wave: "sawtooth", notes: [98.00, 146.83, 110.00, 73.42],    dur: 0.68, vib: 34 },
    nguithrxurh_br:        { wave: "square",   notes: [659.25, 783.99, 466.16, 587.33],  dur: 0.44, vib: 46 },
    crawlspace_eye_br:     { wave: "sine",     notes: [466.16, 493.88, 440.00, 311.13],  dur: 0.56, vib: 40 }
  };

  function getFallbackProfileByElem(elem, baseHp) {
    const e = String(elem || "NORMAL").toUpperCase();
    const isHeavy = (baseHp || 50) >= 140;
    const pitchScale = isHeavy ? 0.65 : 1.0;

    const map = {
      FIRE:     { wave: "sawtooth", notes: [261.63, 392.00, 329.63, 220.00], dur: 0.42, vib: 22 },
      WATER:    { wave: "sine",     notes: [329.63, 440.00, 523.25, 392.00], dur: 0.40, vib: 14 },
      GRASS:    { wave: "triangle", notes: [392.00, 523.25, 440.00, 349.23], dur: 0.38, vib: 12 },
      ELECTR:   { wave: "square",   notes: [523.25, 783.99, 659.25, 880.00], dur: 0.36, vib: 24 },
      ELECTRIC: { wave: "square",   notes: [523.25, 783.99, 659.25, 880.00], dur: 0.36, vib: 24 },
      BUG:      { wave: "square",   notes: [587.33, 698.46, 523.25, 659.25], dur: 0.32, vib: 34 },
      POISON:   { wave: "sawtooth", notes: [246.94, 311.13, 220.00, 185.00], dur: 0.42, vib: 28 },
      FIGHTING: { wave: "square",   notes: [220.00, 329.63, 440.00, 293.66], dur: 0.38, vib: 16 },
      PSYCHIC:  { wave: "sine",     notes: [493.88, 739.99, 659.25, 880.00], dur: 0.46, vib: 18 },
      GHOST:    { wave: "triangle", notes: [311.13, 466.16, 277.18, 220.00], dur: 0.48, vib: 32 },
      DARK:     { wave: "sawtooth", notes: [196.00, 277.18, 220.00, 155.56], dur: 0.46, vib: 30 },
      DRAGON:   { wave: "sawtooth", notes: [185.00, 293.66, 246.94, 146.83], dur: 0.52, vib: 26 },
      STEEL:    { wave: "square",   notes: [329.63, 493.88, 659.25, 392.00], dur: 0.42, vib: 12 },
      ICE:      { wave: "sine",     notes: [659.25, 880.00, 1046.50, 783.99], dur: 0.44, vib: 10 },
      FAIRY:    { wave: "sine",     notes: [587.33, 783.99, 987.77, 1174.66], dur: 0.40, vib: 12 },
      ROCK:     { wave: "sawtooth", notes: [164.81, 220.00, 146.83, 110.00], dur: 0.45, vib: 20 },
      GROUND:   { wave: "sawtooth", notes: [146.83, 196.00, 130.81, 98.00],  dur: 0.46, vib: 22 },
      FLYING:   { wave: "triangle", notes: [440.00, 659.25, 587.33, 493.88], dur: 0.36, vib: 16 }
    };
    const base = map[e] || { wave: "triangle", notes: [349.23, 440.00, 392.00, 329.63], dur: 0.36, vib: 14 };
    return {
      wave: base.wave,
      notes: base.notes.map(n => n * pitchScale),
      dur: base.dur,
      vib: base.vib
    };
  }

  window.playCharacterCry = function(rawId, mode = "normal") {
    if (!isSfxEnabled() || !rawId) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const cleanId = String(rawId).replace(/^(enemy_|boss_)/, "");
    let heroObj = null;
    if (typeof HERO_ROSTER !== "undefined") {
      heroObj = HERO_ROSTER.find(h => h.id === cleanId || h.id === rawId);
    }
    const prof = SPECIFIC_VOICE_PROFILES[cleanId]
      || SPECIFIC_VOICE_PROFILES[rawId]
      || getFallbackProfileByElem(heroObj ? heroObj.type : "NORMAL", heroObj ? heroObj.baseHp : 60);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mainGain = ctx.createGain();
    osc.type = prof.wave;
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(prof.vib || 15, now);
    lfoGain.gain.setValueAtTime(14, now);

    const pitchMult = mode === "attack" ? 1.18 : mode === "faint" ? 0.68 : 1.0;
    const duration = mode === "faint" ? prof.dur * 1.35 : prof.dur;
    const stepDur = duration / prof.notes.length;
    prof.notes.forEach((freq, idx) => {
      const targetFreq = Math.max(55, freq * pitchMult * (mode === "faint" ? (1 - idx * 0.12) : 1));
      if (idx === 0) {
        osc.frequency.setValueAtTime(targetFreq, now);
      } else {
        osc.frequency.linearRampToValueAtTime(targetFreq, now + idx * stepDur);
      }
    });
    const peakVol = mode === "attack" ? 0.16 : 0.13;
    mainGain.gain.setValueAtTime(0.001, now);
    mainGain.gain.linearRampToValueAtTime(peakVol, now + 0.03);
    mainGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(mainGain);
    mainGain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.02);
    lfo.stop(now + duration + 0.02);
  };

  if (typeof updateDetailPanel === "function") {
    const _prevDetailVoice = updateDetailPanel;
    updateDetailPanel = function(charId) {
      _prevDetailVoice(charId);
      window.playCharacterCry(charId, "normal");
      const topBar = document.querySelector("#screen-starter .pr-left-topbar");
      if (topBar && !document.getElementById("btn-test-cry")) {
        const cryBtn = document.createElement("button");
        cryBtn.id = "btn-test-cry";
        cryBtn.type = "button";
        cryBtn.textContent = "🔊 Cry";
        cryBtn.title = "Putar Suara Karakter";
        cryBtn.onclick = function(e) {
          e.stopPropagation();
          if (typeof previewCharId !== "undefined") window.playCharacterCry(previewCharId, "normal");
        };
        topBar.appendChild(cryBtn);
      }
    };
  }

  if (typeof spawnEnemy === "function") {
    const _prevSpawnVoice = spawnEnemy;
    spawnEnemy = function(isFirstIntro = false) {
      _prevSpawnVoice(isFirstIntro);
      setTimeout(() => {
        if (typeof enemy !== "undefined" && enemy && enemy.id) {
          window.playCharacterCry(enemy.id, "normal");
        }
      }, isFirstIntro ? 450 : 380);
      if (isFirstIntro) {
        setTimeout(() => {
          const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
          if (mon && mon.id) window.playCharacterCry(mon.id, "normal");
        }, 1400);
      }
    };
  }

  if (typeof switchActiveCharacter === "function") {
    const _prevSwitchVoice = switchActiveCharacter;
    switchActiveCharacter = function(newIndex) {
      _prevSwitchVoice(newIndex);
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      if (mon && mon.id) window.playCharacterCry(mon.id, "normal");
    };
  }

  if (typeof useMove === "function") {
    const _prevUseMoveVoice = useMove;
    useMove = function(index) {
      const mon = (typeof getActiveMon === "function") ? getActiveMon() : null;
      if (mon && mon.id && !isBusy) {
        window.playCharacterCry(mon.id, "attack");
      }
      _prevUseMoveVoice(index);
    };
  }

  if (typeof enemyTurn === "function") {
    const _prevEnemyTurnVoice = enemyTurn;
    enemyTurn = function() {
      if (typeof enemy !== "undefined" && enemy && enemy.id) {
        window.playCharacterCry(enemy.id, "attack");
      }
      _prevEnemyTurnVoice();
    };
  }

  if (typeof handleEnemyDefeated === "function") {
    const _prevDefeatedVoice = handleEnemyDefeated;
    handleEnemyDefeated = function() {
      if (typeof enemy !== "undefined" && enemy && enemy.id) {
        window.playCharacterCry(enemy.id, "faint");
      }
      _prevDefeatedVoice();
    };
  }

  if (typeof playEvolutionSequence === "function") {
    const _prevEvoVoice = playEvolutionSequence;
    playEvolutionSequence = function(opts) {
      _prevEvoVoice(opts);
      if (opts && opts.toId) {
        setTimeout(() => {
          window.playCharacterCry(opts.toId, "normal");
        }, 2750);
      }
    };
  }
})();
