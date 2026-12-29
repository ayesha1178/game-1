import React from 'react';
import {
  Camera,
  ChevronRight,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sliders,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STAGES } from '../data/stages';
import {
  EYE_COLORS,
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
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function MainMenu() {
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);
  return (
    <div className="overlay menu-overlay">
      <div className="menu-left">
        <div className="eyebrow">A CORPORATE SURVIVAL EXPERIENCE</div>
        <h1 className="game-title">
          THE INTERVIEW<br />
          <span>FROM HELL.</span>
        </h1>
        <p className="tagline">
          “You have 10 minutes to get hired. Unfortunately, you have no idea how to behave like a human.”
        </p>
        <div className="menu-buttons">
          <button
            className="btn-primary btn-lg"
            onClick={() => {
              audio.startAmbience();
              audio.uiClick();
              startNewGame();
            }}
          >
            <Play size={16} /> START INTERVIEW
          </button>
          <button className="btn-secondary" onClick={() => { audio.uiClick(); setScreen('customize'); }}>
            <User size={16} /> CUSTOMIZE CANDIDATE
          </button>
          <button className="btn-secondary" onClick={() => { audio.uiClick(); setScreen('levels'); }}>
            <Sliders size={16} /> LEVEL SELECT (1–9)
          </button>
          <button className="btn-secondary" onClick={() => { audio.uiClick(); setScreen('settings'); }}>
            <Settings size={16} /> SETTINGS
          </button>
        </div>
        <div className="menu-foot">Version 1.0 · Vantage Global Holdings · Floor 42</div>
      </div>
    </div>
  );
}

export function CustomizePanel() {
  const custom = useGameStore((s) => s.customization);
  const update = useGameStore((s) => s.updateCustomization);
  const reset = useGameStore((s) => s.resetCustomization);
  const setScreen = useGameStore((s) => s.setScreen);
  const startNewGame = useGameStore((s) => s.startNewGame);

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
          <h2>THE CANDIDATE</h2>
          <span className="gold-tag">MODULAR RIG</span>
        </div>
        <p className="panel-sub">All presets share the same humanoid skeleton, animations, and IK rig.</p>

        <Swatches label="Skin Tone" list={SKIN_TONES} value={custom.skinTone} field="skinTone" />
        <Swatches label="Eye Color" list={EYE_COLORS} value={custom.eyeColor} field="eyeColor" />
        <Pills label="Hair Style" list={HAIR_STYLES} value={custom.hairStyle} field="hairStyle" />
        <Swatches label="Hair Color" list={HAIR_COLORS} value={custom.hairColor} field="hairColor" />
        <Pills label="Facial Hair" list={FACIAL_HAIR} value={custom.facialHair} field="facialHair" />
        <Swatches label="Shirt" list={SHIRT_COLORS} value={custom.shirtColor} field="shirtColor" />
        <Swatches label="Trousers" list={TROUSER_COLORS} value={custom.trouserColor} field="trouserColor" />
        <Swatches label="Shoes" list={SHOE_COLORS} value={custom.shoeColor} field="shoeColor" />

        <div className="cust-toggles">
          <button
            className={`pill ${custom.glasses ? 'active' : ''}`}
            onClick={() => { audio.uiClick(); update({ glasses: !custom.glasses }); }}
          >
            Glasses: {custom.glasses ? 'ON' : 'OFF'}
          </button>
          <button
            className={`pill ${custom.watch ? 'active' : ''}`}
            onClick={() => { audio.uiClick(); update({ watch: !custom.watch }); }}
          >
            Watch: {custom.watch ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="panel-foot">
          <button className="btn-ghost" onClick={reset}>Reset Default</button>
          <button className="btn-secondary" onClick={() => setScreen('menu')}>Back</button>
          <button className="btn-primary" onClick={() => { audio.startAmbience(); startNewGame(); }}>Start</button>
        </div>
      </div>
    </div>
  );
}

