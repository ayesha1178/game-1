import React, { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import GameScene from './components/GameScene';
import {
  ChapterBriefing,
  ChapterClearScreen,
  ChapterSelect,
  ConfirmDialog,
  CustomizePanel,
  GameHUD,
  LoadingOverlay,
  MainMenu,
  PauseMenu,
  ResultsScreen,
  SettingsModal,
} from './components/UI';
import {
  PanelConversationOverlay,
  ReceptionCheckInOverlay,
  WaitingRoomOverlay,
} from './components/StageOverlays';
import { useGameStore } from './systems/useGameStore';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="loading-screen">
          <h2>Rendering Error</h2>
          <p>{String(this.state.error?.message || this.state.error)}</p>
          <button className="btn-gold-bevel" onClick={() => window.location.reload()}>RELOAD</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const chapterIndex = useGameStore((s) => s.chapterIndex);
  const resetToken = useGameStore((s) => s.resetToken);
  const graphicsQuality = useGameStore((s) => s.settings.graphicsQuality);
  const completeChapter = useGameStore((s) => s.completeChapter);
  const setBadgeCollected = useGameStore((s) => s.setBadgeCollected);
  const [checkInOpen, setCheckInOpen] = useState(false);

  useEffect(() => { setCheckInOpen(false); }, [resetToken, chapterIndex]);

  const dpr = graphicsQuality === 'performance' ? [1, 1] : graphicsQuality === 'balanced' ? [1, 1.5] : [1, 2];

  return (
    <div className="app-shell">
      <ErrorBoundary>
        <Canvas
          shadows={graphicsQuality !== 'performance'}
          dpr={dpr}
          camera={{ fov: 42, near: 0.1, far: 120, position: [0, 1.56, 2.55] }}
          gl={{ antialias: graphicsQuality !== 'performance', powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <GameScene onOpenCheckIn={() => setCheckInOpen(true)} />
          </Suspense>
        </Canvas>
      </ErrorBoundary>

      {screen === 'menu' && <MainMenu />}
      {screen === 'customize' && <CustomizePanel />}
      {screen === 'chapters' && <ChapterSelect />}
      {screen === 'briefing' && <ChapterBriefing />}
      {screen === 'settings' && <SettingsModal />}
      {screen === 'loading' && <LoadingOverlay />}
      {screen === 'playing' && <GameHUD />}
      {screen === 'paused' && <PauseMenu />}
      {screen === 'chapterClear' && <ChapterClearScreen />}
      {screen === 'results' && <ResultsScreen />}

      {/* Chapter 1 — Reception Check-In & Badge Collection */}
      {screen === 'playing' && chapterIndex === 0 && checkInOpen && (
        <ReceptionCheckInOverlay
          onClose={() => setCheckInOpen(false)}
          onDone={() => {
            setCheckInOpen(false);
            setBadgeCollected(true);
            completeChapter(92, 'Checked in politely, ID verified, and visitor badge collected.');
          }}
        />
      )}

      {/* Chapter 2 — Executive Waiting Room */}
      {screen === 'playing' && chapterIndex === 1 && (
        <WaitingRoomOverlay
          key={resetToken}
          onDone={(score) => completeChapter(score, 'Completed waiting-room preparation and entered Room 403.')}
        />
      )}

      {/* Chapter 3 — Panel Interview */}
      {screen === 'playing' && chapterIndex === 2 && (
        <PanelConversationOverlay
          key={`ch3_${resetToken}`}
          chapter={3}
          onComplete={(score) => completeChapter(score, 'Completed all six interview rounds.')}
        />
      )}

      {/* Chapter 4 — Pressure Test */}
      {screen === 'playing' && chapterIndex === 3 && (
        <PanelConversationOverlay
          key={`ch4_${resetToken}`}
          chapter={4}
          onComplete={(score) => completeChapter(score, 'Survived interruptions, project probe, conflict, and silence test.')}
        />
      )}

      <ConfirmDialog />
    </div>
  );
}
