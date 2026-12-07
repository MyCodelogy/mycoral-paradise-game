import { getChoicesForSpecimen, SPECIMEN_DEFS } from '../data/mycology';
import { GameStateSnapshot, MorphologyId, WorldSpecimenState } from '../types';
import { drawMorphologyFrame } from './MicroscopeCanvas';

export interface OverlayCallbacks {
  onStart(): void;
  onRestart(): void;
  onToggleLens(): void;
  onToggleJournal(): void;
  onToggleMute(): boolean;
  onInteract(): void;
  onAnswerInspection(answer: string): void;
  onCloseInspection(): void;
  onCloseJournal(): void;
}

export class OverlayUI {
  private root: HTMLElement;
  private cb: OverlayCallbacks;
  private journalTab: 'mycoral' | 'spore' = 'mycoral';
  private activeScopeCanvas: HTMLCanvasElement | null = null;
  private activeScopeMorph: MorphologyId | null = null;
  private stickerCanvases: Array<{ canvas: HTMLCanvasElement; id: MorphologyId }> = [];
  private toastMsg = '';
  private toastType: 'info' | 'crab' | 'success' = 'info';
  private toastTimer = 0;
  private lastScreen = '';
  private lastModalKey = '';
  private newlyUnlockedId: MorphologyId | null = null;

  // Dynamic HUD element refs so we don't thrash DOM every frame
  private hudPhaseEl: HTMLElement | null = null;
  private hudMycoralEl: HTMLElement | null = null;
  private hudSporeEl: HTMLElement | null = null;
  private hudObjectiveEl: HTMLElement | null = null;
  private hudWeatherEl: HTMLElement | null = null;
  private hudLensBtn: HTMLElement | null = null;
  private hudPromptEl: HTMLElement | null = null;
  private hudCompassEl: HTMLElement | null = null;
  private hudCrosshairEl: HTMLElement | null = null;
  private hudToastEl: HTMLElement | null = null;

  constructor(root: HTMLElement, callbacks: OverlayCallbacks) {
    this.root = root;
    this.cb = callbacks;
  }

  public showToast(msg: string, type: 'info' | 'crab' | 'success' = 'info', duration = 3.6): void {
    this.toastMsg = msg;
    this.toastType = type;
    this.toastTimer = duration;
  }

  public markNewSticker(id: MorphologyId): void {
    this.newlyUnlockedId = id;
  }

  public sync(
    state: GameStateSnapshot,
    unlockedIds: Set<MorphologyId>,
    inspectingSpec: WorldSpecimenState | null,
    promptInfo: { text: string; lockedRain: boolean; targetReady: boolean } | null,
    compassText: string,
    isMuted: boolean,
    dt: number,
    animTime: number
  ): void {
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
    }

    const modalKey = `${state.screen}|${state.journalOpen ? this.journalTab : ''}|${inspectingSpec ? inspectingSpec.uid + ':' + inspectingSpec.questionIndex : ''}`;

    if (modalKey !== this.lastModalKey || state.screen !== this.lastScreen) {
      this.lastModalKey = modalKey;
      this.lastScreen = state.screen;
      this.renderStructure(state, unlockedIds, inspectingSpec, isMuted);
    }

