import React from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHAPTERS } from '../data/stages';
import {
  EYE_COLORS,
  FACE_PRESETS,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  SHIRT_COLORS,
  SHOE_COLORS,
  SKIN_TONES,
  TROUSER_COLORS,
} from '../data/customization';
import { useGameStore } from '../systems/useGameStore';
import { audio } from '../systems/AudioManager';

function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function LoadingOverlay() {
  const chapterIndex = useGameStore((s) => s.chapterIndex);
  const ch = CHAPTERS[chapterIndex] ?? CHAPTERS[0];
  return (
    <div className="loading-overlay">
      <div className="loading-kicker">{ch.code}</div>
      <h2 className="loading-title">{ch.title}</h2>
      <div className="loading-bar"><div className="loading-bar-fill" /></div>
      <p className="loading-sub">{ch.location} · Preparing scene & lighting</p>
    </div>
  );
}

export function ConfirmDialog() {
  const action = useGameStore((s) => s.confirmAction);
  const setConfirm = useGameStore((s) => s.setConfirmAction);
  const restart = useGameStore((s) => s.restartCurrentChapter);
  const setScreen = useGameStore((s) => s.setScreen);
  if (!action) return null;

  const confirm = () => {
    audio.uiClick();
    const type = action.type;
    setConfirm(null);
    if (type === 'restart') restart();
    else if (type === 'quit') setScreen('menu');
  };

  return (
    <div className="confirm-backdrop">
      <div className="confirm-card">
        <h3>{action.title}</h3>
        <p>{action.body}</p>
        <div className="confirm-actions">
          <button className="btn-frame" onClick={() => setConfirm(null)}>CANCEL</button>
          <button className="btn-gold-bevel" onClick={confirm}>CONFIRM</button>
        </div>
      </div>
    </div>
  );
}

export function MainMenu() {
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewCampaign = useGameStore((s) => s.startNewCampaign);

  return (
    <div className="overlay menu-overlay">
      <div className="menu-left">
        <div className="eyebrow">VANTAGE GLOBAL HOLDINGS · FLOOR 42</div>
        <h1 className="game-title">
          THE INTERVIEW<br />
          <span>FROM HELL.</span>
        </h1>
        <p className="tagline">
          A realistic corporate interview simulator. Five chapters. Three evaluators. Every word, pause, and glance is remembered.
        </p>
        <div className="menu-buttons">
          <button
            className="btn-gold-bevel btn-start"
            onClick={() => { audio.startAmbience(); audio.uiClick(); startNewCampaign(); }}
          >
            START
          </button>
          <button className="btn-frame" onClick={() => { audio.uiClick(); setScreen('chapters'); }}>
            CHAPTER SELECT
          </button>
          <button className="btn-frame" onClick={() => { audio.uiClick(); setScreen('customize'); }}>
            CANDIDATE APPEARANCE
          </button>
          <button className="btn-frame" onClick={() => { audio.uiClick(); setScreen('settings'); }}>
            SETTINGS
          </button>
        </div>
        <div className="menu-foot">EDITION 2.0 · SIMULATION BUILD</div>
      </div>
    </div>
  );
}

