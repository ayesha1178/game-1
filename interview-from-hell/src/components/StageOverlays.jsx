import React, { useEffect, useState } from 'react';
import { CHAPTER_3_INTERVIEW, CHAPTER_4_PRESSURE, WAITING_CHOICES, WAITING_EVENTS } from '../data/questions';
import { useGameStore } from '../systems/useGameStore';
import { audio } from '../systems/AudioManager';

/** Chapter 1 — Realistic Reception Check-In Dialog */
export function ReceptionCheckInOverlay({ onDone, onClose }) {
  const [step, setStep] = useState(0); // 0 greeting | 1 id | 2 badge ready
  const adjustStats = useGameStore((s) => s.adjustStats);
  const recordMemory = useGameStore((s) => s.recordMemory);

  const chooseGreeting = (polite) => {
    audio.uiClick();
    if (polite) {
      adjustStats({ stressDelta: -4, confidenceDelta: 6 });
      recordMemory({ receptionistTone: 'polite' });
    } else {
      adjustStats({ stressDelta: 8, confidenceDelta: -5, mistakeDelta: 1 });
      recordMemory({ receptionistTone: 'rushed' });
    }
    setStep(1);
  };

  return (
    <div className="sim-overlay">
      <div className="sim-card">
        <div className="sim-head">
          <span>RECEPTION · CHECK-IN DESK</span>
          <button className="btn-link" onClick={onClose}>Back</button>
        </div>
        {step === 0 && (
          <>
            <p className="sim-prompt">“Good morning! Welcome to Vantage Global Holdings. Who are you here to meet today?”</p>
            <div className="sim-choices">
              <button className="sim-btn" onClick={() => chooseGreeting(true)}>
                <span className="sim-tag">POLITE</span>
                <span>“Good morning — I have a 10:00 AM interview with Mr. Sharma and Ms. Meera in Room 403.”</span>
              </button>
              <button className="sim-btn" onClick={() => chooseGreeting(false)}>
                <span className="sim-tag">RUSHED</span>
                <span>“Uh, interview? Fourth floor? Room 4-something?”</span>
              </button>
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <p className="sim-prompt">“Thank you. May I verify your government photo ID before issuing your visitor pass?”</p>
            <div className="sim-choices">
              <button className="sim-btn" onClick={() => { audio.paperRustle(); setStep(2); }}>
                <span className="sim-tag">PRESENT ID</span>
                <span>Hand over your photo ID neatly and sign the visitor log.</span>
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p className="sim-prompt">“All verified. Here’s your Visitor Pass — please take a seat in the lounge until Room 403 calls.”</p>
            <div className="sim-footer">
              <button className="btn-gold-bevel" onClick={() => { audio.successChime(); onDone(); }}>
                COLLECT VISITOR BADGE
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Chapter 2 — Executive Waiting Room Simulation */
export function WaitingRoomOverlay({ onDone }) {
  const [eventIdx, setEventIdx] = useState(0);
  const [choiceFeedback, setChoiceFeedback] = useState(null);
  const adjustStats = useGameStore((s) => s.adjustStats);
  const recordMemory = useGameStore((s) => s.recordMemory);

  useEffect(() => {
    const id = setInterval(() => {
      setEventIdx((i) => (i + 1) % WAITING_EVENTS.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  const evt = WAITING_EVENTS[eventIdx];

  const pick = (c) => {
    audio.uiClick();
    adjustStats({ stressDelta: c.stressDelta, confidenceDelta: c.confidenceDelta });
    recordMemory({ [c.memoryFlag]: true });
    setChoiceFeedback(c);
  };

  return (
    <div className="sim-overlay sim-bottom">
      <div className="sim-card sim-wide">
        <div className="sim-head">
          <span>CHAPTER II · EXECUTIVE LOUNGE</span>
          <span className="gold-pill">LIVE AMBIENCE</span>
        </div>
        <div className="ambient-line">
          <span className="amb-speaker">{evt.speaker}</span>
          <span>{evt.text}</span>
        </div>

        {choiceFeedback ? (
          <>
            <p className="sim-prompt">{choiceFeedback.feedback}</p>
            <div className="sim-footer">
              <button className="btn-gold-bevel" onClick={() => { audio.elevatorDing(); onDone(choiceFeedback.id === 'check_phone' ? 76 : 92); }}>
                ENTER BOARDROOM 403
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="sim-sub">You have five minutes before Room 403 calls. How do you prepare?</p>
            <div className="sim-grid-3">
              {WAITING_CHOICES.map((c) => (
                <button key={c.id} className="sim-choice-card" onClick={() => pick(c)}>
                  <strong>{c.title}</strong>
                  <span>{c.desc}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Chapter 3 & 4 — Stateful Branching Interview & Pressure Test Simulation */
export function PanelConversationOverlay({ chapter = 3, onComplete }) {
  const sequence = chapter === 3 ? CHAPTER_3_INTERVIEW : CHAPTER_4_PRESSURE;
  const [idx, setIdx] = useState(0);
  const [gazeZone, setGazeZone] = useState('eyes'); // eyes | high | low
  const [totalScore, setTotalScore] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [silenceElapsed, setSilenceElapsed] = useState(0);
  const [silenceDone, setSilenceDone] = useState(false);

  const memory = useGameStore((s) => s.memory);
  const recordMemory = useGameStore((s) => s.recordMemory);
  const adjustStats = useGameStore((s) => s.adjustStats);
  const setInterviewerMood = useGameStore((s) => s.setInterviewerMood);
  const setDialogueLine = useGameStore((s) => s.setDialogueLine);

  const item = sequence[idx];
  const promptText = typeof item.prompt === 'function' ? item.prompt(memory) : item.prompt;

  useEffect(() => {
    setDialogueLine({ speaker: item.speakerName, text: promptText });
    setInterviewerMood({
      sharma: item.speaker === 'sharma' ? 'skeptical' : 'neutral',
      meera: item.speaker === 'meera' ? 'neutral' : 'writing',
      daniel: item.speaker === 'daniel' ? 'neutral' : 'typing',
    });
    setSilenceElapsed(0);
    setSilenceDone(false);
  }, [idx, chapter]);

  useEffect(() => {
    if (item.type !== 'silence' || silenceDone) return;
    const id = setInterval(() => setSilenceElapsed((t) => +(t + 0.1).toFixed(1)), 100);
    return () => clearInterval(id);
  }, [item, silenceDone]);

  const finishChapter = (finalSum) => {
    const maxPossible = chapter === 3 ? 111 : 94;
    const pct = Math.max(40, Math.min(100, Math.round((finalSum / maxPossible) * 100)));
    onComplete(pct);
  };

  const pickOption = (opt) => {
    if (feedback) return;
    audio.uiClick();
    if (opt.memory) recordMemory(opt.memory);
    const gazePenalty = gazeZone === 'eyes' ? 0 : 2;
    const bonus = opt.bonusIfMemory && memory[opt.bonusIfMemory] ? opt.bonusAmount : 0;
    const gained = Math.max(2, (opt.score ?? 10) + bonus - gazePenalty);

    adjustStats({
      stressDelta: opt.stress,
      confidenceDelta: opt.confidence,
      mistakeDelta: opt.confidence < -8 ? 1 : 0,
    });
    setInterviewerMood(opt.mood);
    setFeedback(opt.reply + (bonus > 0 ? ' (Preparation bonus applied.)' : ''));
    setDialogueLine({ speaker: 'Reaction', text: opt.reply });
    const nextSum = totalScore + gained;
    setTotalScore(nextSum);

    setTimeout(() => {
      setFeedback(null);
      if (idx + 1 >= sequence.length) finishChapter(nextSum);
      else setIdx((n) => n + 1);
    }, 1500);
  };

  const resolveSilence = () => {
    if (silenceDone) return;
    setSilenceDone(true);
    audio.uiClick();
    const ok = silenceElapsed >= item.targetMinSec && silenceElapsed <= item.targetMaxSec;
    const score = ok ? 24 : silenceElapsed < item.targetMinSec ? 9 : 13;
    const msg = ok
      ? `Composed ${silenceElapsed.toFixed(1)}s silence. Mr. Sharma nods with quiet respect.`
      : silenceElapsed < item.targetMinSec
      ? `You broke the silence nervously after ${silenceElapsed.toFixed(1)}s. Mr. Sharma wrote a note.`
      : `The silence stretched slightly long (${silenceElapsed.toFixed(1)}s), but you stayed calm.`;
    adjustStats({ stressDelta: ok ? -8 : 10, confidenceDelta: ok ? 10 : -6, mistakeDelta: ok ? 0 : 1 });
    setInterviewerMood({ sharma: ok ? 'impressed' : 'skeptical', meera: 'neutral', daniel: 'neutral' });
    setFeedback(msg);
    setTimeout(() => finishChapter(totalScore + score), 1400);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (item.type === 'silence' && e.code === 'Space') { resolveSilence(); return; }
      if (item.type === 'choice' && !feedback) {
        const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
        if (i !== -1 && item.options[i]) pickOption(item.options[i]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, feedback, silenceElapsed, silenceDone, totalScore]);

  return (
    <div
      className="sim-overlay sim-bottom"
      onMouseMove={(e) => {
        const r = e.clientY / window.innerHeight;
        setGazeZone(r < 0.22 ? 'high' : r > 0.65 ? 'low' : 'eyes');
      }}
    >
      <div className={`gaze-indicator ${gazeZone}`}>
        EYE CONTACT: {gazeZone === 'eyes' ? 'NATURAL' : gazeZone === 'high' ? 'TOO HIGH' : 'LOOKING DOWN'}
      </div>
      <div className="sim-card sim-wide">
        <div className="sim-head">
          <span>{item.stageTag} · {item.speakerName.toUpperCase()}</span>
          <span className="gold-pill">{idx + 1} / {sequence.length}</span>
        </div>
        <p className="sim-prompt">{promptText}</p>

        {feedback ? (
          <div className="sim-feedback">{feedback}</div>
        ) : item.type === 'silence' ? (
          <div className="silence-box">
            <div className="silence-track">
              <div
                className="silence-sweet"
                style={{ left: `${(2.8 / 6.5) * 100}%`, width: `${((5.5 - 2.8) / 6.5) * 100}%` }}
              />
              <div className="silence-fill" style={{ width: `${Math.min(100, (silenceElapsed / 6.5) * 100)}%` }} />
            </div>
            <div className="silence-row">
              <span>{silenceElapsed.toFixed(1)}s elapsed · Wait inside the gold band</span>
              <button className="btn-gold-bevel" onClick={resolveSilence}>SPEAK / NOD (SPACE)</button>
            </div>
          </div>
        ) : (
          <div className="sim-choices">
            {item.options.map((opt, i) => (
              <button key={opt.id} className="sim-btn" onClick={() => pickOption(opt)}>
                <span className="sim-tag">{i + 1} · {opt.label.toUpperCase()}</span>
                <span>{opt.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