    // Update live HUD values without rebuilding DOM
    if (state.screen === 'playing') {
      if (this.hudPhaseEl) {
        this.hudPhaseEl.textContent =
          state.phase === 1
            ? 'Phase 1: Snorkel Reef'
            : state.phase === 2
              ? 'Phase 2: Jungle Spores'
              : 'Phase 3: Escape Balloon!';
      }
      if (this.hudMycoralEl) {
        this.hudMycoralEl.textContent = `Mycoral ${state.mycoralFound}/${state.mycoralTotal}`;
        this.hudMycoralEl.classList.toggle('done', state.mycoralFound >= state.mycoralTotal);
      }
      if (this.hudSporeEl) {
        this.hudSporeEl.textContent = `Spores ${state.sporesFound}/${state.sporesRequired}`;
        this.hudSporeEl.classList.toggle('done', state.sporesFound >= state.sporesRequired);
      }
      if (this.hudObjectiveEl) {
        if (state.phase === 1) {
          this.hudObjectiveEl.innerHTML =
            'Swim into the <strong>turquoise lagoon</strong> &amp; inspect <strong>4 Mycoral</strong> with your lens';
        } else if (state.phase === 2) {
          this.hudObjectiveEl.innerHTML =
            'Explore the <strong>jungle &amp; bluffs</strong> to identify <strong>8 fungal spores</strong> (Rain reveals hidden ones!)';
        } else {
          this.hudObjectiveEl.innerHTML =
            '<strong>Balloon Unlocked!</strong> Head to the <strong>purple mushroom balloon</strong> on the cliffside pad!';
        }
      }
      if (this.hudWeatherEl) {
        this.hudWeatherEl.classList.toggle('rain', state.rainActive);
        this.hudWeatherEl.textContent = state.rainActive
          ? `Tropical Rain Shower (${Math.ceil(state.rainCountdown)}s) — Hidden spores sprouted!`
          : `Sunny Cove (Next rain in ${Math.ceil(state.rainCountdown)}s)`;
      }
      if (this.hudLensBtn) {
        this.hudLensBtn.classList.toggle('active', state.lensActive);
      }
      if (this.hudCrosshairEl) {
        this.hudCrosshairEl.classList.toggle('locked', Boolean(promptInfo?.targetReady));
      }
      if (this.hudPromptEl) {
        if (promptInfo && !inspectingSpec && !state.journalOpen) {
          this.hudPromptEl.style.display = 'block';
          this.hudPromptEl.textContent = promptInfo.text;
          this.hudPromptEl.classList.toggle('locked-rain', promptInfo.lockedRain);
        } else {
          this.hudPromptEl.style.display = 'none';
        }
      }
      if (this.hudCompassEl) {
        this.hudCompassEl.textContent = compassText;
      }
      if (this.hudToastEl) {
        if (this.toastTimer > 0 && this.toastMsg) {
          this.hudToastEl.style.display = 'block';
          this.hudToastEl.textContent = this.toastMsg;
          this.hudToastEl.className = `toast-banner ${this.toastType}`;
        } else {
          this.hudToastEl.style.display = 'none';
        }
      }
    }