export function CustomizePanel() {
  const custom = useGameStore((s) => s.customization);
  const update = useGameStore((s) => s.updateCustomization);
  const reset = useGameStore((s) => s.resetCustomization);
  const goBack = useGameStore((s) => s.goBack);
  const startNewCampaign = useGameStore((s) => s.startNewCampaign);

  const Swatches = ({ label, list, value, field }) => (
    <div className="cust-group">
      <label>{label}</label>
      <div className="swatches">
        {list.map((item) => (
          <button
            key={item.id}
            title={item.label}
            className={`swatch ${value === item.id ? 'active' : ''}`}
            style={{ background: item.color }}
            onClick={() => { audio.uiClick(); update({ [field]: item.id }); }}
          />
        ))}
      </div>
    </div>
  );

  const Pills = ({ label, list, value, field }) => (
    <div className="cust-group">
      <label>{label}</label>
      <div className="pills">
        {list.map((item) => (
          <button
            key={item.id}
            className={`pill ${value === item.id ? 'active' : ''}`}
            onClick={() => { audio.uiClick(); update({ [field]: item.id }); }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="overlay customize-overlay">
      <div className="cust-panel">
        <div className="panel-head">
          <button className="back-btn" onClick={() => { audio.uiClick(); goBack(); }}>
            <ArrowLeft size={14} /> BACK
          </button>
          <span className="gold-pill">LIVE PREVIEW</span>
        </div>
        <h2 className="panel-title">CANDIDATE</h2>
        <p className="panel-sub">Appearance updates live and persists across all chapters.</p>

        <Pills label="Face Preset" list={FACE_PRESETS} value={custom.facePreset} field="facePreset" />
        <Swatches label="Skin Tone" list={SKIN_TONES} value={custom.skinTone} field="skinTone" />
        <Swatches label="Eye Color" list={EYE_COLORS} value={custom.eyeColor} field="eyeColor" />
        <Pills label="Hair Style" list={HAIR_STYLES} value={custom.hairStyle} field="hairStyle" />
        <Swatches label="Hair Color" list={HAIR_COLORS} value={custom.hairColor} field="hairColor" />
        <Pills label="Facial Hair" list={FACIAL_HAIR} value={custom.facialHair} field="facialHair" />
        <Swatches label="Formal Shirt" list={SHIRT_COLORS} value={custom.shirtColor} field="shirtColor" />
        <Swatches label="Trousers" list={TROUSER_COLORS} value={custom.trouserColor} field="trouserColor" />
        <Swatches label="Shoes" list={SHOE_COLORS} value={custom.shoeColor} field="shoeColor" />

        <div className="cust-toggles">
          <button className={`pred-check ${custom.glasses ? 'active' : ''}`} onClick={() => { audio.uiClick(); update({ glasses: !custom.glasses }); }}>
            <span className="check-box">{custom.glasses && <Check size={10} />}</span> GLASSES
          </button>
          <button className={`pred-check ${custom.watch ? 'active' : ''}`} onClick={() => { audio.uiClick(); update({ watch: !custom.watch }); }}>
            <span className="check-box">{custom.watch && <Check size={10} />}</span> WRISTWATCH
          </button>
        </div>

        <div className="panel-foot">
          <button className="btn-link" onClick={reset}>RESET</button>
          <button className="btn-gold-bevel" onClick={() => { audio.startAmbience(); startNewCampaign(); }}>
            START INTERVIEW
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChapterSelect() {
  const openBriefing = useGameStore((s) => s.openBriefing);
  const results = useGameStore((s) => s.chapterResults);
  const goBack = useGameStore((s) => s.goBack);

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-wide">
        <div className="panel-head">
          <button className="back-btn" onClick={() => { audio.uiClick(); goBack(); }}>
            <ArrowLeft size={14} /> BACK TO MENU
          </button>
          <span className="gold-pill">5 CHAPTERS</span>
        </div>
        <h2 className="panel-title">CHAPTER SELECT</h2>
        <div className="chapter-grid">
          {CHAPTERS.map((ch, idx) => {
            const res = results[idx];
            return (
              <button key={ch.id} className="chapter-card" onClick={() => { audio.uiClick(); openBriefing(idx); }}>
                <div className="chapter-top">
                  <span>{ch.code}</span>
                  <span>{ch.durationEst}</span>
                </div>
                <div className="chapter-name">{ch.title}</div>
                <div className="chapter-loc">{ch.location}</div>
                {res && <div className="chapter-best">GRADE {res.grade} · {res.score}%</div>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ChapterBriefing() {
  const idx = useGameStore((s) => s.selectedBriefingIndex);
  const goBack = useGameStore((s) => s.goBack);
  const launchChapter = useGameStore((s) => s.launchChapter);
  const ch = CHAPTERS[idx] ?? CHAPTERS[0];

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-brief">
        <div className="panel-head">
          <button className="back-btn" onClick={() => { audio.uiClick(); goBack(); }}>
            <ArrowLeft size={14} /> BACK TO CHAPTERS
          </button>
          <span className="gold-pill">{ch.location.toUpperCase()}</span>
        </div>
        <div className="eyebrow" style={{ marginTop: 18 }}>{ch.code} · EST. {ch.durationEst}</div>
        <h2 className="panel-title">{ch.title}</h2>
        <p className="brief-text">{ch.briefing}</p>
        <div className="brief-list">
          {ch.objectives.map((obj, i) => (
            <div key={i} className="brief-item">
              <span className="brief-dot" />
              <span>{obj}</span>
            </div>
          ))}
        </div>
        <div className="brief-foot">
          <span className="brief-hint">{ch.controlsHint}</span>
          <button className="btn-gold-bevel" onClick={() => { audio.startAmbience(); audio.uiClick(); launchChapter(idx); }}>
            BEGIN CHAPTER <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal() {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const tab = useGameStore((s) => s.settingsTab);
  const setTab = useGameStore((s) => s.setSettingsTab);
  const goBack = useGameStore((s) => s.goBack);

  const tabs = ['GAME', 'VISUAL', 'AUDIO', 'CAMERA', 'CONTROLS'];

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-wide">
        <div className="panel-head">
          <button className="back-btn" onClick={() => { audio.uiClick(); goBack(); }}>
            <ArrowLeft size={14} /> BACK
          </button>
          <span className="gold-pill">SYSTEM</span>
        </div>
        <h2 className="panel-title">SETTINGS</h2>
        <div className="pred-tabs">
          {tabs.map((t) => (
            <button key={t} className={`pred-tab ${tab === t ? 'active' : ''}`} onClick={() => { audio.uiClick(); setTab(t); }}>
              {t}
            </button>
          ))}
        </div>

        <div className="settings-body">
          {tab === 'GAME' && (
            <div className="setting-row toggle-row">
              <label>Show Interaction Guidance Hints</label>
              <button className={`pred-check ${settings.showHints ? 'active' : ''}`} onClick={() => update({ showHints: !settings.showHints })}>
                <span className="check-box">{settings.showHints && <Check size={10} />}</span> {settings.showHints ? 'ENABLED' : 'OFF'}
              </button>
            </div>
          )}
          {tab === 'VISUAL' && (
            <div className="setting-row">
              <label>Graphics Quality Preset</label>
              <div className="pills">
                {['high', 'balanced', 'performance'].map((q) => (
                  <button key={q} className={`pill ${settings.graphicsQuality === q ? 'active' : ''}`} onClick={() => update({ graphicsQuality: q })}>
                    {q.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === 'AUDIO' && (
            <>
              <div className="setting-row">
                <label>Master Volume ({Math.round(settings.masterVolume * 100)}%)</label>
                <input
                  type="range"
                  className="pred-slider"
                  min="0" max="1" step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    update({ masterVolume: v });
                    audio.setVolume(v, settings.audioEnabled);
                  }}
                />
              </div>
              <div className="setting-row toggle-row">
                <label>Audio Enabled</label>
                <button className={`pred-check ${settings.audioEnabled ? 'active' : ''}`} onClick={() => {
                  const en = !settings.audioEnabled;
                  update({ audioEnabled: en });
                  audio.setVolume(settings.masterVolume, en);
                }}>
                  <span className="check-box">{settings.audioEnabled && <Check size={10} />}</span> {settings.audioEnabled ? 'ON' : 'MUTED'}
                </button>
              </div>
            </>
          )}
          {tab === 'CAMERA' && (
            <>
              <div className="setting-row">
                <label>Mouse Sensitivity ({settings.mouseSensitivity.toFixed(1)}×)</label>
                <input
                  type="range"
                  className="pred-slider"
                  min="0.4" max="2.2" step="0.1"
                  value={settings.mouseSensitivity}
                  onChange={(e) => update({ mouseSensitivity: parseFloat(e.target.value) })}
                />
              </div>
              <div className="setting-row">
                <label>Default Camera Perspective</label>
                <div className="pills">
                  {[['third', 'THIRD-PERSON'], ['first', 'FIRST-PERSON']].map(([id, lbl]) => (
                    <button key={id} className={`pill ${settings.cameraDefault === id ? 'active' : ''}`} onClick={() => update({ cameraDefault: id })}>
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="setting-row toggle-row">
                <label>Invert Y-Axis</label>
                <button className={`pred-check ${settings.invertY ? 'active' : ''}`} onClick={() => update({ invertY: !settings.invertY })}>
                  <span className="check-box">{settings.invertY && <Check size={10} />}</span> {settings.invertY ? 'ON' : 'OFF'}
                </button>
              </div>
            </>
          )}
          {tab === 'CONTROLS' && (
            <div className="key-table">
              <div><span>WASD</span><strong>Move Character</strong></div>
              <div><span>RMB + Mouse</span><strong>Look Around</strong></div>
              <div><span>LMB</span><strong>Interact / Select</strong></div>
              <div><span>SPACE</span><strong>Stand / Confirm / Silence</strong></div>
              <div><span>1 – 3</span><strong>Choose Dialogue Reply</strong></div>
              <div><span>C</span><strong>Toggle First / Third Person</strong></div>
              <div><span>ESC</span><strong>Pause Menu</strong></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function GameHUD() {
  const chapterIndex = useGameStore((s) => s.chapterIndex);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const stress = useGameStore((s) => s.stress);
  const confidence = useGameStore((s) => s.confidence);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const dialogueLine = useGameStore((s) => s.dialogueLine);
  const setScreen = useGameStore((s) => s.setScreen);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const ch = CHAPTERS[chapterIndex] ?? CHAPTERS[0];
  const stressClass = stress >= 70 ? 'high' : stress >= 45 ? 'mid' : 'low';

  return (
    <div className="hud">
      <div className="hud-tl">
        <div className="hud-kicker">{ch.code} · {ch.location.toUpperCase()}</div>
        <div className="hud-stage">{ch.title}</div>
        <div className="hud-progress-dots">
          {CHAPTERS.map((c, i) => (
            <span key={c.id} className={`prog-dot ${i < chapterIndex ? 'done' : i === chapterIndex ? 'current' : ''}`} />
          ))}
        </div>
      </div>

      <div className="hud-tr">
        <div className={`hud-timer ${timeLeft < 60 ? 'urgent' : ''}`}>
          <Clock size={13} /> {formatTime(timeLeft)}
        </div>
        <div className="hud-icons">
          <button title="Camera (C)" onClick={toggleCameraMode}><Camera size={14} /> {cameraMode === 'first' ? 'FP' : 'TP'}</button>
          <button title="Audio" onClick={() => {
            const en = !settings.audioEnabled;
            updateSettings({ audioEnabled: en });
            audio.setVolume(settings.masterVolume, en);
          }}>
            {settings.audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button title="Pause (ESC)" onClick={() => setScreen('paused')}><Pause size={14} /></button>
        </div>
      </div>

      {dialogueLine && chapterIndex !== 2 && chapterIndex !== 3 && (
        <div className="subtitle-box">
          <span className="sub-speaker">{dialogueLine.speaker}</span>
          <span>{dialogueLine.text}</span>
        </div>
      )}

      <div className="hud-bl">
        <div className="stat-row">
          <span>COMPOSURE</span>
          <strong className="gold-text">{Math.round(confidence)}%</strong>
        </div>
        <div className="stat-row" style={{ marginTop: 6 }}>
          <span>STRESS</span>
          <strong className={`stress-num ${stressClass}`}>{Math.round(stress)}%</strong>
        </div>
        <div className="bar-track"><div className={`bar-fill ${stressClass}`} style={{ width: `${stress}%` }} /></div>
      </div>

      {settings.showHints && activePrompt && chapterIndex !== 1 && chapterIndex !== 2 && chapterIndex !== 3 && (
        <div className="hud-bc">
          <div className="prompt-pill">{activePrompt}</div>
          <div className="controls-hint">{ch.controlsHint}</div>
        </div>
      )}
    </div>
  );
}

export function PauseMenu() {
  const setScreen = useGameStore((s) => s.setScreen);
  const setConfirm = useGameStore((s) => s.setConfirmAction);
  return (
    <div className="overlay center-overlay">
      <div className="modal">
        <div className="gold-pill">PAUSED</div>
        <h2 className="panel-title" style={{ marginTop: 12 }}>INTERVIEW SUSPENDED</h2>
        <p className="panel-sub">Take a breath. Resume when composed.</p>
        <div className="modal-actions">
          <button className="btn-gold-bevel" onClick={() => setScreen('playing')}>RESUME</button>
          <button className="btn-frame" onClick={() => setScreen('settings')}>SETTINGS</button>
          <button className="btn-frame" onClick={() => setConfirm({ type: 'restart', title: 'Restart Chapter?', body: 'Progress inside this chapter will be reset.' })}>
            <RotateCcw size={14} /> RESTART CHAPTER
          </button>
          <button className="btn-frame" onClick={() => setScreen('chapters')}>CHAPTER SELECT</button>
          <button className="btn-link" onClick={() => setConfirm({ type: 'quit', title: 'Return to Main Menu?', body: 'Unsaved progress in the current chapter will be lost.' })}>
            QUIT TO MENU
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChapterClearScreen() {
  const info = useGameStore((s) => s.chapterClearInfo);
  const chapterIndex = useGameStore((s) => s.chapterIndex);
  const nextChapter = useGameStore((s) => s.nextChapter);
  const restart = useGameStore((s) => s.restartCurrentChapter);
  const setScreen = useGameStore((s) => s.setScreen);
  if (!info) return null;
  const ch = CHAPTERS[chapterIndex] ?? CHAPTERS[0];

  return (
    <div className="overlay center-overlay">
      <div className="modal clear-card">
        <div className="gold-pill">{ch.code} COMPLETE</div>
        <div className="grade-big">{info.grade}</div>
        <h2 className="panel-title">SCORE {info.score}%</h2>
        <p className="panel-sub">{info.note} · {info.timeSpent}s</p>
        <div className="modal-actions-row">
          <button className="btn-frame" onClick={restart}>REPLAY</button>
          <button className="btn-frame" onClick={() => setScreen('chapters')}>CHAPTERS</button>
          <button className="btn-gold-bevel" onClick={() => { audio.uiClick(); nextChapter(); }}>
            NEXT CHAPTER <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResultsScreen() {
  const results = useGameStore((s) => s.chapterResults);
  const mistakes = useGameStore((s) => s.totalMistakes);
  const stress = useGameStore((s) => s.stress);
  const confidence = useGameStore((s) => s.confidence);
  const memory = useGameStore((s) => s.memory);
  const startNewCampaign = useGameStore((s) => s.startNewCampaign);
  const setScreen = useGameStore((s) => s.setScreen);

  const vals = Object.values(results);
  const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b.score, 0) / vals.length) : 65;
  const verdict =
    avg >= 86 && mistakes <= 1 ? 'OFFER EXTENDED'
    : avg >= 72 ? 'FINAL ROUND INVITED'
    : avg >= 58 ? 'APPLICATION ON HOLD'
    : 'NOT SELECTED';
  const verdictNote =
    avg >= 86 ? '“Strong technical clarity, composed under pressure, and polished exit. HR will send the offer letter.”'
    : avg >= 72 ? '“Solid potential. We’d like one follow-up architecture discussion next Tuesday.”'
    : avg >= 58 ? '“Mixed signals across composure and technical depth. We will keep your file warm.”'
    : '“Thank you for visiting Vantage Global. We have decided to pursue other candidates.”';

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-wide">
        <div className="panel-head">
          <span className="gold-pill">FINAL EVALUATION · VANTAGE GLOBAL</span>
          <button className="back-btn" onClick={() => setScreen('menu')}><ArrowLeft size={14} /> MAIN MENU</button>
        </div>
        <h2 className="verdict-title">{verdict}</h2>
        <p className="panel-sub" style={{ fontSize: 14, marginBottom: 18 }}>{verdictNote}</p>
        <div className="result-summary">
          <div><label>OVERALL SCORE</label><strong>{avg}%</strong></div>
          <div><label>MISSTEPS</label><strong>{mistakes}</strong></div>
          <div><label>COMPOSURE</label><strong>{Math.round(confidence)}%</strong></div>
          <div><label>FINAL STRESS</label><strong>{Math.round(stress)}%</strong></div>
        </div>
        <div className="memory-tags">
          {memory.reviewedNotes && <span>Reviewed Notes ✓</span>}
          {memory.calmBreath && <span>Steady Breathing ✓</span>}
          {memory.techDepth === 'strong' && <span>Strong System Design ✓</span>}
          {memory.accountability === 'high' && <span>Owned Mistakes ✓</span>}
          {memory.readGlassdoor && <span>Over-read Glassdoor</span>}
        </div>
        <div className="modal-actions-row">
          <button className="btn-frame" onClick={() => setScreen('chapters')}>CHAPTERS</button>
          <button className="btn-gold-bevel" onClick={startNewCampaign}>PLAY AGAIN</button>
        </div>
      </div>
    </div>
  );
}
