const statsList = ["Order", "Sense", "Experiment", "Thinking", "Void"];
const DIFFICULTY_OFFSET = 6;
const RUN_LENGTH = 20;
const statLabels = {
  Order: "질서",
  Sense: "감각",
  Experiment: "실험",
  Thinking: "사유",
  Void: "공백"
};

const scenarioLibrary = window.SCENARIOS || [];
let encounters = [];

const appState = {
  phase: "creation",
  stats: null,
  persona: "",
  dicePool: [],
  diceRolling: false,
  diceResolved: false,
  creationReady: false,
  encounterIndex: -1,
  selectedChoiceIndex: null,
  currentEncounterResolved: false,
  lastCheck: null,
  finalGraphicReady: false,
  posterGenerating: false,
  posterGenerated: false,
  parameters: null,
  history: []
};

const defaultParameters = () => ({
  gridStrength: 50,
  distortion: 12,
  colorVariance: 50,
  density: 48,
  spacing: 54,
  harmony: 50,
  novelty: 50,
  objectScale: 48,
  blendIntensity: 44,
  gridBreak: 18,
  noiseLevel: 30,
  clutter: 36,
  fragmentLevel: 28,
  paperShift: 18,
  layerEcho: 14,
  blurAmount: 0,
  motionBlur: 0,
  fluidWarp: 0,
  invertLevel: 0,
  grayscaleLevel: 0,
  saturationLevel: 100,
  vectorCount: 0,
  vectorScale: 24,
  vectorEnergy: 18,
  vectorOpacity: 18,
  fragmentRemix: 0
});

const parameterLimits = {
  saturationLevel: { min: 0, max: 220 }
};

const assetsState = {
  manifest: window.ASSET_MANIFEST || {
    images: [],
    textures: [],
    patterns: [],
    noise: [],
    type: []
  },
  loaded: {
    images: [],
    textures: [],
    patterns: [],
    noise: [],
    type: []
  },
  ready: false,
  loadingPromise: null
};

const elements = {
  startBtn: document.getElementById("start-btn"),
  adminBtn: document.getElementById("admin-btn"),
  autoAssignBtn: document.getElementById("auto-assign-btn"),
  rollBtn: document.getElementById("roll-btn"),
  nextBtn: document.getElementById("next-btn"),
  restartBtn: document.getElementById("restart-btn"),
  exportBtn: document.getElementById("export-btn"),
  canvasPanel: document.getElementById("canvas-panel"),
  mainLayout: document.getElementById("main-layout"),
  characterPanel: document.querySelector(".character-panel"),
  characterSheet: document.getElementById("character-sheet"),
  personaTag: document.getElementById("persona-tag"),
  encounterCard: document.getElementById("encounter-card"),
  encounterCount: document.getElementById("encounter-count"),
  stageTitle: document.getElementById("stage-title"),
  phasePill: document.getElementById("phase-pill"),
  logList: document.getElementById("log-list"),
  canvas: document.getElementById("poster-canvas"),
  d20Modal: document.getElementById("d20-modal"),
  d20ModalDice: document.getElementById("d20-modal-dice"),
  d20ModalResult: document.getElementById("d20-modal-result")
};

const ctx = elements.canvas.getContext("2d");
let glitchLoopId = null;
let burstLoopId = null;
let diceAnimationInterval = null;
let diceFinalizeTimeouts = [];
let idleDiceInterval = null;
let audioContext = null;

function rollDice(sides) {
  return Math.floor(Math.random() * sides) + 1;
}

function rollZeroFiveDie() {
  return Math.floor(Math.random() * 6);
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

function playUiBeep({
  frequency = 820,
  duration = 0.06,
  type = "square",
  volume = 0.028,
  decay = 0.018
} = {}) {
  const context = getAudioContext();
  if (!context) {
    return;
  }

  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, now);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(120, frequency * 0.96), now + duration);

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(volume, now + 0.008);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration + decay);

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + duration + decay + 0.01);
}

function playOutcomeMelody(resultKey) {
  const sequences = {
    criticalSuccess: [420, 520, 660, 840],
    greatSuccess: [400, 500, 620],
    success: [360, 460, 560],
    fail: [340, 280, 230],
    criticalFail: [320, 240, 180, 140]
  };

  const notes = sequences[resultKey];
  if (!notes?.length) {
    return;
  }

  notes.forEach((frequency, index) => {
    window.setTimeout(() => {
      playUiBeep({
        frequency,
        duration: resultKey.includes("Fail") ? 0.08 : 0.07,
        volume: resultKey.includes("Fail") ? 0.03 : 0.028,
        type: index % 2 === 0 ? "square" : "triangle"
      });
    }, index * 85);
  });
}

function setButtonVisible(button, visible) {
  button.classList.toggle("is-hidden-button", !visible);
}

function updateActionButtons() {
  const inCreation = appState.phase === "creation";
  const inEncounter = appState.phase === "encounter";
  const inAdmin = appState.phase === "admin";
  const creationResolved = appState.diceResolved;
  const creationReady = appState.creationReady;
  const rollingCreation = appState.diceRolling;
  const finalStage = inEncounter && appState.encounterIndex >= encounters.length;

  setButtonVisible(elements.startBtn, inCreation);
  setButtonVisible(elements.adminBtn, inCreation || inAdmin);
  setButtonVisible(elements.autoAssignBtn, inCreation && creationResolved);
  setButtonVisible(
    elements.rollBtn,
    (inCreation && creationReady) ||
      (inEncounter && !finalStage && !appState.currentEncounterResolved && appState.selectedChoiceIndex != null) ||
      inAdmin
  );
  setButtonVisible(elements.nextBtn, inEncounter && appState.currentEncounterResolved && !finalStage);
  setButtonVisible(elements.restartBtn, inAdmin || !inCreation || creationResolved || rollingCreation);

  if (inCreation) {
    elements.startBtn.textContent = creationResolved ? "15개 주사위 다시 굴리기" : "15개 주사위 굴리기";
    elements.rollBtn.textContent = "플레이 시작";
    elements.adminBtn.textContent = "관리자 모드";
    elements.restartBtn.textContent = "다시 시작";
  } else if (inEncounter) {
    elements.rollBtn.textContent = "d20 굴리기";
    elements.adminBtn.textContent = "관리자 모드";
    elements.restartBtn.textContent = "다시 시작";
  } else if (inAdmin) {
    elements.rollBtn.textContent = "랜덤 포스터 다시 생성";
    elements.adminBtn.textContent = "관리자 모드";
    elements.restartBtn.textContent = "게임으로 돌아가기";
  }
}

function resetCreationState() {
  encounters = buildEncounterRun();
  appState.phase = "creation";
  appState.stats = null;
  appState.persona = "";
  appState.dicePool = Array.from({ length: 15 }, (_, index) => ({
    id: `die-${index}`,
    value: rollDice(6),
    assignedTo: null,
    rolling: false,
    locked: false
  }));
  appState.diceRolling = false;
  appState.diceResolved = false;
  appState.creationReady = false;
  appState.encounterIndex = -1;
  appState.selectedChoiceIndex = null;
  appState.currentEncounterResolved = false;
  appState.lastCheck = null;
  appState.finalGraphicReady = false;
  appState.posterGenerating = false;
  appState.posterGenerated = false;
  appState.parameters = defaultParameters();
  appState.history = [];
  elements.autoAssignBtn.disabled = true;
  renderPosterVisibility();
  updateActionButtons();
}

function buildEncounterRun() {
  const baseScenarios = scenarioLibrary.filter((scenario) => !scenario.lateRare);
  const lateRareScenarios = scenarioLibrary.filter((scenario) => scenario.lateRare);
  if (!baseScenarios.length) {
    return [];
  }

  const run = [];
  for (let index = 0; index < RUN_LENGTH; index += 1) {
    const selected = sampleArray(baseScenarios, 1)[0];
    if (selected) {
      run.push(selected);
    }
  }

  if (lateRareScenarios.length && Math.random() < 0.18) {
    const rareScenario = sampleArray(lateRareScenarios, 1)[0];
    if (rareScenario) {
      const insertStart = Math.max(0, RUN_LENGTH - 5);
      const insertEnd = Math.max(insertStart, RUN_LENGTH - 2);
      const insertIndex = clamp(
        insertStart + Math.floor(Math.random() * Math.max(1, insertEnd - insertStart + 1)),
        insertStart,
        run.length
      );
      run.splice(insertIndex, 1, rareScenario);
    }
  }

  return run;
}

function rollStat3d6() {
  return rollDice(6) + rollDice(6) + rollDice(6);
}

function getRandomChoiceIndex(encounter) {
  if (!encounter.choices?.length) {
    return null;
  }
  const preferredIndex = Math.random() < 0.55 ? Math.floor(Math.random() * encounter.choices.length) : 0;
  return clamp(preferredIndex, 0, encounter.choices.length - 1);
}

function simulateAdminRun() {
  appState.phase = "admin";
  appState.diceRolling = false;
  appState.diceResolved = false;
  appState.creationReady = false;
  appState.encounterIndex = encounters.length;
  appState.selectedChoiceIndex = null;
  appState.currentEncounterResolved = true;
  appState.lastCheck = null;
  appState.finalGraphicReady = true;
  appState.posterGenerating = false;
  appState.posterGenerated = false;
  appState.parameters = defaultParameters();
  appState.history = [];
  appState.stats = Object.fromEntries(statsList.map((stat) => [stat, rollStat3d6()]));
  appState.persona = `${buildPersona(appState.stats)} / 관리자 샘플`;

  encounters.forEach((encounter) => {
    const choiceIndex = getRandomChoiceIndex(encounter);
    appState.selectedChoiceIndex = choiceIndex;
    const selectedChoice = getSelectedChoice(encounter);
    const choiceBias = selectedChoice ? applyChoiceGraphicBias(encounter, selectedChoice) : null;
    const outcome = checkRoll(encounter);
    updateGraphicParams(outcome.result, encounter);

    appState.history.push({
      encounter: encounter.title,
      stat: encounter.stat,
      choice: selectedChoice?.label ?? "",
      choiceBias,
      outcome:
        {
          criticalSuccess: "대성공",
          greatSuccess: "큰 성공",
          success: "성공",
          fail: "실패",
          criticalFail: "대실패"
        }[outcome.result],
      roll: outcome.roll,
      total: outcome.total
    });
  });

  appState.selectedChoiceIndex = null;
  appState.lastCheck = null;
  elements.phasePill.textContent = "관리자 모드";
  renderPosterVisibility();
  renderCharacterSheet();
  renderEncounter();
  updateActionButtons();
  generatePoster();
}

function getAssignedDice(stat) {
  return appState.dicePool.filter((die) => die.assignedTo === stat);
}