export function LevelSelect() {
  const startStage = useGameStore((s) => s.startStage);
  const results = useGameStore((s) => s.stageResults);
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-wide">
        <div className="panel-head">
          <h2>LEVEL SELECT</h2>
          <button className="btn-ghost" onClick={() => setScreen('menu')}>← Back</button>
        </div>
        <div className="level-grid">
          {STAGES.map((st, idx) => {
            const res = results[idx];
            return (
              <button
                key={st.id}
                className="level-card"
                onClick={() => {
                  audio.startAmbience();
                  audio.uiClick();
                  startStage(idx);
                }}
              >
                <div className="level-top">
                  <span className="level-num">0{st.id}</span>
                  <span className="level-loc">{st.location.toUpperCase()}</span>
                </div>
                <div className="level-title">{st.shortTitle}</div>
                <div className="level-desc">{st.objective}</div>
                {res && <div className="level-grade">Best: {res.grade} ({res.score})</div>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SettingsModal() {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const setScreen = useGameStore((s) => s.setScreen);
  const prevScreen = useGameStore((s) => s.prevScreen);
  const returnTo = prevScreen === 'paused' ? 'paused' : 'menu';

  return (
    <div className="overlay center-overlay">
      <div className="modal">
        <div className="panel-head">
          <h2>SETTINGS</h2>
          <button className="btn-ghost" onClick={() => setScreen(returnTo)}>Close</button>
        </div>
        <div className="setting-row">
          <label>Mouse Sensitivity ({settings.mouseSensitivity.toFixed(1)}×)</label>
          <input
            type="range"
            min="0.4"
            max="2.2"
            step="0.1"
            value={settings.mouseSensitivity}
            onChange={(e) => update({ mouseSensitivity: parseFloat(e.target.value) })}
          />
        </div>
        <div className="setting-row">
          <label>Master Volume ({Math.round(settings.masterVolume * 100)}%)</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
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
          <button
            className={`pill ${settings.audioEnabled ? 'active' : ''}`}
            onClick={() => {
              const en = !settings.audioEnabled;
              update({ audioEnabled: en });
              audio.setVolume(settings.masterVolume, en);
            }}
          >
            {settings.audioEnabled ? 'ON' : 'MUTED'}
          </button>
        </div>
        <div className="setting-row toggle-row">
          <label>Invert Y-Axis</label>
          <button
            className={`pill ${settings.invertY ? 'active' : ''}`}
            onClick={() => update({ invertY: !settings.invertY })}
          >
            {settings.invertY ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameHUD() {
  const stageIndex = useGameStore((s) => s.stageIndex);
  const timeLeft = useGameStore((s) => s.timeLeft);
  const stress = useGameStore((s) => s.stress);
  const confidence = useGameStore((s) => s.confidence);
  const cameraMode = useGameStore((s) => s.cameraMode);
  const toggleCameraMode = useGameStore((s) => s.toggleCameraMode);
  const activePrompt = useGameStore((s) => s.activePrompt);
  const interactionMeter = useGameStore((s) => s.interactionMeter);
  const dialogueLine = useGameStore((s) => s.dialogueLine);
  const setScreen = useGameStore((s) => s.setScreen);
  const restart = useGameStore((s) => s.restartCurrentStage);
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const stage = STAGES[stageIndex];
  const stressClass = stress >= 75 ? 'high' : stress >= 45 ? 'mid' : 'low';
  const vignetteOpacity = stress > 55 ? Math.min(0.45, ((stress - 55) / 45) * 0.45) : 0;

  return (
    <div className={`hud ${stress >= 78 ? 'hud-tremble' : ''}`}>
      <div
        className="stress-vignette"
        style={{ opacity: vignetteOpacity }}
      />
      {/* Top Left: Stage */}
      <div className="hud-tl">
        <div className="hud-kicker">STAGE {stage.id} OF {STAGES.length}</div>
        <div className="hud-stage">{stage.title}</div>
        <div className="hud-obj">{stage.objective}</div>
      </div>

      {/* Top Right: Timer & Quick Controls */}
      <div className="hud-tr">
        <div className={`hud-timer ${timeLeft < 60 ? 'urgent' : ''}`}>
          <Clock size={14} /> {formatTime(timeLeft)}
        </div>
        <div className="hud-icons">
          <button title="Toggle Camera (C)" onClick={toggleCameraMode}>
            <Camera size={15} /> {cameraMode === 'first' ? 'FP' : 'TP'}
          </button>
          <button title="Mute/Unmute" onClick={() => {
            const en = !settings.audioEnabled;
            updateSettings({ audioEnabled: en });
            audio.setVolume(settings.masterVolume, en);
          }}>
            {settings.audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button title="Restart Stage (R)" onClick={restart}><RotateCcw size={15} /></button>
          <button title="Pause (ESC)" onClick={() => setScreen('paused')}><Pause size={15} /></button>
        </div>
      </div>

      {/* Center Subtle Reticle */}
      <div className="reticle" />

      {/* Interaction Precision Meter */}
      {interactionMeter && (
        <div className="meter-wrap">
          <div className="meter-label">{interactionMeter.label}</div>
          <div className="meter-track">
            {interactionMeter.sweetMin != null && (
              <div
                className="meter-sweet"
                style={{
                  left: `${interactionMeter.sweetMin * 100}%`,
                  width: `${(interactionMeter.sweetMax - interactionMeter.sweetMin) * 100}%`,
                }}
              />
            )}
            <div
              className="meter-fill"
              style={{ width: `${Math.max(0, Math.min(100, interactionMeter.value * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Dialogue Subtitles */}
      {dialogueLine && (
        <div className="subtitle-box">
          <span className="sub-speaker">{dialogueLine.speaker}</span>
          <span>{dialogueLine.text}</span>
        </div>
      )}

      {/* Bottom Left: Stress & Confidence */}
      <div className="hud-bl">
        <div className="stat-row">
          <span>CANDIDATE STRESS</span>
          <strong className={`stress-num ${stressClass}`}>{Math.round(stress)}%</strong>
        </div>
        <div className="bar-track">
          <div className={`bar-fill ${stressClass}`} style={{ width: `${stress}%` }} />
        </div>
        <div className="stat-sub">Composure: {Math.round(confidence)}%</div>
      </div>

      {/* Bottom Center: Dynamic Prompt */}
      <div className="hud-bc">
        {activePrompt && <div className="prompt-pill">{activePrompt}</div>}
        <div className="controls-hint">{stage.controlsHint} · C Camera · R Retry</div>
      </div>
    </div>
  );
}

export function PauseMenu() {
  const setScreen = useGameStore((s) => s.setScreen);
  const restart = useGameStore((s) => s.restartCurrentStage);
  return (
    <div className="overlay center-overlay">
      <div className="modal">
        <h2>PAUSED</h2>
        <p className="panel-sub">Take a deep breath. Mr. Sharma is still watching.</p>
        <div className="modal-actions">
          <button className="btn-primary" onClick={() => setScreen('playing')}>Resume Interview</button>
          <button className="btn-secondary" onClick={restart}>Restart Stage</button>
          <button className="btn-secondary" onClick={() => setScreen('settings')}>Settings</button>
          <button className="btn-secondary" onClick={() => setScreen('levels')}>Level Select</button>
          <button className="btn-ghost" onClick={() => setScreen('menu')}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}

export function FailureScreen() {
  const info = useGameStore((s) => s.failureInfo);
  const restart = useGameStore((s) => s.restartCurrentStage);
  const setScreen = useGameStore((s) => s.setScreen);
  const stress = useGameStore((s) => s.stress);

  if (!info) return null;
  return (
    <div className="overlay fail-overlay">
      <div className="fail-card">
        <div className="fail-kicker">INTERVIEW DISASTER</div>
        <h2>{info.title}</h2>
        <p>{info.detail}</p>
        <div className="fail-stats">
          <span>Stress spiked to <strong>{Math.round(stress)}%</strong></span>
          <span>Mr. Sharma: <strong>“Hm.”</strong></span>
        </div>
        <div className="modal-actions-row">
          <button className="btn-primary btn-lg" onClick={() => { audio.uiClick(); restart(); }}>
            <RotateCcw size={16} /> TRY AGAIN
          </button>
          <button className="btn-secondary" onClick={() => setScreen('levels')}>Level Select</button>
        </div>
      </div>
    </div>
  );
}

export function StageClearScreen() {
  const info = useGameStore((s) => s.stageClearInfo);
  const stageIndex = useGameStore((s) => s.stageIndex);
  const nextStage = useGameStore((s) => s.nextStage);
  const restart = useGameStore((s) => s.restartCurrentStage);
  if (!info) return null;
  return (
    <div className="overlay center-overlay">
      <div className="modal clear-card">
        <div className="gold-tag">STAGE {stageIndex + 1} CLEARED</div>
        <div className="grade-big">{info.grade}</div>
        <h2>Score: {info.score} / 100</h2>
        <p className="panel-sub">{info.note} · Completed in {info.timeSpent}s</p>
        <div className="modal-actions-row">
          <button className="btn-secondary" onClick={restart}>Replay</button>
          <button className="btn-primary btn-lg" onClick={() => { audio.uiClick(); nextStage(); }}>
            NEXT STAGE <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function ResultsScreen() {
  const results = useGameStore((s) => s.stageResults);
  const failures = useGameStore((s) => s.totalFailures);
  const stress = useGameStore((s) => s.stress);
  const confidence = useGameStore((s) => s.confidence);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const setScreen = useGameStore((s) => s.setScreen);

  const vals = Object.values(results);
  const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b.score, 0) / vals.length) : 70;
  const verdict =
    avg >= 88 && failures <= 2
      ? 'OFFER EXTENDED — WELCOME ABOARD'
      : avg >= 72
      ? 'WAITLISTED — “WE’LL BE IN TOUCH”'
      : 'POLITELY REJECTED — ESCORTED OUT';

  return (
    <div className="overlay center-overlay">
      <div className="modal modal-wide">
        <div className="gold-tag">FINAL VERDICT · VANTAGE GLOBAL</div>
        <h2 className="verdict-title">{verdict}</h2>
        <div className="result-summary">
          <div><label>Average Score</label><strong>{avg} / 100</strong></div>
          <div><label>Failures</label><strong>{failures}</strong></div>
          <div><label>Final Stress</label><strong>{Math.round(stress)}%</strong></div>
          <div><label>Composure</label><strong>{Math.round(confidence)}%</strong></div>
        </div>
        <div className="modal-actions-row">
          <button className="btn-primary btn-lg" onClick={startNewGame}>INTERVIEW AGAIN</button>
          <button className="btn-secondary" onClick={() => setScreen('menu')}>Main Menu</button>
        </div>
      </div>
    </div>
  );
}