    // Animate Microscope canvas & Sticker Book canvases
    if (this.activeScopeCanvas && this.activeScopeMorph) {
      const ctx = this.activeScopeCanvas.getContext('2d');
      if (ctx) {
        drawMorphologyFrame(
          ctx,
          this.activeScopeMorph,
          this.activeScopeCanvas.width,
          this.activeScopeCanvas.height,
          animTime
        );
      }
    }
    for (const item of this.stickerCanvases) {
      const ctx = item.canvas.getContext('2d');
      if (ctx) {
        drawMorphologyFrame(ctx, item.id, item.canvas.width, item.canvas.height, animTime);
      }
    }
  }

  private renderStructure(
    state: GameStateSnapshot,
    unlockedIds: Set<MorphologyId>,
    inspectingSpec: WorldSpecimenState | null,
    isMuted: boolean
  ): void {
    this.root.innerHTML = '';
    this.activeScopeCanvas = null;
    this.activeScopeMorph = null;
    this.stickerCanvases = [];
    this.hudPhaseEl = null;
    this.hudMycoralEl = null;
    this.hudSporeEl = null;
    this.hudObjectiveEl = null;
    this.hudWeatherEl = null;
    this.hudLensBtn = null;
    this.hudPromptEl = null;
    this.hudCompassEl = null;
    this.hudCrosshairEl = null;
    this.hudToastEl = null;

    if (state.screen === 'title') {
      const wrap = document.createElement('div');
      wrap.className = 'title-overlay';
      wrap.innerHTML = `
        <div class="title-panel">
          <div class="title-badge">3D Medical Mycology Escape</div>
          <h1 class="title-heading">Mycoral <span>Paradise</span></h1>
          <p class="title-sub">
            Snorkel the bioluminescent turquoise reef and trek the lush cove jungle to classify disguised fungal morphologies, fill your Field Journal, and launch the giant mushroom hot-air balloon!
          </p>
          <div class="title-steps">
            <div class="step-pill"><strong>1. Snorkel Reef</strong>Spot 4 Mycoral hyphae disguised among sea fans</div>
            <div class="step-pill"><strong>2. Jungle Spores</strong>Hunt spores in foliage &amp; tropical rain showers</div>
            <div class="step-pill"><strong>3. Balloon Escape</strong>Inspect with your lens &amp; dodge cheeky crabs</div>
          </div>
          <button id="start-btn" class="btn-primary">Play Game</button>
          <div class="title-controls-note">
            WASD Move &bull; Space/Shift Swim Up/Down &bull; Mouse Look &bull; E / Click Inspect &bull; F Lens &bull; J Journal
          </div>
        </div>
      `;
      this.root.appendChild(wrap);
      wrap.querySelector('#start-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onStart();
      });
      return;
    }

    if (state.screen === 'gameover') {
      const mins = Math.floor(state.elapsedSeconds / 60);
      const secs = Math.floor(state.elapsedSeconds % 60);
      const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;
      const wrap = document.createElement('div');
      wrap.className = 'modal-backdrop';
      wrap.innerHTML = `
        <div class="victory-panel">
          <div class="title-badge">Island Escape Complete!</div>
          <h2 class="title-heading" style="font-size:38px">Skyward <span>Mycologist!</span></h2>
          <p class="title-sub" style="margin-bottom:10px">
            Your giant bioluminescent mushroom balloon has lifted off above the sun-bleached coastal bluffs! Every hypha and fungal spore is safely logged in your Field Journal.
          </p>
          <div class="victory-stats">
            <div class="stat-box"><div class="val">${state.score}</div><div class="lbl">Field Score</div></div>
            <div class="stat-box"><div class="val">${unlockedIds.size}/${SPECIMEN_DEFS.length}</div><div class="lbl">Stickers Logged</div></div>
            <div class="stat-box"><div class="val">${timeStr}</div><div class="lbl">Escape Time</div></div>
          </div>
          <button id="restart-btn" class="btn-primary">Explore Cove Again</button>
        </div>
      `;
      this.root.appendChild(wrap);
      wrap.querySelector('#restart-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onRestart();
      });
      return;
    }

    // Playing HUD
    const top = document.createElement('div');
    top.className = 'hud-top';
    top.innerHTML = `
      <div class="hud-card hud-progress">
        <div class="hud-phase-title" id="hud-phase">Phase 1: Snorkel Reef</div>
        <div class="hud-counters">
          <span class="hud-counter-badge" id="hud-mycoral">Mycoral 0/4</span>
          <span class="hud-counter-badge" id="hud-spores">Spores 0/8</span>
        </div>
      </div>
      <div class="hud-center-banner">
        <div class="objective-pill" id="hud-obj">Swim into the lagoon &amp; inspect Mycoral</div>
        <div><span class="weather-chip" id="hud-weather">Sunny Cove</span></div>
      </div>
      <div class="hud-actions">
        <button class="hud-btn" id="btn-lens">Lens (F)</button>
        <button class="hud-btn" id="btn-journal">Journal (J)</button>
        <button class="hud-btn" id="btn-mute">${isMuted ? 'Sound Off' : 'Sound On'}</button>
      </div>
    `;
    this.root.appendChild(top);

    this.hudPhaseEl = top.querySelector('#hud-phase');
    this.hudMycoralEl = top.querySelector('#hud-mycoral');
    this.hudSporeEl = top.querySelector('#hud-spores');
    this.hudObjectiveEl = top.querySelector('#hud-obj');
    this.hudWeatherEl = top.querySelector('#hud-weather');
    this.hudLensBtn = top.querySelector('#btn-lens');

    top.querySelector('#btn-lens')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleLens();
    });
    top.querySelector('#btn-journal')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleJournal();
    });
    const muteBtn = top.querySelector('#btn-mute');
    muteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const m = this.cb.onToggleMute();
      if (muteBtn) muteBtn.textContent = m ? 'Sound Off' : 'Sound On';
    });

    const toast = document.createElement('div');
    toast.className = 'toast-banner';
    toast.style.display = 'none';
    this.root.appendChild(toast);
    this.hudToastEl = toast;

    const crosshair = document.createElement('div');
    crosshair.className = 'crosshair';
    this.root.appendChild(crosshair);
    this.hudCrosshairEl = crosshair;

    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';
    bottom.innerHTML = `
      <div class="interact-prompt" id="hud-prompt" style="display:none"></div>
      <div class="compass-strip" id="hud-compass">Scanning cove...</div>
    `;
    this.root.appendChild(bottom);
    this.hudPromptEl = bottom.querySelector('#hud-prompt');
    this.hudCompassEl = bottom.querySelector('#hud-compass');
    this.hudPromptEl?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onInteract();
    });

    // Inspection Microscope Modal
    if (inspectingSpec) {
      const def = inspectingSpec.def;
      const q = def.questions[inspectingSpec.questionIndex % def.questions.length];
      const choices = getChoicesForSpecimen(def, inspectingSpec.stolenByCrabCount + inspectingSpec.questionIndex * 7);

      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="inspect-panel">
          <div class="scope-frame">
            <div class="scope-ring"><canvas id="scope-canvas" width="210" height="210"></canvas></div>
            <div class="scope-caption">400x Bioluminescent Lens View</div>
          </div>
          <div class="quiz-col">
            <span class="quiz-tag">${def.kind === 'mycoral' ? 'Reef Mycoral Morphology' : 'Jungle Spore Morphology'}</span>
            <h2 class="quiz-question">${q.prompt}</h2>
            <p class="quiz-hint"><strong>Lens Clue:</strong> ${def.microHint}</p>
            <div class="quiz-options">
              ${choices
                .map(
                  (c) =>
                    `<button class="quiz-option-btn" data-ans="${c}">${c}</button>`
                )
                .join('')}
            </div>
            <div class="quiz-close-row">
              <button class="btn-secondary" id="close-inspect">Step Back (Esc)</button>
            </div>
          </div>
        </div>
      `;
      this.root.appendChild(modal);

      this.activeScopeCanvas = modal.querySelector('#scope-canvas');
      this.activeScopeMorph = def.id;

      modal.querySelectorAll('.quiz-option-btn').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const ans = (btn as HTMLElement).dataset.ans || '';
          this.cb.onAnswerInspection(ans);
        });
      });
      modal.querySelector('#close-inspect')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onCloseInspection();
      });
      return;
    }

    // Field Journal Sticker Book Modal
    if (state.journalOpen) {
      const filtered = SPECIMEN_DEFS.filter((d) => d.kind === this.journalTab);
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="journal-book">
          <div class="journal-header">
            <h2 class="journal-title">Field Journal Sticker Book (${unlockedIds.size}/${SPECIMEN_DEFS.length})</h2>
            <div class="journal-tabs">
              <button class="journal-tab ${this.journalTab === 'mycoral' ? 'active' : ''}" data-tab="mycoral">Reef Mycoral (4)</button>
              <button class="journal-tab ${this.journalTab === 'spore' ? 'active' : ''}" data-tab="spore">Jungle Spores (10)</button>
            </div>
            <button class="btn-secondary" id="close-journal">Close (J)</button>
          </div>
          <div class="journal-grid" id="journal-grid"></div>
        </div>
      `;
      this.root.appendChild(modal);

      const grid = modal.querySelector('#journal-grid')!;
      for (const def of filtered) {
        const isUnlocked = unlockedIds.has(def.id);
        const card = document.createElement('div');
        card.className = `sticker-card ${isUnlocked ? 'unlocked' : ''} ${this.newlyUnlockedId === def.id ? 'new-pop' : ''}`;
        card.innerHTML = `
          <div class="sticker-thumb ${isUnlocked ? '' : 'locked'}">
            <canvas width="78" height="78"></canvas>
          </div>
          <div class="sticker-name">${isUnlocked ? def.name : '??? Undiscovered'}</div>
          <div class="sticker-note">${isUnlocked ? def.summary : def.requiresRain ? 'Sprouts during tropical rain showers.' : 'Inspect with your Magnifying Lens.'}</div>
        `;
        const canvas = card.querySelector('canvas') as HTMLCanvasElement;
        this.stickerCanvases.push({ canvas, id: def.id });
        grid.appendChild(card);
      }

      modal.querySelectorAll('.journal-tab').forEach((tabBtn) => {
        tabBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.journalTab = (tabBtn as HTMLElement).dataset.tab === 'spore' ? 'spore' : 'mycoral';
          this.lastModalKey = '';
          this.renderStructure(state, unlockedIds, inspectingSpec, isMuted);
        });
      });
      modal.querySelector('#close-journal')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onCloseJournal();
      });
    }
  }
}