function startCreationRoll() {
  if (appState.diceRolling) {
    return;
  }

  stopIdleDicePreview();
  resetCreationState();
  appState.diceRolling = true;
  appState.dicePool.forEach((die) => {
    die.rolling = true;
  });

  if (elements.logList.children.length === 1 && elements.logList.children[0].textContent === "첫 번째 판정을 기다리는 중입니다.") {
    elements.logList.innerHTML = "";
  }
  addLog("15개 d6를 굴립니다. 신호가 안정되면 각 값을 능력치 칸으로 끌어다 놓으세요.");
  renderCharacterSheet();
  renderEncounter();
  renderPosterVisibility();

  elements.startBtn.disabled = true;
  elements.rollBtn.disabled = true;
  elements.nextBtn.disabled = true;
  elements.restartBtn.disabled = false;
  elements.exportBtn.disabled = true;
  elements.autoAssignBtn.disabled = true;
  elements.phasePill.textContent = "생성 단계";
  updateActionButtons();

  window.clearInterval(diceAnimationInterval);
  diceFinalizeTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
  diceFinalizeTimeouts = [];

  diceAnimationInterval = window.setInterval(() => {
    appState.dicePool.forEach((die) => {
      if (!die.locked) {
        die.value = rollDice(6);
      }
    });
    renderEncounter();
    renderCharacterSheet();
  }, 70);

  appState.dicePool.forEach((die, index) => {
    const timeoutId = window.setTimeout(() => {
      die.value = rollDice(6);
      die.rolling = false;
      die.locked = true;
      playUiBeep({
        frequency: die.value === 1 ? 240 : 320 + die.value * 18,
        duration: 0.065,
        volume: die.value === 1 ? 0.034 : 0.026
      });
      renderEncounter();
      renderCharacterSheet();
      triggerCrtGlitch(index > 11);

      if (index === appState.dicePool.length - 1) {
        window.clearInterval(diceAnimationInterval);
        appState.diceRolling = false;
        appState.diceResolved = true;
        elements.startBtn.disabled = false;
        elements.autoAssignBtn.disabled = false;
        addLog("주사위 확정 완료. 각 능력치에 3개씩 배치해 캐릭터를 완성하세요.");
        renderEncounter();
        renderCharacterSheet();
        updateActionButtons();
      }
    }, 320 + index * 150);
    diceFinalizeTimeouts.push(timeoutId);
  });

  triggerCrtGlitch(true);
}

function startIdleDicePreview() {
  stopIdleDicePreview();
  idleDiceInterval = window.setInterval(() => {
    if (appState.phase !== "creation" || appState.diceRolling || appState.diceResolved) {
      return;
    }

    appState.dicePool.forEach((die, index) => {
      if ((index + Math.floor(Math.random() * 3)) % 2 === 0) {
        die.value = rollDice(6);
      }
    });
    renderEncounter();
  }, 420);
}

function stopIdleDicePreview() {
  window.clearInterval(idleDiceInterval);
  idleDiceInterval = null;
}

function buildPersona(stats) {
  const sorted = Object.entries(stats).sort((a, b) => b[1] - a[1]);
  const highest = sorted[0][0];
  const lowest = sorted[sorted.length - 1][0];
  const titles = {
    Order: "그리드 감시자",
    Sense: "색채 영매",
    Experiment: "노이즈 이단자",
    Thinking: "시스템 지도제작자",
    Void: "여백의 수호자"
  };
  return `${titles[highest]} / 취약 성향 ${statLabels[lowest]}`;
}

function getEncounterDifficulty(encounter) {
  const selectedChoice = getSelectedChoice(encounter);
  return encounter.difficulty + DIFFICULTY_OFFSET + (selectedChoice?.difficultyMod ?? 0);
}

function getSelectedChoice(encounter) {
  if (!encounter || appState.selectedChoiceIndex == null) {
    return null;
  }
  return encounter.choices?.[appState.selectedChoiceIndex] ?? null;
}

