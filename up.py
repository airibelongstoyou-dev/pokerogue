import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

CSS_PATCH = """
/* === CHARACTER_VOICE_CRY_UI_CSS === */
#btn-test-cry {
  background: linear-gradient(180deg, #0ea5e9, #0284c7);
  color: #fff;
  border: 1.5px solid #bae6fd;
  border-radius: 4px;
  padding: 2px 7px;
  font-family: inherit;
  font-size: 0.7rem;
  font-weight: bold;
  cursor: pointer;
  margin-left: 4px;
}
#btn-test-cry:hover {
  background: #38bdf8;
  color: #0f172a;
}
"""

JS_PATCH = """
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
"""

def main():
    css_path = os.path.join(BASE_DIR, "style.css")
    if os.path.exists(css_path):
        with open(css_path, "r", encoding="utf-8") as f:
            css_content = f.read()
        if "CHARACTER_VOICE_CRY_UI_CSS" not in css_content:
            with open(css_path, "a", encoding="utf-8") as f:
                f.write("\n" + CSS_PATCH.strip() + "\n")

    js_path = os.path.join(BASE_DIR, "game.js")
    if os.path.exists(js_path):
        with open(js_path, "r", encoding="utf-8") as f:
            js_content = f.read()
        if "ALL_CHARACTER_CRIES_AND_VOICES_PATCH" not in js_content:
            with open(js_path, "a", encoding="utf-8") as f:
                f.write("\n" + JS_PATCH.strip() + "\n")

    print("Selesai! Sistem suara (Cry/Voice) untuk semua karakter berhasil ditambahkan ke game.js & style.css.")

if __name__ == "__main__":
    main()