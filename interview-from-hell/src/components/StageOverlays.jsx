import React, { useEffect, useRef, useState } from 'react';
import { INTERVIEW_QUESTIONS } from '../data/questions';
import { useGameStore } from '../systems/useGameStore';
import { audio } from '../systems/AudioManager';

/** Interactive drawable visitor signature tablet for Stage 2 */
export function SignaturePadOverlay({ onComplete, onFail }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const stats = useRef({ points: 0, length: 0, lastX: 0, lastY: 0, minX: 999, maxX: 0, minY: 999, maxY: 0, directionChanges: 0, lastDy: 0 });
  const [signed, setSigned] = useState(false);

  const getPos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [
      ((e.clientX ?? e.touches?.[0]?.clientX) - r.left) * (canvasRef.current.width / r.width),
      ((e.clientY ?? e.touches?.[0]?.clientY) - r.top) * (canvasRef.current.height / r.height),
    ];
  };

  const down = (e) => {
    drawing.current = true;
    const [x, y] = getPos(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = '#141B24';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    stats.current.lastX = x;
    stats.current.lastY = y;
    setSigned(true);
  };

  const move = (e) => {
    if (!drawing.current) return;
    const [x, y] = getPos(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();

    const s = stats.current;
    const dx = x - s.lastX;
    const dy = y - s.lastY;
    s.length += Math.hypot(dx, dy);
    s.points += 1;
    s.minX = Math.min(s.minX, x);
    s.maxX = Math.max(s.maxX, x);
    s.minY = Math.min(s.minY, y);
    s.maxY = Math.max(s.maxY, y);
    if (Math.abs(dy) > 3 && Math.sign(dy) !== Math.sign(s.lastDy) && s.lastDy !== 0) {
      s.directionChanges += 1;
    }
    if (Math.abs(dy) > 3) s.lastDy = dy;
    s.lastX = x;
    s.lastY = y;
  };

  const up = () => {
    drawing.current = false;
  };

  const clear = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    stats.current = { points: 0, length: 0, lastX: 0, lastY: 0, minX: 999, maxX: 0, minY: 999, maxY: 0, directionChanges: 0, lastDy: 0 };
    setSigned(false);
    audio.uiClick();
  };

  const submit = () => {
    const s = stats.current;
    const spanX = s.maxX - s.minX;
    const spanY = s.maxY - s.minY;
    if (s.points < 8 || s.length < 70) {
      audio.failBoom();
      onFail('Incomplete Signature', 'You drew a single nervous dot and handed the tablet back.');
      return;
    }
    if (s.directionChanges > 14 || spanY > 145) {
      audio.failBoom();
      onFail('Your signature looked like an ECG during a panic attack.', 'The receptionist silently tilted her screen away and checked the security button.');
      return;
    }
    if (spanX < 80) {
      audio.failBoom();
      onFail('Illegible Micro-Scribble', 'Nobody could tell if you signed your name or accidentally brushed the glass.');
      return;
    }
    audio.paperRustle();
    onComplete(Math.min(100, Math.round(92 - Math.abs(s.directionChanges - 5) * 3)));
  };

  return (
    <div className="tablet-overlay">
      <div className="tablet-card">
        <div className="tablet-header">
          <span>VANTAGE GLOBAL — VISITOR CHECK-IN</span>
          <span className="gold-tag">REQ #403</span>
        </div>
        <div className="tablet-body">
          <div className="tablet-meta">
            <div><label>Visitor</label><strong>Alex Morgan</strong></div>
            <div><label>Destination</label><strong>Interview Room 403</strong></div>
          </div>
          <p className="tablet-hint">Sign cleanly inside the line below (avoid wild zig-zags or tiny dots).</p>
          <div className="sig-box">
            <canvas
              ref={canvasRef}
              width={480}
              height={170}
              onMouseDown={down}
              onMouseMove={move}
              onMouseUp={up}
              onMouseLeave={up}
              onTouchStart={down}
              onTouchMove={move}
              onTouchEnd={up}
            />
            <div className="sig-baseline">× _______________________________</div>
          </div>
          <div className="tablet-actions">
            <button className="btn-ghost" onClick={clear}>Clear</button>
            <button className="btn-primary" disabled={!signed} onClick={submit}>Confirm & Take Badge</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Interactive Stage 8 Panel Questions + Eye Contact / Forehead Trap */
export function QuestionPanelOverlay({ onDone, onFail }) {
  const [qIdx, setQIdx] = useState(0);
  const [gazeZone, setGazeZone] = useState('eyes'); // eyes | forehead | floor
  const [foreheadTime, setForeheadTime] = useState(0);
  const [floorTime, setFloorTime] = useState(0);
  const [scoreAcc, setScoreAcc] = useState(80);
  const [feedback, setFeedback] = useState(null);
  const setInterviewerMood = useGameStore((s) => s.setInterviewerMood);
  const setDialogueLine = useGameStore((s) => s.setDialogueLine);
  const adjustStats = useGameStore((s) => s.adjustStats);
  const q = INTERVIEW_QUESTIONS[qIdx];

  useEffect(() => {
    setDialogueLine({ speaker: q.speakerName, text: q.text });
    const moods = { sharma: 'neutral', meera: 'neutral', daniel: 'writing' };
    moods[q.speaker] = 'skeptical';
    setInterviewerMood(moods);
  }, [qIdx]);

  useEffect(() => {
    const id = setInterval(() => {
      if (feedback) return;
      if (gazeZone === 'forehead') {
        setForeheadTime((t) => {
          const n = t + 0.1;
          if (n >= 4.2) {
            audio.failBoom();
            onFail(
              `You stared intensely at ${q.speakerName}’s forehead.`,
              'They actually reached up to wipe their forehead in sheer discomfort.'
            );
          }
          return n;
        });
      } else {
        setForeheadTime((t) => Math.max(0, t - 0.12));
      }
      if (gazeZone === 'floor') {
        setFloorTime((t) => {
          const n = t + 0.1;
          if (n >= 4.5) {
            audio.failBoom();
            onFail('You addressed your entire answer to the marble floor.', 'Ms. Meera asked if you dropped a contact lens.');
          }
          return n;
        });
      } else {
        setFloorTime((t) => Math.max(0, t - 0.12));
      }
    }, 100);
    return () => clearInterval(id);
  }, [gazeZone, feedback, q]);

  const onMouseMove = (e) => {
    const ry = e.clientY / window.innerHeight;
    if (ry < 0.24) setGazeZone('forehead');
    else if (ry > 0.62) setGazeZone('floor');
    else setGazeZone('eyes');
  };

  const pick = (opt) => {
    if (feedback) return;
    audio.uiClick();
    adjustStats({ stressDelta: opt.stress, confidenceDelta: opt.confidence });
    setInterviewerMood(opt.mood);
    setScoreAcc((sc) => sc + (opt.confidence >= 8 ? 8 : -16));
    setFeedback(opt.reply);
    setDialogueLine({ speaker: 'Reaction', text: opt.reply });

    setTimeout(() => {
      if (opt.confidence <= -26) {
        audio.failBoom();
        onFail('Silence fell across the 42nd floor.', opt.reply);
        return;
      }
      setFeedback(null);
      if (qIdx + 1 >= INTERVIEW_QUESTIONS.length) {
        onDone(Math.max(40, Math.min(100, scoreAcc + (opt.confidence >= 8 ? 8 : -10))));
      } else {
        setQIdx((i) => i + 1);
      }
    }, 1500);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (feedback) return;
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (idx !== -1 && q.options[idx]) pick(q.options[idx]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, feedback, qIdx]);

  return (
    <div className="question-overlay" onMouseMove={onMouseMove}>
      <div className={`gaze-badge ${gazeZone}`}>
        EYE CONTACT: {gazeZone === 'eyes' ? 'LOCKED ON EYES ✓' : gazeZone === 'forehead' ? `STARING AT FOREHEAD (${foreheadTime.toFixed(1)}s)` : `STARING AT FLOOR (${floorTime.toFixed(1)}s)`}
      </div>
      <div className="question-card">
        <div className="q-meta">
          <span>{q.speakerName.toUpperCase()}</span>
          <span>QUESTION {qIdx + 1} / {INTERVIEW_QUESTIONS.length}</span>
        </div>
        <p className="q-text">{q.text}</p>
        {feedback ? (
          <div className="q-feedback">{feedback}</div>
        ) : (
          <div className="q-options">
            {q.options.map((opt, idx) => (
              <button key={opt.label} className="q-opt" onClick={() => pick(opt)}>
                <span className="q-key">{idx + 1}</span>
                <span>{opt.text}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