function renderDieFace(value, extraClasses = "", extraAttrs = "") {
  if (!value) {
    return `<div class="die-tile ${extraClasses}" ${extraAttrs}></div>`;
  }

  const valueClass = value === 1 ? "is-one" : "";

  const pipMap = {
    1: [5],
    2: [1, 9],
    3: [1, 5, 9],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9],
    6: [1, 3, 4, 6, 7, 9]
  };

  return `
    <div class="die-tile ${extraClasses} ${valueClass}" ${extraAttrs} data-value="${value}">
      <div class="die-face">
        ${Array.from({ length: 9 }, (_, index) => {
          const cell = index + 1;
          const active = pipMap[value]?.includes(cell);
          return `<span class="pip-cell">${active ? '<span class="pip-dot"></span>' : ""}</span>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderZeroFiveDieFace(value, extraClasses = "") {
  const pipMap = {
    0: [],
    1: [5],
    2: [1, 9],
    3: [1, 5, 9],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9]
  };

  return `
    <div class="roll-modal-die ${extraClasses} ${value === 0 ? "is-zero" : ""}" data-value="${value}">
      <div class="die-face">
        ${Array.from({ length: 9 }, (_, index) => {
          const cell = index + 1;
          const active = pipMap[value]?.includes(cell);
          return `<span class="pip-cell">${active ? '<span class="pip-dot"></span>' : ""}</span>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderCharacterSheet() {
  if (!appState.diceResolved && !appState.diceRolling) {
    elements.characterSheet.className = "empty-state";
    elements.characterSheet.textContent = "오른쪽 주사위가 천천히 순환 중입니다. 굴리기를 누르면 실제 값이 확정됩니다.";
    elements.personaTag.textContent = "미생성";
    return;
  }

  const assignedCount = appState.dicePool.filter((die) => die.assignedTo).length;
  const allAssigned = assignedCount === 15 && statsList.every((stat) => getAssignedDice(stat).length === 3);
  elements.personaTag.textContent = allAssigned && appState.persona ? appState.persona : `할당 ${assignedCount} / 15`;
  elements.characterSheet.className = "builder-shell";
  elements.characterSheet.innerHTML = `
    <div class="stat-grid">
      ${statsList
        .map((stat) => {
          const dice = getAssignedDice(stat);
          const total = dice.reduce((sum, die) => sum + die.value, 0);
          return `
            <article class="stat-card stat-dropzone" data-stat="${stat}">
              <div class="stat-total-row">
                <span class="sheet-label">${statLabels[stat]}</span>
                <span class="stat-total">${dice.length === 3 ? total : "--"}</span>
              </div>
              <div class="dice-slots">
                ${Array.from({ length: 3 }, (_, slotIndex) => {
                  const die = dice[slotIndex];
                  return `
                    <div class="die-slot ${die ? "is-ready" : ""}" data-stat="${stat}">
                      ${
                        die
                          ? renderDieFace(die.value, "is-assigned is-locked", `draggable="true" data-die-id="${die.id}"`)
                          : '<span class="slot-placeholder">주사위\n배치</span>'
                      }
                    </div>
                  `;
                }).join("")}
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
    <div class="assignment-summary">
      ${allAssigned ? "배치 완료. 플레이 시작 버튼으로 인카운터 단계로 이동하세요." : "각 능력치에 주사위를 정확히 3개씩 배치해야 합니다. 배치한 주사위는 다시 끌어 옮길 수 있습니다."}
    </div>
  `;

  bindDragAndDrop();
}

function renderCreationCard() {
  const resolvedCount = appState.dicePool.filter((die) => die.locked).length;
  elements.stageTitle.textContent = "캐릭터 생성";
  elements.encounterCount.textContent = `${resolvedCount} / 15`;
  elements.encounterCard.className = "encounter-card creation-card";
  elements.encounterCard.innerHTML = `
    <p class="creation-copy">
      ${appState.diceRolling ? "신호 수집 중입니다. 주사위가 빠르게 흔들리다가 하나씩 확정됩니다." : "확정된 주사위를 끌어 각 능력치 칸에 3개씩 넣으세요."}
    </p>
    <div class="dice-pool" data-pool-drop="true">
      ${appState.dicePool
        .filter((die) => !die.assignedTo)
        .map(
          (die) => `
            ${renderDieFace(die.value, `${die.rolling ? "is-rolling " : ""}${die.locked ? "is-locked" : ""}`.trim(), `${die.locked ? 'draggable="true"' : ""} data-die-id="${die.id}"`)}
          `
        )
        .join("")}
    </div>
    <div class="creation-meta">
      <span>그리드 5 x 3</span>
      <span>총 15d6</span>
      <span>${appState.diceResolved ? "드래그 드롭 활성" : "롤 애니메이션 진행 중"}</span>
    </div>
  `;

  bindDragAndDrop();
  updateCreationControls();
}

function finalizeDesignerFromAssignments() {
  const stats = Object.fromEntries(
    statsList.map((stat) => [stat, getAssignedDice(stat).reduce((sum, die) => sum + die.value, 0)])
  );
  const persona = buildPersona(stats);
  appState.stats = stats;
  appState.persona = persona;
  appState.creationReady = true;
  elements.personaTag.textContent = persona;
  elements.rollBtn.disabled = false;
  updateActionButtons();
}

function updateCreationControls() {
  const ready =
    appState.diceResolved &&
    statsList.every((stat) => getAssignedDice(stat).length === 3) &&
    appState.dicePool.every((die) => die.assignedTo);

  if (ready) {
    finalizeDesignerFromAssignments();
    elements.rollBtn.textContent = "플레이 시작";
  } else if (appState.phase === "creation") {
    appState.creationReady = false;
    appState.stats = null;
    appState.persona = "";
    elements.rollBtn.textContent = "플레이 시작";
    elements.rollBtn.disabled = true;
  }

  elements.autoAssignBtn.disabled = !appState.diceResolved || appState.phase !== "creation";
  updateActionButtons();
}

function autoAssignBalancedStats() {
  if (!appState.diceResolved || appState.phase !== "creation") {
    return;
  }

  appState.dicePool.forEach((die) => {
    die.assignedTo = null;
  });

  const sortedDice = [...appState.dicePool].sort((a, b) => b.value - a.value);
  const bucketState = statsList.map((stat) => ({
    stat,
    total: 0,
    count: 0
  }));

  sortedDice.forEach((die) => {
    bucketState.sort((a, b) => {
      if (a.count !== b.count) {
        return a.count - b.count;
      }
      if (a.total !== b.total) {
        return a.total - b.total;
      }
      return statsList.indexOf(a.stat) - statsList.indexOf(b.stat);
    });

    const target = bucketState.find((bucket) => bucket.count < 3);
    if (!target) {
      return;
    }

    die.assignedTo = target.stat;
    target.total += die.value;
    target.count += 1;
  });

  addLog("자동 균형 배정 실행. 주사위를 각 능력치에 최대한 고르게 분배했습니다.");
  renderCharacterSheet();
  renderEncounter();
  triggerCrtGlitch(false);
}

function bindDragAndDrop() {
  document.querySelectorAll("[data-die-id]").forEach((node) => {
    node.addEventListener("dragstart", handleDragStart);
    node.addEventListener("dragend", handleDragEnd);
  });

  document.querySelectorAll("[data-stat]").forEach((node) => {
    node.addEventListener("dragover", handleDragOver);
    node.addEventListener("dragleave", handleDragLeave);
    node.addEventListener("drop", handleDropOnStat);
  });

  document.querySelectorAll("[data-pool-drop]").forEach((node) => {
    node.addEventListener("dragover", handleDragOver);
    node.addEventListener("dragleave", handleDragLeave);
    node.addEventListener("drop", handleDropOnPool);
  });
}

function handleDragStart(event) {
  if (!appState.diceResolved) {
    event.preventDefault();
    return;
  }

  event.dataTransfer.setData("text/plain", event.currentTarget.dataset.dieId);
}

function handleDragEnd() {
  document.querySelectorAll(".is-over").forEach((node) => {
    node.classList.remove("is-over");
  });
}

function handleDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add("is-over");
}

function handleDragLeave(event) {
  event.currentTarget.classList.remove("is-over");
}

function handleDropOnStat(event) {
  event.preventDefault();
  const stat = event.currentTarget.dataset.stat;
  const dieId = event.dataTransfer.getData("text/plain");
  const die = appState.dicePool.find((item) => item.id === dieId);
  event.currentTarget.classList.remove("is-over");

  if (!die || !die.locked) {
    return;
  }

  const assignedDice = getAssignedDice(stat);
  if (assignedDice.length >= 3 && die.assignedTo !== stat) {
    return;
  }

  die.assignedTo = stat;
  renderCharacterSheet();
  renderEncounter();
  triggerCrtGlitch(false);
}

function handleDropOnPool(event) {
  event.preventDefault();
  const dieId = event.dataTransfer.getData("text/plain");
  const die = appState.dicePool.find((item) => item.id === dieId);
  event.currentTarget.classList.remove("is-over");
  if (!die) {
    return;
  }
  die.assignedTo = null;
  renderCharacterSheet();
  renderEncounter();
}

function beginEncounterPhase() {
  if (!appState.creationReady || !appState.stats) {
    return;
  }

  appState.phase = "encounter";
  appState.encounterIndex = 0;
  appState.selectedChoiceIndex = null;
  appState.currentEncounterResolved = false;
  appState.lastCheck = null;
  elements.phasePill.textContent = "플레이 단계";
  elements.rollBtn.textContent = "d20 굴리기";
  elements.startBtn.disabled = false;
  elements.autoAssignBtn.disabled = true;
  addLog(`디자이너 생성 완료: ${appState.persona}. 인카운터 단계에 진입합니다.`);
  renderCharacterSheet();
  renderEncounter();
  updateActionButtons();
  triggerCrtGlitch(true);
}

function createDesigner() {
  if (appState.phase === "creation" && appState.creationReady) {
    beginEncounterPhase();
    return;
  }

  startCreationRoll();
}

function renderCharacterSheet() {
  if (appState.phase === "admin" && appState.stats) {
    elements.personaTag.textContent = appState.persona;
    elements.characterSheet.className = "encounter-stack";
    elements.characterSheet.innerHTML = `
      <article class="scenario-panel">
        <p class="scenario-kicker">관리자 샘플</p>
        <h3 class="scenario-title">랜덤 포스터 생성기</h3>
        <p class="scenario-text">
          게임 진행 없이 랜덤 능력치와 조우 결과를 자동 샘플링해 포스터를 생성합니다.
        </p>
        <div class="scenario-tags">
          <span class="scenario-tag">${appState.persona}</span>
          <span class="scenario-tag">샘플 ${appState.history.length}회 판정 반영</span>
        </div>
      </article>
      <div class="stat-grid compact-stats">
        ${statsList
          .map(
            (stat) => `
              <article class="stat-card compact-stat-card">
                <span class="sheet-label">${statLabels[stat]}</span>
                <strong class="sheet-value">${appState.stats[stat]}</strong>
              </article>
            `
          )
          .join("")}
      </div>
    `;
    return;
  }

  if (appState.phase === "encounter" && appState.stats) {
    const encounter = encounters[Math.min(appState.encounterIndex, encounters.length - 1)];
    const resolvedLabel = appState.currentEncounterResolved ? "판정 완료" : "판정 대기";
    const selectedChoice = getSelectedChoice(encounter);
    elements.personaTag.textContent = appState.persona;
    elements.characterSheet.className = "encounter-stack";
    elements.characterSheet.innerHTML = `
      <article class="scenario-panel">
        <p class="scenario-kicker">현재 시나리오</p>
        <h3 class="scenario-title">${encounter ? encounter.title : "최종 결과"}</h3>
        <p class="scenario-text">
          ${encounter ? encounter.description : "모든 인카운터가 종료되었습니다. 최종 포스터를 확인하세요."}
        </p>
        <div class="scenario-tags">
          <span class="scenario-tag">${encounter ? `판정 ${statLabels[encounter.stat]}` : "결과 확인"}</span>
          <span class="scenario-tag">${encounter ? `난이도 ${getEncounterDifficulty(encounter)}` : "캔버스 활성"}</span>
          <span class="scenario-tag">${resolvedLabel}</span>
        </div>
      </article>
      <div class="choice-panel">
        <p class="choice-kicker">대응 방식 선택</p>
        <div class="choice-list">
          ${(encounter?.choices ?? [])
            .map(
              (choice, index) => `
                <button
                  class="choice-card ${appState.selectedChoiceIndex === index ? "is-selected" : ""}"
                  data-choice-index="${index}"
                  ${appState.currentEncounterResolved ? "disabled" : ""}
                >
                  <span class="choice-title">${choice.label}</span>
                  <span class="choice-desc">${choice.description}</span>
                  <span class="choice-meta">난이도 ${choice.difficultyMod >= 0 ? "+" : ""}${choice.difficultyMod} / 보정 +${choice.statBonus}</span>
                </button>
              `
            )
            .join("")}
        </div>
        <div class="assignment-summary">
          ${
            selectedChoice
              ? `선택됨: ${selectedChoice.label}. ${statLabels[encounter.stat]} 판정 보정 +${selectedChoice.statBonus}, 난이도 ${selectedChoice.difficultyMod >= 0 ? "+" : ""}${selectedChoice.difficultyMod}.`
              : "판정 전에 대응 방식을 하나 선택하세요."
          }
        </div>
      </div>
      <div class="stat-grid compact-stats">
        ${statsList
          .map(
            (stat) => `
              <article class="stat-card compact-stat-card">
                <span class="sheet-label">${statLabels[stat]}</span>
                <strong class="sheet-value">${appState.stats[stat]}</strong>
              </article>
            `
          )
          .join("")}
      </div>
    `;
    bindEncounterChoices();
    updateActionButtons();
    return;
  }

  renderCharacterBuilder();
}

function renderCharacterBuilder() {
  if (!appState.diceResolved && !appState.diceRolling) {
    elements.characterSheet.className = "empty-state";
    elements.characterSheet.textContent = "15개 주사위를 굴리면 각 능력치 칸이 활성화됩니다.";
    elements.personaTag.textContent = "미생성";
    return;
  }

  const assignedCount = appState.dicePool.filter((die) => die.assignedTo).length;
  const allAssigned = assignedCount === 15 && statsList.every((stat) => getAssignedDice(stat).length === 3);
  elements.personaTag.textContent = allAssigned && appState.persona ? appState.persona : `할당 ${assignedCount} / 15`;
  elements.characterSheet.className = "builder-shell betting-table";
  elements.characterSheet.innerHTML = `
    <div class="betting-layout">
      ${statsList
        .map((stat) => {
          const dice = getAssignedDice(stat);
          const total = dice.reduce((sum, die) => sum + die.value, 0);
          const zoneClass = `stat-zone--${stat.toLowerCase()}`;
          return `
            <article class="stat-card stat-dropzone stat-zone ${zoneClass}" data-stat="${stat}">
              <div class="stat-total-row">
                <span class="sheet-label">${statLabels[stat]}</span>
                <span class="stat-total">${dice.length === 3 ? total : "--"}</span>
              </div>
              <div class="dice-slots">
                ${Array.from({ length: 3 }, (_, slotIndex) => {
                  const die = dice[slotIndex];
                  return `
                    <div class="die-slot ${die ? "is-ready" : ""}" data-stat="${stat}">
                      ${
                        die
                          ? renderDieFace(die.value, "is-assigned is-locked", `draggable="true" data-die-id="${die.id}"`)
                          : '<span class="slot-placeholder">주사위\n배치</span>'
                      }
                    </div>
                  `;
                }).join("")}
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
    <div class="assignment-summary">
      ${allAssigned ? "배치 완료. 플레이 시작 버튼으로 인카운터 단계로 이동하세요." : "각 능력치에 주사위를 정확히 3개씩 배치해야 합니다. 배치한 주사위는 다시 끌어 옮길 수 있습니다."}
    </div>
  `;

  bindDragAndDrop();
  updateCreationControls();
}

function renderEncounter() {
  if (appState.phase === "admin") {
    elements.characterPanel.querySelector("h2").textContent = "관리자 샘플";
    elements.stageTitle.textContent = "랜덤 출력";
    elements.encounterCount.textContent = `샘플 ${appState.history.length}`;
    elements.encounterCard.className = "encounter-card";
    elements.encounterCard.innerHTML = `
      <div class="check-panel">
        <div class="check-summary is-success">
          <p class="check-label">관리자 모드</p>
          <h3 class="check-outcome is-success">즉시 생성</h3>
          <div class="check-target">랜덤 능력치와 랜덤 조우 결과를 자동으로 반영한 포스터 샘플입니다.</div>
        </div>
      </div>
    `;
    elements.exportBtn.disabled = false;
    appState.finalGraphicReady = true;
    renderPosterVisibility();
    updateActionButtons();
    return;
  }

  if (appState.phase === "creation") {
    elements.characterPanel.querySelector("h2").textContent = "배치하기";
    elements.stageTitle.textContent = "굴리기";
    renderCreationCard();
    return;
  }

  elements.characterPanel.querySelector("h2").textContent = "시나리오 / 스탯";
  elements.stageTitle.textContent = "진행";

  if (appState.encounterIndex >= encounters.length) {
    elements.encounterCount.textContent = `${encounters.length} / ${encounters.length}`;
    elements.encounterCard.className = "encounter-card";
    elements.encounterCard.innerHTML = `
      <div class="check-panel">
        <div class="check-summary is-success">
          <p class="check-label">최종 결과</p>
          <h3 class="check-outcome is-success">출력 완료</h3>
          <div class="check-target">모든 판정이 종료되었습니다. 아래 포스터를 확인하고 내보낼 수 있습니다.</div>
        </div>
      </div>
    `;
    elements.rollBtn.disabled = true;
    elements.nextBtn.disabled = true;
    elements.exportBtn.disabled = false;
    appState.finalGraphicReady = true;
    renderPosterVisibility();
    renderCharacterSheet();
    updateActionButtons();
    if (!appState.posterGenerated && !appState.posterGenerating) {
      generatePoster();
    }
    return;
  }

  const encounter = encounters[appState.encounterIndex];
  const encounterDifficulty = getEncounterDifficulty(encounter);
  elements.encounterCount.textContent = `${appState.encounterIndex + 1} / ${encounters.length}`;
  const labelMap = {
    criticalSuccess: "대성공",
    greatSuccess: "큰 성공",
    success: "성공",
    fail: "실패",
    criticalFail: "대실패"
  };
  const isResolved = appState.currentEncounterResolved && appState.lastCheck;
  const outcomeKey = isResolved ? appState.lastCheck.result : null;
  const outcomeLabel = isResolved ? labelMap[outcomeKey] : "판정 대기";
  const successSet = new Set(["criticalSuccess", "greatSuccess", "success"]);
  const outcomeTone = isResolved && successSet.has(outcomeKey) ? "is-success" : "is-fail";
  elements.encounterCard.className = "encounter-card";
  elements.encounterCard.innerHTML = `
    <div class="check-panel">
      <div class="check-summary ${isResolved ? outcomeTone : ""}">
        <p class="check-label">${encounter.title}</p>
        <h3 class="check-outcome ${isResolved ? outcomeTone : ""}">${outcomeLabel}</h3>
        <div class="check-breakdown">
          <div class="check-cell">
            <span class="check-cell-label">요구치</span>
            <strong class="check-cell-value">${encounterDifficulty}</strong>
          </div>
          <div class="check-cell">
            <span class="check-cell-label">d20</span>
            <strong class="check-cell-value">${isResolved ? appState.lastCheck.roll : "--"}</strong>
          </div>
          <div class="check-cell">
            <span class="check-cell-label">${statLabels[encounter.stat]}</span>
            <strong class="check-cell-value">${appState.stats[encounter.stat]}</strong>
          </div>
          <div class="check-cell">
            <span class="check-cell-label">총합</span>
            <strong class="check-cell-value">${isResolved ? appState.lastCheck.total : "--"}</strong>
          </div>
        </div>
      </div>
      <div class="check-target">
        ${isResolved
          ? `${appState.lastCheck.roll} + ${appState.stats[encounter.stat]} = ${appState.lastCheck.total} ${appState.lastCheck.total >= encounterDifficulty || appState.lastCheck.roll === 20 ? "vs" : "<"} ${encounterDifficulty}`
          : `판정 능력치 ${statLabels[encounter.stat]} / 난이도 ${encounterDifficulty}. d20을 굴려 결과를 확인하세요.`}
      </div>
    </div>
  `;
  elements.rollBtn.disabled = appState.currentEncounterResolved;
  elements.nextBtn.disabled = !appState.currentEncounterResolved;
  renderCharacterSheet();
  updateActionButtons();
}

function bindEncounterChoices() {
  document.querySelectorAll("[data-choice-index]").forEach((button) => {
    button.addEventListener("click", () => {
      if (appState.currentEncounterResolved) {
        return;
      }
      appState.selectedChoiceIndex = Number(button.dataset.choiceIndex);
      renderCharacterSheet();
      updateActionButtons();
      triggerCrtGlitch(false);
    });
  });
}

function checkRoll(encounter, forcedRoll = null) {
  const roll = forcedRoll ?? rollDice(20);
  const selectedChoice = getSelectedChoice(encounter);
  const statValue = appState.stats[encounter.stat] + (selectedChoice?.statBonus ?? 0);
  const total = roll + statValue;
  const difficulty = getEncounterDifficulty(encounter);

  let result = "fail";
  if (roll === 20) {
    result = "criticalSuccess";
  } else if (roll === 1) {
    result = "criticalFail";
  } else if (total >= difficulty + 5) {
    result = "greatSuccess";
  } else if (total >= difficulty) {
    result = "success";
  }

  return { roll, statValue, total, result };
}

function renderD20ModalDice(values, rollingFlags = []) {
  elements.d20ModalDice.innerHTML = values
    .map(
      (value, index) => renderZeroFiveDieFace(value, rollingFlags[index] ? "is-rolling" : "")
    )
    .join("");
}

function openD20Modal() {
  elements.d20Modal.classList.remove("is-hidden");
  elements.d20Modal.setAttribute("aria-hidden", "false");
}

function closeD20Modal() {
  elements.d20Modal.classList.add("is-hidden");
  elements.d20Modal.setAttribute("aria-hidden", "true");
}

async function rollAnimatedD20() {
  openD20Modal();
  let values = [0, 0, 0, 0];
  let rollingFlags = [true, true, true, true];
  elements.d20ModalResult.textContent = "연산 중...";
  renderD20ModalDice(values, rollingFlags);

  const intervalId = window.setInterval(() => {
    values = values.map((_, index) => (rollingFlags[index] ? rollZeroFiveDie() : values[index]));
    renderD20ModalDice(values, rollingFlags);
  }, 85);

  for (let index = 0; index < values.length; index += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 260 + index * 110));
    values[index] = rollZeroFiveDie();
    rollingFlags[index] = false;
    playUiBeep({
      frequency: values[index] === 0 ? 230 : 300 + values[index] * 16,
      duration: 0.07,
      volume: values[index] === 0 ? 0.034 : 0.028
    });
    renderD20ModalDice(values, rollingFlags);
  }

  window.clearInterval(intervalId);
  const sum = values.reduce((acc, value) => acc + value, 0);
  const roll = Math.max(1, sum);
  elements.d20ModalResult.textContent = `${values.join(" + ")} = ${sum} → d20 ${roll}`;
  await new Promise((resolve) => window.setTimeout(resolve, 780));
  closeD20Modal();
  return roll;
}

function getChoiceGraphicBias(encounter, choice) {
  const risk = clamp((choice.difficultyMod ?? 0) + (choice.statBonus ?? 0), -2, 6);
  const aggressive = (choice.difficultyMod ?? 0) > 0;

  const baseBias = {
    distortion: 2 + Math.max(0, risk),
    fragmentLevel: 3 + Math.max(0, risk),
    paperShift: 2 + Math.max(0, risk),
    layerEcho: 2 + Math.max(0, risk),
    blendIntensity: aggressive ? 5 : 2
  };

  const statBiasMap = {
    Order: aggressive
      ? { gridBreak: 6, distortion: 2, fragmentLevel: 2 }
      : { gridStrength: 4, gridBreak: 2, paperShift: 2 },
    Sense: aggressive
      ? { colorVariance: 10, blendIntensity: 10, layerEcho: 4 }
      : { colorVariance: 5, blendIntensity: 5, fragmentLevel: 2 },
    Experiment: aggressive
      ? { distortion: 10, fragmentLevel: 10, paperShift: 8, noiseLevel: 6, layerEcho: 8 }
      : { distortion: 6, fragmentLevel: 6, paperShift: 5, noiseLevel: 3, layerEcho: 4 },
    Thinking: aggressive
      ? { clutter: 8, layerEcho: 8, fragmentLevel: 5 }
      : { clutter: 4, layerEcho: 4, gridStrength: 3 },
    Void: aggressive
      ? { spacing: -6, objectScale: 6, paperShift: 5, fragmentLevel: 3 }
      : { spacing: 4, paperShift: 3, objectScale: -2, layerEcho: 2 }
  };

  return {
    ...baseBias,
    ...(statBiasMap[encounter.stat] ?? {})
  };
}

function applyChoiceGraphicBias(encounter, choice) {
  const bias = getChoiceGraphicBias(encounter, choice);
  Object.entries(bias).forEach(([key, value]) => {
    const nextValue = (appState.parameters[key] ?? 50) + value;
    appState.parameters[key] = clampParameterValue(key, nextValue);
  });
  return bias;
}

function updateGraphicParams(resultKey, encounter) {
  const effectSet = encounter.effects[resultKey];
  Object.entries(effectSet).forEach(([key, value]) => {
    const nextValue = (appState.parameters[key] ?? 50) + value;
    appState.parameters[key] = clampParameterValue(key, nextValue);
  });

  const selectedChoice = getSelectedChoice(encounter);
  const isSuccess = new Set(["criticalSuccess", "greatSuccess", "success"]).has(resultKey);

  if (encounter.stat === "Order") {
    appState.parameters.gridBreak = clampParameterValue("gridBreak", appState.parameters.gridBreak + (isSuccess ? -8 : 14));
  }

  if (encounter.stat === "Sense") {
    appState.parameters.blendIntensity = clampParameterValue(
      "blendIntensity",
      appState.parameters.blendIntensity + (isSuccess ? 10 : 18)
    );
  }

  if (encounter.stat === "Experiment") {
    appState.parameters.noiseLevel = clampParameterValue(
      "noiseLevel",
      appState.parameters.noiseLevel + (isSuccess ? 8 : 18)
    );
  }

  if (encounter.stat === "Thinking") {
    appState.parameters.clutter = clampParameterValue(
      "clutter",
      appState.parameters.clutter + (isSuccess ? 8 : -6)
    );
  }

  if (encounter.stat === "Void") {
    appState.parameters.objectScale = clampParameterValue(
      "objectScale",
      appState.parameters.objectScale + (isSuccess ? -8 : 12)
    );
  }

  if (selectedChoice) {
    appState.parameters.novelty = clampParameterValue(
      "novelty",
      appState.parameters.novelty + selectedChoice.statBonus * 2 + selectedChoice.difficultyMod
    );
  }
}

async function runEncounter() {
  if (appState.phase === "admin") {
    simulateAdminRun();
    return;
  }

  if (appState.phase === "creation") {
    beginEncounterPhase();
    return;
  }

  if (!appState.stats || appState.currentEncounterResolved) {
    return;
  }

  const encounter = encounters[appState.encounterIndex];
  if (appState.selectedChoiceIndex == null) {
    return;
  }
  const selectedChoice = getSelectedChoice(encounter);
  const choiceBias = selectedChoice ? applyChoiceGraphicBias(encounter, selectedChoice) : null;
  elements.rollBtn.disabled = true;
  const animatedRoll = await rollAnimatedD20();
  const outcome = checkRoll(encounter, animatedRoll);
  appState.lastCheck = outcome;
  updateGraphicParams(outcome.result, encounter);
  appState.currentEncounterResolved = true;

  const labelMap = {
    criticalSuccess: "대성공",
    greatSuccess: "큰 성공",
    success: "성공",
    fail: "실패",
    criticalFail: "대실패"
  };

  appState.history.push({
    encounter: encounter.title,
    stat: encounter.stat,
    choice: selectedChoice?.label ?? "",
    choiceBias,
    outcome: labelMap[outcome.result],
    roll: outcome.roll,
    total: outcome.total
  });

  addLog(
    `${encounter.title}: ${statLabels[encounter.stat]} 판정 ${labelMap[outcome.result]} (${outcome.roll} + ${outcome.statValue} = ${outcome.total}).`
  );

  playOutcomeMelody(outcome.result);

  elements.rollBtn.disabled = true;
  elements.nextBtn.disabled = false;

  triggerCrtGlitch(outcome.result === "criticalSuccess" || outcome.result === "criticalFail");
  renderEncounter();
  renderCharacterSheet();
  updateActionButtons();

  if (appState.encounterIndex === encounters.length - 1) {
    elements.nextBtn.textContent = "포스터 생성";
  }
}

function advanceEncounter() {
  if (!appState.currentEncounterResolved) {
    return;
  }

  appState.encounterIndex += 1;
  appState.selectedChoiceIndex = null;
  appState.currentEncounterResolved = false;
  appState.lastCheck = null;

  if (appState.encounterIndex >= encounters.length) {
    appState.finalGraphicReady = true;
    addLog("모든 인카운터가 종료되었습니다. 최종 파라미터를 바탕으로 포스터가 생성되었습니다.");
  }

  renderEncounter();
  renderCharacterSheet();
  updateActionButtons();
  if (appState.encounterIndex < encounters.length) {
    elements.nextBtn.textContent = "다음 인카운터";
  }
}

function addLog(message) {
  if (elements.logList.children.length === 1 && elements.logList.children[0].textContent === "첫 번째 판정을 기다리는 중입니다.") {
    elements.logList.innerHTML = "";
  }

  const item = document.createElement("li");
  item.textContent = message;
  elements.logList.prepend(item);
}

function drawPosterPlaceholder() {
  ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
  ctx.fillStyle = "#0c0d13";
  ctx.fillRect(0, 0, elements.canvas.width, elements.canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  ctx.strokeRect(28, 28, elements.canvas.width - 56, elements.canvas.height - 56);

  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = '700 42px "Space Grotesk", sans-serif';
  ctx.fillText("디자이너 수사관", 56, 96);
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.font = '18px "IBM Plex Mono", monospace';
  ctx.fillText("인카운터를 진행해 포스터 시편을 생성하세요.", 56, 128);
}

function renderPosterVisibility() {
  elements.canvasPanel.classList.toggle("is-hidden", !appState.finalGraphicReady);
  if (!appState.finalGraphicReady) {
    elements.exportBtn.disabled = true;
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function clampParameterValue(key, value) {
  const limits = parameterLimits[key] || { min: 0, max: 100 };
  return clamp(value, limits.min, limits.max);
}

function sampleArray(items, count) {
  if (!items.length) {
    return [];
  }
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, items.length));
}

function getAssetFileLabel(path) {
  return path.split("/").pop()?.replace(/\.[^.]+$/, "") ?? "asset";
}

function loadImage(path) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve({ image, path });
    image.onerror = () => resolve(null);
    image.src = encodeURI(path);
  });
}

function loadAssets() {
  if (assetsState.ready) {
    return Promise.resolve(assetsState.loaded);
  }

  if (assetsState.loadingPromise) {
    return assetsState.loadingPromise;
  }

  const categories = ["images", "textures", "patterns", "noise", "type"];
  assetsState.loadingPromise = Promise.all(
    categories.map(async (category) => {
      const paths = assetsState.manifest[category] ?? [];
      const loadedItems = await Promise.all(paths.map((path) => loadImage(path)));
      assetsState.loaded[category] = loadedItems.filter(Boolean);
    })
  ).then(() => {
    assetsState.ready = true;
    appState.assetsReady = true;
    return assetsState.loaded;
  });

  return assetsState.loadingPromise;
}

function derivePosterConfig() {
  const { width, height } = elements.canvas;
  const params = appState.parameters;
  const stats = appState.stats;
  const successCount = appState.history.filter((item) => ["성공", "큰 성공", "대성공"].includes(item.outcome)).length;
  const failCount = appState.history.length - successCount;
  const criticalSuccessCount = appState.history.filter((item) => item.outcome === "대성공").length;
  const greatSuccessCount = appState.history.filter((item) => item.outcome === "큰 성공").length;
  const normalSuccessCount = appState.history.filter((item) => item.outcome === "성공").length;
  const criticalFailCount = appState.history.filter((item) => item.outcome === "대실패").length;
  const normalFailCount = appState.history.filter((item) => item.outcome === "실패").length;
  const margin = clamp(58 + stats.Void * 6 - params.density * 0.45, 36, 180);
  const field = {
    x: margin,
    y: margin,
    width: width - margin * 2,
    height: height - margin * 2
  };
  const titleSafeZone = {
    x: margin * 0.72,
    y: margin * 0.48,
    width: width - margin * 1.44,
    height: height * 0.15
  };
  const logSafeZone = {
    x: margin * 0.72,
    y: height - height * 0.08 - margin * 0.28,
    width: width - margin * 1.44,
    height: height * 0.08
  };
  const columns = clamp(3 + Math.round(stats.Order / 4), 3, 7);
  const rows = clamp(4 + Math.round(stats.Thinking / 4), 4, 8);
  const drift = clamp(params.distortion * 1.4 + params.gridBreak * 0.7 + failCount * 7, 6, 90);
  const heroCount = 1;
  const satelliteCount = clamp(3 + Math.round(params.density / 28) + Math.round(params.clutter / 24), 3, 6);
  const objectCount = heroCount + satelliteCount;
  const fragmentPasses = clamp(1 + Math.round(params.fragmentLevel / 22), 1, 5);
  const echoPasses = clamp(Math.round(params.layerEcho / 24), 0, 4);
  const paperShift = clamp(params.paperShift * 0.7 + params.distortion * 0.2, 8, 64);
  const spreadX = clamp(0.52 + params.gridBreak / 220 + stats.Experiment / 120, 0.48, 0.9);
  const spreadY = clamp(0.72 + params.clutter / 180 + stats.Thinking / 90, 0.68, 0.96);
  const abstractionLevel = clamp(
    params.fragmentLevel * 0.45 + params.distortion * 0.35 + stats.Experiment * 1.6 + failCount * 4,
    18,
    100
  );
  const fragmentScatterChance = clamp(
    0.14 + params.gridBreak / 180 + params.paperShift / 260 + failCount * 0.045 + stats.Experiment / 90,
    0.16,
    0.74
  );
  const fragmentScatterRange = clamp(
    field.width * (0.18 + params.paperShift / 180 + params.distortion / 220),
    field.width * 0.16,
    field.width * 0.72
  );
  const fragmentRemixResolved = clamp(
    params.fragmentRemix + criticalFailCount * 10 + failCount * 4 + Math.max(0, params.fragmentLevel - 40) * 0.2,
    0,
    100
  );
  const vectorCountResolved = clamp(
    params.vectorCount + criticalSuccessCount * 5 + greatSuccessCount * 3 + normalSuccessCount * 1 - normalFailCount * 1 + criticalFailCount * 6,
    0,
    100
  );
  const vectorScaleResolved = clamp(
    params.vectorScale + criticalSuccessCount * 8 + greatSuccessCount * 5 + normalSuccessCount * 2 + criticalFailCount * 12 + failCount * 2,
    0,
    120
  );
  const vectorEnergyResolved = clamp(
    params.vectorEnergy + failCount * 4 + criticalFailCount * 8 + criticalSuccessCount * 3,
    0,
    100
  );
  const vectorOpacityResolved = clamp(
    params.vectorOpacity + criticalSuccessCount * 4 + greatSuccessCount * 2 + criticalFailCount * 5,
    0,
    100
  );
  const compositionDiscipline = clamp(
    stats.Order * 3.6 + stats.Void * 1.8 + successCount * 3 - params.gridBreak * 0.9 - params.distortion * 0.5,
    0,
    100
  );
  const fragmentEnergy = clamp(
    stats.Experiment * 4.1 + params.fragmentLevel * 0.9 + params.distortion * 0.8 + failCount * 4,
    0,
    100
  );
  const paletteIntensity = clamp(
    stats.Sense * 3.8 + params.colorVariance * 0.6 + params.blendIntensity * 0.45 - params.grayscaleLevel * 0.7,
    0,
    100
  );
  const archiveDensity = clamp(
    stats.Thinking * 3.2 + params.density * 0.7 + params.clutter * 0.8 - stats.Void * 1.2,
    0,
    100
  );
  const voidBias = clamp(
    stats.Void * 4 + params.spacing * 0.8 - params.clutter * 0.6 - params.density * 0.35,
    0,
    100
  );
  const compositionMode = sampleArray(
    ["diagonalFracture", "verticalCollapse", "scatteredArchive", "glitchStrip", "specimenBoard"],
    1
  )[0] ?? "scatteredArchive";
  const colorToneCount = clamp(2 + Math.round(paletteIntensity / 45), 2, 4);
  const postEffectPool = sampleArray(
    ["halftone", "threshold", "scanline", "rgbShift", "grain"],
    2 + (Math.random() < 0.28 ? 1 : 0)
  );
  const palette = buildPosterPalette(params, stats);

  return {
    width,
    height,
    params,
    stats,
    successCount,
    failCount,
    margin,
    field,
    titleSafeZone,
    logSafeZone,
    columns,
    rows,
    drift,
    heroCount,
    satelliteCount,
    objectCount,
    fragmentPasses,
    echoPasses,
    paperShift,
    spreadX,
    spreadY,
    abstractionLevel,
    fragmentScatterChance,
    fragmentScatterRange,
    fragmentRemixResolved,
    vectorCountResolved,
    vectorScaleResolved,
    vectorEnergyResolved,
    vectorOpacityResolved,
    compositionMode,
    colorToneCount,
    postEffects: postEffectPool,
    palette,
    compositionDiscipline,
    fragmentEnergy,
    paletteIntensity,
    archiveDensity,
    voidBias
  };
}

function createWorkingCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function applyBlurEffect(sourceCanvas, blurAmount) {
  if (blurAmount <= 0) {
    return sourceCanvas;
  }
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  context.filter = `blur(${blurAmount.toFixed(2)}px)`;
  context.drawImage(sourceCanvas, 0, 0);
  context.filter = "none";
  return canvas;
}

function applyMotionBlurEffect(sourceCanvas, motionBlur) {
  if (motionBlur <= 0) {
    return sourceCanvas;
  }

  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  const passes = clamp(3 + Math.round(motionBlur / 3), 3, 10);
  const distance = clamp(motionBlur * 1.6, 3, 28);
  const angle = Math.random() * Math.PI;
  const dx = Math.cos(angle) * distance;
  const dy = Math.sin(angle) * distance;

  for (let index = 0; index < passes; index += 1) {
    const progress = passes === 1 ? 0 : index / (passes - 1);
    context.globalAlpha = 1 / passes;
    context.drawImage(
      sourceCanvas,
      dx * (progress - 0.5),
      dy * (progress - 0.5),
      sourceCanvas.width,
      sourceCanvas.height
    );
  }

  context.globalAlpha = 1;
  return canvas;
}

function applyFluidWarpEffect(sourceCanvas, fluidWarp) {
  if (fluidWarp <= 0) {
    return sourceCanvas;
  }

  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  const stripHeight = clamp(4 + Math.round(14 - fluidWarp * 0.12), 3, 14);
  const amplitude = clamp(fluidWarp * 1.1, 4, 42);
  const frequency = 0.008 + Math.random() * 0.02;
  const phase = Math.random() * Math.PI * 2;

  for (let y = 0; y < sourceCanvas.height; y += stripHeight) {
    const shiftX = Math.sin(y * frequency + phase) * amplitude + randomOffset(amplitude * 0.16);
    const waveHeight = Math.min(stripHeight, sourceCanvas.height - y);
    context.drawImage(
      sourceCanvas,
      0,
      y,
      sourceCanvas.width,
      waveHeight,
      shiftX,
      y + Math.sin((y + phase) * 0.02) * (amplitude * 0.12),
      sourceCanvas.width,
      waveHeight
    );
  }

  return canvas;
}

function applyColorFilterEffect(sourceCanvas, config) {
  const { invertLevel, grayscaleLevel, saturationLevel } = config.params;
  if (invertLevel <= 0 && grayscaleLevel <= 0 && saturationLevel === 100) {
    return sourceCanvas;
  }

  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  const filters = [
    `invert(${clamp(invertLevel, 0, 100)}%)`,
    `grayscale(${clamp(grayscaleLevel, 0, 100)}%)`,
    `saturate(${clamp(saturationLevel, 0, 220)}%)`
  ];
  context.filter = filters.join(" ");
  context.drawImage(sourceCanvas, 0, 0);
  context.filter = "none";
  return canvas;
}

function applyScanlineEffect(sourceCanvas) {
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  context.drawImage(sourceCanvas, 0, 0);
  context.save();
  context.globalAlpha = 0.08;
  for (let y = 0; y < canvas.height; y += 4) {
    context.fillStyle = y % 8 === 0 ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.04)";
    context.fillRect(0, y, canvas.width, 1);
  }
  context.restore();
  return canvas;
}

function applyGrainOverlayEffect(sourceCanvas) {
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  context.drawImage(sourceCanvas, 0, 0);
  context.save();
  context.globalAlpha = 0.09;
  for (let i = 0; i < 1800; i += 1) {
    const shade = Math.random() > 0.5 ? "rgba(0,0,0,0.34)" : "rgba(255,255,255,0.22)";
    context.fillStyle = shade;
    const size = Math.random() > 0.78 ? 2 : 1;
    context.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, size, size);
  }
  context.restore();
  return canvas;
}

function applyRgbShiftEffect(sourceCanvas) {
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  const shiftA = 2 + Math.random() * 3;
  const shiftB = -2 - Math.random() * 3;
  context.save();
  context.globalCompositeOperation = "source-over";
  context.drawImage(sourceCanvas, 0, 0);
  context.globalAlpha = 0.18;
  context.drawImage(sourceCanvas, shiftA, 0);
  context.globalAlpha = 0.12;
  context.drawImage(sourceCanvas, shiftB, 0);
  context.restore();
  return canvas;
}

function applyThresholdEffect(sourceCanvas) {
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  context.drawImage(sourceCanvas, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const threshold = 156 + Math.random() * 34;
  for (let i = 0; i < imageData.data.length; i += 4) {
    const value = (imageData.data[i] + imageData.data[i + 1] + imageData.data[i + 2]) / 3;
    const next = value > threshold ? 245 : 24;
    imageData.data[i] = imageData.data[i] * 0.55 + next * 0.45;
    imageData.data[i + 1] = imageData.data[i + 1] * 0.55 + next * 0.45;
    imageData.data[i + 2] = imageData.data[i + 2] * 0.55 + next * 0.45;
  }
  context.putImageData(imageData, 0, 0);
  return canvas;
}

function applyHalftoneEffect(sourceCanvas) {
  const canvas = createWorkingCanvas(sourceCanvas.width, sourceCanvas.height);
  const context = canvas.getContext("2d");
  context.drawImage(sourceCanvas, 0, 0);
  context.save();
  context.globalAlpha = 0.12;
  const step = 10;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      const radius = (Math.sin((x + y) * 0.02) + 1) * 1.6;
      context.beginPath();
      context.fillStyle = "rgba(0,0,0,0.24)";
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();
  return canvas;
}

function applyPosterEffects(config) {
  let workingCanvas = createWorkingCanvas(elements.canvas.width, elements.canvas.height);
  let workingContext = workingCanvas.getContext("2d");
  workingContext.drawImage(elements.canvas, 0, 0);

  workingCanvas = applyFluidWarpEffect(workingCanvas, config.params.fluidWarp);
  workingCanvas = applyBlurEffect(workingCanvas, config.params.blurAmount);
  workingCanvas = applyMotionBlurEffect(workingCanvas, config.params.motionBlur);
  workingCanvas = applyColorFilterEffect(workingCanvas, config);
  if (config.postEffects.includes("threshold")) {
    workingCanvas = applyThresholdEffect(workingCanvas);
  }
  if (config.postEffects.includes("halftone")) {
    workingCanvas = applyHalftoneEffect(workingCanvas);
  }
  if (config.postEffects.includes("rgbShift")) {
    workingCanvas = applyRgbShiftEffect(workingCanvas);
  }
  if (config.postEffects.includes("scanline")) {
    workingCanvas = applyScanlineEffect(workingCanvas);
  }
  if (config.postEffects.includes("grain")) {
    workingCanvas = applyGrainOverlayEffect(workingCanvas);
  }

  ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
  ctx.drawImage(workingCanvas, 0, 0);
}

function buildPosterPalette(params, stats) {
  const hueA = (stats.Sense * 17 + params.colorVariance * 0.7) % 360;
  const hueB = (hueA + 24 + params.novelty * 0.25) % 360;
  const hueC = (hueA + 148 - params.harmony * 0.24 + params.distortion * 0.4) % 360;
  const saturation = clamp(14 + stats.Sense * 2.4 + params.colorVariance * 0.12, 14, 68);
  const lowColor = stats.Sense < 9;
  return {
    paper: `hsl(${(hueA + 24) % 360}, 18%, 96%)`,
    paperAlt: `hsl(${(hueB + 12) % 360}, 14%, 92%)`,
    ink: `hsl(${(hueB + 330) % 360}, ${clamp(saturation - 18, 10, 36)}%, 14%)`,
    accent: `hsl(${hueA}, ${clamp(saturation - 2, lowColor ? 10 : 22, 72)}%, ${clamp(44 + params.blendIntensity * 0.08, 42, 58)}%)`,
    accentSoft: `hsla(${hueA}, ${clamp(saturation - 24, 8, 36)}%, 56%, 0.08)`,
    contrast: `hsl(${hueC}, ${clamp(saturation - 8, 10, 48)}%, ${clamp(30 + params.novelty * 0.08, 28, 46)}%)`,
    line: `hsla(${hueB}, ${clamp(saturation - 30, 6, 24)}%, 20%, 0.14)`,
    white: "rgba(255,255,255,0.84)",
    shadow: "rgba(0,0,0,0.1)",
    swatches: [
      `hsl(${hueA}, ${clamp(saturation - 4, 14, 62)}%, 48%)`,
      `hsl(${hueB}, ${clamp(saturation - 10, 10, 44)}%, 38%)`,
      `hsl(${hueC}, ${clamp(saturation - 6, 10, 50)}%, 32%)`,
      `hsl(${(hueA + 10) % 360}, ${clamp(saturation - 18, 8, 34)}%, 66%)`
    ]
  };
}

function drawCoverImage(image, x, y, width, height) {
  const imageRatio = image.width / image.height;
  const boxRatio = width / height;
  let drawWidth = width;
  let drawHeight = height;
  let offsetX = x;
  let offsetY = y;

  if (imageRatio > boxRatio) {
    drawHeight = height;
    drawWidth = height * imageRatio;
    offsetX = x - (drawWidth - width) / 2;
  } else {
    drawWidth = width;
    drawHeight = width / imageRatio;
    offsetY = y - (drawHeight - height) / 2;
  }

  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
}

function drawContainedImage(image, x, y, width, height) {
  const scale = Math.min(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
}

function drawAbstractedObject(image, width, height, config, isHero) {
  const segmentCount = clamp(3 + Math.round(config.abstractionLevel / 24) + (isHero ? 0 : 1), 3, 7);
  const segmentMode = Math.random() > 0.5 ? "vertical" : "horizontal";

  for (let segmentIndex = 0; segmentIndex < segmentCount; segmentIndex += 1) {
    const ratioStart = segmentIndex / segmentCount;
    const ratioEnd = (segmentIndex + 1) / segmentCount;
    const sourceInset = 0.04 + Math.random() * 0.08;

    let sx;
    let sy;
    let sw;
    let sh;
    let dx;
    let dy;
    let dw;
    let dh;

    if (segmentMode === "vertical") {
      sx = image.width * clamp(ratioStart + randomOffset(sourceInset), 0, 0.92);
      sw = image.width * clamp((ratioEnd - ratioStart) * (0.72 + Math.random() * 0.5), 0.1, 0.42);
      sy = image.height * clamp(Math.random() * 0.18, 0, 0.24);
      sh = image.height * clamp(0.66 + Math.random() * 0.28, 0.5, 0.92);

      dx = width * ratioStart + randomOffset(config.paperShift * 0.55);
      dw = width * (ratioEnd - ratioStart) * (0.86 + Math.random() * 0.36);
      dy = randomOffset(config.paperShift * 0.45);
      dh = height * clamp(0.72 + Math.random() * 0.3, 0.56, 1);
    } else {
      sx = image.width * clamp(Math.random() * 0.18, 0, 0.24);
      sw = image.width * clamp(0.66 + Math.random() * 0.28, 0.5, 0.92);
      sy = image.height * clamp(ratioStart + randomOffset(sourceInset), 0, 0.92);
      sh = image.height * clamp((ratioEnd - ratioStart) * (0.72 + Math.random() * 0.5), 0.1, 0.42);

      dx = randomOffset(config.paperShift * 0.45);
      dw = width * clamp(0.74 + Math.random() * 0.28, 0.58, 1);
      dy = height * ratioStart + randomOffset(config.paperShift * 0.55);
      dh = height * (ratioEnd - ratioStart) * (0.9 + Math.random() * 0.28);
    }

    ctx.save();
    ctx.globalAlpha = clamp((isHero ? 0.62 : 0.54) - segmentIndex * 0.04 + config.abstractionLevel / 320, 0.22, 0.72);
    ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }

  if (Math.random() < clamp(config.abstractionLevel / 100, 0.3, 0.88)) {
    const zoomCrop = 0.22 + Math.random() * 0.18;
    const sx = image.width * Math.random() * (1 - zoomCrop);
    const sy = image.height * Math.random() * (1 - zoomCrop);
    const sw = image.width * zoomCrop;
    const sh = image.height * zoomCrop;
    const dw = width * (0.38 + Math.random() * 0.24);
    const dh = height * (0.38 + Math.random() * 0.24);
    const dx = randomOffset(config.paperShift * 0.8) + width * (0.18 + Math.random() * 0.28);
    const dy = randomOffset(config.paperShift * 0.8) + height * (0.18 + Math.random() * 0.28);

    ctx.save();
    ctx.globalAlpha = clamp(0.18 + config.abstractionLevel / 260, 0.18, 0.44);
    ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }
}

function drawMaskedTintedImage(image, x, y, width, height, fillStyle, alpha = 0.12, options = {}) {
  const offscreen = document.createElement("canvas");
  offscreen.width = Math.max(1, Math.round(width));
  offscreen.height = Math.max(1, Math.round(height));
  const offCtx = offscreen.getContext("2d");
  if (!offCtx) {
    return;
  }

  const scale = Math.min(offscreen.width / image.width, offscreen.height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const offsetX = (offscreen.width - drawWidth) / 2;
  const offsetY = (offscreen.height - drawHeight) / 2;

  offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
  offCtx.globalAlpha = options.imageAlpha ?? 1;
  offCtx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  offCtx.globalCompositeOperation = "source-atop";
  offCtx.globalAlpha = alpha;
  offCtx.fillStyle = fillStyle;
  offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

  ctx.save();
  ctx.globalAlpha = options.outputAlpha ?? 1;
  ctx.drawImage(offscreen, x, y, width, height);
  ctx.restore();
}

function drawImageFragment(img, sx, sy, sw, sh, dx, dy, dw, dh, rotation, alpha, blendMode) {
  ctx.save();
  ctx.translate(dx + dw / 2, dy + dh / 2);
  ctx.rotate(rotation);
  ctx.translate(-dw / 2, -dh / 2);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = blendMode;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  ctx.restore();
}

function pointInSafeZone(x, y, config) {
  const zones = [config.titleSafeZone, config.logSafeZone];
  return zones.some((zone) => x >= zone.x && x <= zone.x + zone.width && y >= zone.y && y <= zone.y + zone.height);
}

function getCompositionAnchor(config, index, totalCount, role = "secondary") {
  const normalized = totalCount <= 1 ? 0.5 : index / Math.max(1, totalCount - 1);
  let xRatio = 0.5;
  let yRatio = 0.5;

  if (config.compositionMode === "diagonalFracture") {
    xRatio = 0.14 + normalized * 0.72 + randomOffset(0.08);
    yRatio = 0.18 + normalized * 0.54 + randomOffset(0.1);
  } else if (config.compositionMode === "verticalCollapse") {
    xRatio = 0.5 + randomOffset(role === "hero" ? 0.1 : 0.16);
    yRatio = 0.16 + normalized * 0.66 + randomOffset(0.08);
  } else if (config.compositionMode === "scatteredArchive") {
    xRatio = 0.14 + Math.random() * 0.72;
    yRatio = 0.18 + Math.random() * 0.6;
  } else if (config.compositionMode === "glitchStrip") {
    xRatio = 0.18 + normalized * 0.62 + randomOffset(0.1);
    yRatio = index % 2 === 0 ? 0.36 + randomOffset(0.08) : 0.62 + randomOffset(0.08);
  } else if (config.compositionMode === "specimenBoard") {
    const cols = 4;
    const col = index % cols;
    const row = Math.floor(index / cols);
    xRatio = 0.18 + col * 0.18 + randomOffset(0.04);
    yRatio = 0.22 + row * 0.16 + randomOffset(0.05);
  }

  const point = {
    x: config.field.x + config.field.width * clamp(xRatio, 0.08, 0.92),
    y: config.field.y + config.field.height * clamp(yRatio, 0.1, 0.9)
  };

  if (pointInSafeZone(point.x, point.y, config)) {
    point.y = clamp(point.y + config.titleSafeZone.height * 0.7, config.field.y + 40, config.field.y + config.field.height - 40);
  }

  return point;
}

function drawBackgroundLayer(config) {
  ctx.fillStyle = config.palette.paper;
  ctx.fillRect(0, 0, config.width, config.height);

  ctx.save();
  ctx.fillStyle = config.palette.paperAlt;
  ctx.fillRect(config.margin * 0.25, config.margin * 0.25, config.width - config.margin * 0.5, config.height - config.margin * 0.5);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = config.palette.line;
  ctx.lineWidth = 1;
  const guideAlpha = clamp(config.params.gridStrength / 160, 0.05, 0.42);
  ctx.globalAlpha = guideAlpha;
  for (let column = 0; column <= config.columns; column += 1) {
    const x = config.field.x + column * (config.field.width / config.columns);
    ctx.beginPath();
    ctx.moveTo(x, config.field.y);
    ctx.lineTo(x, config.field.y + config.field.height);
    ctx.stroke();
  }
  for (let row = 0; row <= config.rows; row += 1) {
    const y = config.field.y + row * (config.field.height / config.rows);
    ctx.beginPath();
    ctx.moveTo(config.field.x, y);
    ctx.lineTo(config.field.x + config.field.width, y);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.strokeStyle = config.palette.line;
  ctx.strokeRect(config.field.x, config.field.y, config.field.width, config.field.height);
  ctx.restore();
}

function drawTextureLayer(config) {
  const textures = assetsState.loaded.textures;
  const selected = sampleArray(textures, clamp(1 + Math.round(config.params.harmony / 90), 1, 2));

  if (!selected.length) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 14; i += 1) {
      const y = config.field.y + i * (config.field.height / 14);
      ctx.fillStyle = i % 2 === 0 ? config.palette.accentSoft : "rgba(255,255,255,0.03)";
      ctx.fillRect(config.field.x, y, config.field.width, config.field.height / 28);
    }
    ctx.restore();
    return;
  }

  let usedOpacity = 0;
  selected.forEach((asset, index) => {
    ctx.save();
    const targetOpacity = clamp(0.05 + index * 0.03 + config.params.blendIntensity / 500, 0.05, 0.15);
    const nextOpacity = Math.min(targetOpacity, Math.max(0, 0.25 - usedOpacity));
    usedOpacity += nextOpacity;
    ctx.globalAlpha = nextOpacity;
    if (index === 0) {
      drawCoverImage(asset.image, 0, 0, config.width, config.height);
    } else {
      const layerWidth = config.width * clamp(0.28 + Math.random() * 0.22, 0.24, 0.56);
      const layerHeight = config.height * clamp(0.18 + Math.random() * 0.22, 0.16, 0.42);
      const x = clamp(config.field.x + randomOffset(config.field.width * 0.28), 0, config.width - layerWidth);
      const y = clamp(config.field.y + randomOffset(config.field.height * 0.28), 0, config.height - layerHeight);
      ctx.translate(x + layerWidth / 2, y + layerHeight / 2);
      ctx.rotate((randomOffset(12 + config.params.distortion * 0.08) * Math.PI) / 180);
      drawCoverImage(asset.image, -layerWidth / 2, -layerHeight / 2, layerWidth, layerHeight);
    }
    ctx.restore();
  });

  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = config.palette.accentSoft;
  ctx.fillRect(0, 0, config.width, config.height);
  ctx.restore();
}

function drawObjectLayer(config) {
  const chosenObjects = sampleArray(assetsState.loaded.images, config.objectCount);
  if (!chosenObjects.length) {
    return;
  }

  const heroAsset = chosenObjects[0];
  const secondaryObjects = chosenObjects.slice(config.heroCount);
  const blendModes = ["source-over", "multiply", "screen", "overlay", "darken"];
  const heroFragmentCount = clamp(12 + Math.round(config.fragmentEnergy / 5) + Math.floor(Math.random() * 6), 12, 30);
  const heroAnchor = getCompositionAnchor(config, 0, 1, "hero");
  const heroRegionWidth = config.field.width * clamp(0.34 + config.archiveDensity / 260 + Math.random() * 0.16, 0.34, 0.62);
  const heroRegionHeight = config.field.height * clamp(0.26 + config.archiveDensity / 280 + Math.random() * 0.16, 0.24, 0.52);
  const heroRegionX = clamp(
    heroAnchor.x - heroRegionWidth / 2,
    config.field.x,
    config.field.x + config.field.width - heroRegionWidth
  );
  const heroRegionY = clamp(
    heroAnchor.y - heroRegionHeight / 2,
    config.field.y + config.titleSafeZone.height * 0.28,
    config.field.y + config.field.height - heroRegionHeight - config.logSafeZone.height * 0.2
  );

  for (let index = 0; index < heroFragmentCount; index += 1) {
    const progress = heroFragmentCount <= 1 ? 0.5 : index / (heroFragmentCount - 1);
    const cropW = heroAsset.image.width * clamp(0.06 + config.fragmentEnergy / 520 + Math.random() * 0.12, 0.06, 0.2);
    const cropH = heroAsset.image.height * clamp(0.06 + config.fragmentEnergy / 500 + Math.random() * 0.14, 0.06, 0.22);
    const sx = Math.random() * Math.max(1, heroAsset.image.width - cropW);
    const sy = Math.random() * Math.max(1, heroAsset.image.height - cropH);
    const stripMode = config.compositionMode === "glitchStrip";
    const boardMode = config.compositionMode === "specimenBoard";
    const baseX =
      config.compositionMode === "diagonalFracture"
        ? heroRegionX + heroRegionWidth * (0.1 + progress * 0.72)
        : config.compositionMode === "verticalCollapse"
          ? heroRegionX + heroRegionWidth * (0.45 + randomOffset(0.18))
          : heroRegionX + heroRegionWidth * (0.12 + Math.random() * 0.76);
    const baseY =
      config.compositionMode === "diagonalFracture"
        ? heroRegionY + heroRegionHeight * (0.12 + progress * 0.62)
        : config.compositionMode === "verticalCollapse"
          ? heroRegionY + heroRegionHeight * (0.06 + progress * 0.82)
          : heroRegionY + heroRegionHeight * (0.08 + Math.random() * 0.8);
    const dw = stripMode
      ? heroRegionWidth * clamp(0.22 + Math.random() * 0.24, 0.22, 0.46)
      : boardMode
        ? heroRegionWidth * clamp(0.12 + Math.random() * 0.06, 0.12, 0.2)
        : heroRegionWidth * clamp(0.12 + Math.random() * 0.18, 0.12, 0.3);
    const dh = stripMode
      ? heroRegionHeight * clamp(0.03 + Math.random() * 0.06, 0.03, 0.09)
      : boardMode
        ? heroRegionHeight * clamp(0.08 + Math.random() * 0.06, 0.08, 0.16)
        : heroRegionHeight * clamp(0.06 + Math.random() * 0.16, 0.06, 0.2);
    const scatterRange = heroRegionWidth * clamp(0.06 + (100 - config.compositionDiscipline) / 220, 0.06, 0.34);
    const dx = clamp(baseX + randomOffset(scatterRange), config.field.x - dw * 0.1, config.field.x + config.field.width - dw + dw * 0.1);
    const dy = clamp(baseY + randomOffset(heroRegionHeight * 0.18), config.field.y, config.field.y + config.field.height - dh);
    const rotation = ((config.fragmentEnergy * 0.22 + config.params.distortion * 0.12 + (stripMode ? 4 : 0)) * (Math.random() - 0.5) * Math.PI) / 180;
    const alpha = clamp(0.62 + config.compositionDiscipline / 320 + Math.random() * 0.18, 0.62, 0.92);
    const blendMode = blendModes[Math.floor(Math.random() * blendModes.length)];

    drawImageFragment(
      heroAsset.image,
      sx,
      sy,
      cropW,
      cropH,
      dx,
      dy,
      dw * (0.84 + Math.random() * 0.34),
      dh * (0.84 + Math.random() * 0.42),
      rotation,
      alpha,
      blendMode
    );

    if (Math.random() < clamp(0.12 + config.paletteIntensity / 220, 0.12, 0.44)) {
      drawMaskedTintedImage(
        heroAsset.image,
        dx,
        dy,
        dw,
        dh,
        config.palette.swatches[index % config.colorToneCount],
        0.08,
        { outputAlpha: 0.12 }
      );
    }
  }

  secondaryObjects.forEach((asset, index) => {
    const fragmentCount = clamp(3 + Math.round(config.archiveDensity / 30) + Math.floor(Math.random() * 3), 3, 8);
    for (let fragmentIndex = 0; fragmentIndex < fragmentCount; fragmentIndex += 1) {
      const anchor = getCompositionAnchor(config, index + fragmentIndex, secondaryObjects.length + fragmentCount, "secondary");
      const cropW = asset.image.width * clamp(0.06 + Math.random() * 0.12, 0.06, 0.18);
      const cropH = asset.image.height * clamp(0.06 + Math.random() * 0.12, 0.06, 0.2);
      const sx = Math.random() * Math.max(1, asset.image.width - cropW);
      const sy = Math.random() * Math.max(1, asset.image.height - cropH);
      const dw = clamp(config.field.width * (0.06 + Math.random() * 0.1), 36, config.field.width * 0.16);
      const dh = clamp(config.field.height * (0.04 + Math.random() * 0.1), 24, config.field.height * 0.14);
      const dx = clamp(anchor.x - dw / 2 + randomOffset(config.fragmentScatterRange * 0.06), config.field.x, config.field.x + config.field.width - dw);
      const dy = clamp(anchor.y - dh / 2 + randomOffset(config.fragmentScatterRange * 0.06), config.field.y + config.titleSafeZone.height * 0.1, config.field.y + config.field.height - dh - config.logSafeZone.height * 0.1);
      const rotation = ((config.fragmentEnergy * 0.28 + config.params.fragmentLevel * 0.12) * (Math.random() - 0.5) * Math.PI) / 180;
      const alpha = clamp(0.25 + Math.random() * 0.3, 0.25, 0.55);
      const blendMode = blendModes[Math.floor(Math.random() * blendModes.length)];
      drawImageFragment(asset.image, sx, sy, cropW, cropH, dx, dy, dw * (0.76 + Math.random() * 0.9), dh * (0.7 + Math.random() * 1.1), rotation, alpha, blendMode);

      if (Math.random() < 0.22) {
        drawMaskedTintedImage(
          asset.image,
          dx,
          dy,
          dw,
          dh,
          config.palette.swatches[(index + fragmentIndex) % config.colorToneCount],
          0.1,
          { outputAlpha: 0.14 }
        );
      }
    }
  });
}

function drawPatternLayer(config) {
  const patternAssets = assetsState.loaded.patterns;
  if (patternAssets.length) {
    const fullBleedCount = config.compositionDiscipline > 42 && Math.random() < 0.72 ? 1 : 0;
    const quiltCount = config.archiveDensity > 44 && Math.random() < 0.58 ? 1 : 0;
    const selectedPatterns = sampleArray(patternAssets, fullBleedCount + quiltCount);

    if (!selectedPatterns.length) {
      return;
    }

    const patternPlan = [];
    if (fullBleedCount && selectedPatterns[0]) {
      patternPlan.push({ asset: selectedPatterns[0], kind: "full" });
    }
    if (quiltCount && selectedPatterns[fullBleedCount]) {
      patternPlan.push({ asset: selectedPatterns[fullBleedCount], kind: "quilt" });
    }

    patternPlan.forEach(({ asset, kind }, index) => {
      ctx.save();
      const isFullBleed = kind === "full";
      const tileScale = isFullBleed
        ? clamp(1.7 + Math.random() * 2.8, 1.7, 4.8)
        : clamp(0.3 + Math.random() * 0.42, 0.28, 0.72);
      const patternCanvas = document.createElement("canvas");
      patternCanvas.width = Math.max(16, Math.round(asset.image.width * tileScale));
      patternCanvas.height = Math.max(16, Math.round(asset.image.height * tileScale));
      const patternCtx = patternCanvas.getContext("2d");
      if (patternCtx) {
        patternCtx.drawImage(asset.image, 0, 0, patternCanvas.width, patternCanvas.height);
      }

      const repeatPattern = ctx.createPattern(patternCanvas, "repeat");
      if (repeatPattern) {
        ctx.globalAlpha = isFullBleed
          ? clamp(0.025 + config.compositionDiscipline / 900, 0.025, 0.09)
          : clamp(0.06 + config.archiveDensity / 700, 0.06, 0.14);
        ctx.fillStyle = repeatPattern;
        if (isFullBleed) {
          ctx.fillRect(0, 0, config.width, config.height);
        } else {
          const quiltWidth = config.field.width * clamp(0.16 + Math.random() * 0.14, 0.14, 0.34);
          const quiltHeight = config.field.height * clamp(0.12 + Math.random() * 0.16, 0.1, 0.28);
          const x = clamp(
            config.field.x + Math.random() * config.field.width - quiltWidth / 2,
            config.field.x - quiltWidth * 0.1,
            config.field.x + config.field.width - quiltWidth + quiltWidth * 0.1
          );
          const y = clamp(
            config.field.y + Math.random() * config.field.height - quiltHeight / 2,
            config.field.y - quiltHeight * 0.1,
            config.field.y + config.field.height - quiltHeight + quiltHeight * 0.1
          );
          ctx.fillRect(x, y, quiltWidth, quiltHeight);
        }
      }
      ctx.restore();
    });
    return;
  }

  ctx.save();
  const stripeCount = clamp(6 + Math.round(config.params.gridStrength / 12), 8, 18);
  ctx.globalAlpha = clamp(config.params.gridStrength / 260, 0.08, 0.24);
  for (let i = 0; i < stripeCount; i += 1) {
    const y = config.field.y + i * (config.field.height / stripeCount);
    ctx.fillStyle = i % 2 === 0 ? config.palette.line : config.palette.accentSoft;
    ctx.fillRect(config.field.x, y, config.field.width, 2);
  }
  ctx.restore();

  if (config.params.novelty > 56) {
    ctx.save();
    ctx.strokeStyle = config.palette.contrast;
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i += 1) {
      const size = 120 + i * 34;
      ctx.strokeRect(
        config.field.x + randomOffset(config.drift * 0.4),
        config.field.y + randomOffset(config.drift * 0.4),
        clamp(size + randomOffset(30), 80, config.field.width),
        clamp(size * 1.4 + randomOffset(40), 110, config.field.height)
      );
    }
    ctx.restore();
  }
}

function drawNoiseLayer(config) {
  const noiseAssets = assetsState.loaded.noise;
  if (noiseAssets.length) {
    sampleArray(noiseAssets, clamp(1 + Math.round(config.fragmentEnergy / 80), 1, 2)).forEach((asset) => {
      ctx.save();
      ctx.globalAlpha = clamp(config.fragmentEnergy / 480, 0.06, 0.16);
      drawCoverImage(asset.image, 0, 0, config.width, config.height);
      ctx.restore();
    });
    return;
  }

  const slices = clamp(2 + Math.round(config.params.noiseLevel / 28), 2, 7);
  for (let i = 0; i < slices; i += 1) {
    const sliceHeight = 8 + Math.random() * 28;
    const sourceY = Math.random() * (config.height - sliceHeight);
    const shift = randomOffset(config.drift * 1.3 + config.paperShift * 0.8);
    ctx.save();
    ctx.globalAlpha = clamp(0.08 + config.params.noiseLevel / 420, 0.08, 0.18);
    ctx.drawImage(elements.canvas, 0, sourceY, config.width, sliceHeight, shift, sourceY + randomOffset(8), config.width, sliceHeight);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = clamp(config.params.noiseLevel / 420, 0.03, 0.1);
  for (let i = 0; i < 120; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? config.palette.white : config.palette.contrast;
    ctx.fillRect(Math.random() * config.width, Math.random() * config.height, 1, 1);
  }
  ctx.restore();
}

function drawVectorLayer(config) {
  if (config.vectorCountResolved <= 0) {
    return;
  }

  const shapeCount = clamp(Math.round(config.vectorCountResolved / 5), 1, 14);
  const baseScale = clamp(config.vectorScaleResolved, 16, 120);
  const energy = clamp(config.vectorEnergyResolved, 0, 100);
  const opacity = clamp(config.vectorOpacityResolved / 100, 0.08, 0.38);
  const shapeModes = ["rect", "circle", "line", "ring"];

  for (let index = 0; index < shapeCount; index += 1) {
    const mode = shapeModes[Math.floor(Math.random() * shapeModes.length)];
    const anchor = getCompositionAnchor(config, index, shapeCount, "secondary");
    const size = clamp(
      (config.field.width * 0.06 + Math.random() * config.field.width * 0.18) * (baseScale / 40),
      42,
      config.field.width * 0.46
    );
    const width = size;
    const height = clamp(size * (0.42 + Math.random() * 0.9), 28, config.field.height * 0.42);
    const rotation = ((randomOffset(energy * 0.6 + config.params.distortion * 0.2)) * Math.PI) / 180;
    const x = clamp(anchor.x + randomOffset(config.field.width * 0.12), config.field.x - width * 0.2, config.field.x + config.field.width - width * 0.8);
    const y = clamp(anchor.y + randomOffset(config.field.height * 0.12), config.field.y - height * 0.2, config.field.y + config.field.height - height * 0.8);
    const strokeColor = index % 2 === 0 ? config.palette.contrast : config.palette.accent;
    const fillColor = index % 2 === 0 ? config.palette.accentSoft : config.palette.line;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineWidth = 1 + Math.random() * 2.4;

    if (mode === "rect") {
      if (Math.random() > 0.5) {
        ctx.fillRect(-width / 2, -height / 2, width, height);
      }
      ctx.strokeRect(-width / 2, -height / 2, width, height);
    }

    if (mode === "circle") {
      ctx.beginPath();
      ctx.arc(0, 0, width * 0.28, 0, Math.PI * 2);
      if (Math.random() > 0.45) {
        ctx.fill();
      }
      ctx.stroke();
    }

    if (mode === "ring") {
      ctx.beginPath();
      ctx.arc(0, 0, width * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(randomOffset(width * 0.08), randomOffset(height * 0.08), width * 0.14, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (mode === "line") {
      ctx.beginPath();
      ctx.moveTo(-width / 2, 0);
      ctx.lineTo(width / 2, 0);
      ctx.stroke();
      if (Math.random() > 0.55) {
        ctx.beginPath();
        ctx.moveTo(0, -height / 2);
        ctx.lineTo(0, height / 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

function drawTypeLayer(config) {
  const typeAssets = assetsState.loaded.type;
  const selected = sampleArray(typeAssets, Math.random() < 0.5 ? 0 : 1);

  if (selected.length) {
    const asset = selected[0];
    const width = config.field.width * clamp(0.1 + config.archiveDensity / 500, 0.1, 0.18);
    const height = width * (asset.image.height / asset.image.width);
    const x = config.field.x + (Math.random() > 0.5 ? 18 : config.field.width - width - 18);
    const y = config.field.y + 18 + Math.random() * 42;
    ctx.save();
    ctx.globalAlpha = 0.18;
    drawContainedImage(asset.image, x, y, width, height);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = 0.46;
  ctx.strokeStyle = config.palette.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(config.field.x, config.field.y, config.field.width, config.field.height);
  ctx.strokeRect(config.field.x + 16, config.field.y + 16, config.field.width - 32, config.field.height - 32);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.strokeStyle = config.palette.line;
  const markerSize = 18;
  [
    [config.field.x, config.field.y],
    [config.field.x + config.field.width, config.field.y],
    [config.field.x, config.field.y + config.field.height],
    [config.field.x + config.field.width, config.field.y + config.field.height]
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.moveTo(x - markerSize, y);
    ctx.lineTo(x + markerSize, y);
    ctx.moveTo(x, y - markerSize);
    ctx.lineTo(x, y + markerSize);
    ctx.stroke();
  });
  ctx.restore();
}

async function generatePoster() {
  if (!appState.stats) {
    return;
  }

  appState.posterGenerating = true;
  elements.exportBtn.disabled = true;

  try {
    await loadAssets();
    const config = derivePosterConfig();

    ctx.clearRect(0, 0, config.width, config.height);
    drawBackgroundLayer(config);
    drawTextureLayer(config);
    drawObjectLayer(config);
    drawPatternLayer(config);
    drawNoiseLayer(config);
    drawVectorLayer(config);
    applyPosterEffects(config);
    drawTypeLayer(config);

    appState.posterGenerated = true;
    elements.exportBtn.disabled = false;
  } finally {
    appState.posterGenerating = false;
  }
}

function randomOffset(amount) {
  return (Math.random() - 0.5) * amount;
}

function exportPoster() {
  const link = document.createElement("a");
  link.href = elements.canvas.toDataURL("image/png");
  link.download = "디자이너-수사관-포스터.png";
  link.click();
}

function restartGame() {
  document.body.classList.remove("crt-burst");
  resetCreationState();
  renderCharacterSheet();
  renderEncounter();
  updateActionButtons();
  startIdleDicePreview();
}

function triggerCrtGlitch(withBurst = false) {
  document.body.classList.remove("crt-glitch");
  void document.body.offsetWidth;
  document.body.classList.add("crt-glitch");

  window.clearTimeout(glitchLoopId);
  glitchLoopId = window.setTimeout(() => {
    document.body.classList.remove("crt-glitch");
  }, 320);

  if (withBurst) {
    document.body.classList.add("crt-burst");
    window.clearTimeout(burstLoopId);
    burstLoopId = window.setTimeout(() => {
      document.body.classList.remove("crt-burst");
    }, 900);
  }
}

function scheduleAmbientGlitch() {
  const nextDelay = 1800 + Math.random() * 4200;
  window.setTimeout(() => {
    triggerCrtGlitch(Math.random() > 0.72);
    scheduleAmbientGlitch();
  }, nextDelay);
}

elements.startBtn.addEventListener("click", createDesigner);
elements.adminBtn.addEventListener("click", simulateAdminRun);
elements.autoAssignBtn.addEventListener("click", autoAssignBalancedStats);
elements.rollBtn.addEventListener("click", runEncounter);
elements.nextBtn.addEventListener("click", advanceEncounter);
elements.restartBtn.addEventListener("click", () => {
  if (appState.phase === "admin") {
    restartGame();
    return;
  }
  startCreationRoll();
});
elements.exportBtn.addEventListener("click", exportPoster);

resetCreationState();
renderCharacterSheet();
renderEncounter();
updateActionButtons();
startIdleDicePreview();
scheduleAmbientGlitch();
loadAssets();
