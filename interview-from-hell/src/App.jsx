import React, { Component, Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import GameScene from './components/GameScene';
import {
  CustomizePanel,
  FailureScreen,
  GameHUD,
  LevelSelect,
  MainMenu,
  PauseMenu,
  ResultsScreen,
  SettingsModal,
  StageClearScreen,
} from './components/UI';
import { QuestionPanelOverlay, SignaturePadOverlay } from './components/StageOverlays';
import { useGameStore } from './systems/useGameStore';
import { audio } from './systems/AudioManager';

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
          <h2>WebGL Rendering Issue</h2>
          <p>{String(this.state.error?.message || this.state.error)}</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>Reload Game</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const stageIndex = useGameStore((s) => s.stageIndex);
  const completeStage = useGameStore((s) => s.completeStage);
  const triggerFailure = useGameStore((s) => s.triggerFailure);
  const resetToken = useGameStore((s) => s.resetToken);
  const badgeReady = useGameStore((s) => s.badgeReady);
  const badgeScore = useGameStore((s) => s.badgeScore);
  const setBadgeReady = useGameStore((s) => s.setBadgeReady);
  const [sigOpen, setSigOpen] = useState(false);

  // Only clear signature dialog on stage reset/change (preserving badgeReady across Pause/Resume!)
  useEffect(() => {
    setSigOpen(false);
  }, [resetToken, stageIndex]);

  return (
    <div className="app-shell">
      <ErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 44, near: 0.1, far: 120, position: [0, 1.8, 3.2] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <GameScene
              onOpenSignature={() => setSigOpen(true)}
              badgeReady={badgeReady}
              onPickupBadge={() => {
                setBadgeReady(false);
                completeStage(badgeScore, 'Clean signature! Visitor badge acquired.');
              }}
            />
          </Suspense>
        </Canvas>
      </ErrorBoundary>

      {screen === 'menu' && <MainMenu />}
      {screen === 'customize' && <CustomizePanel />}
      {screen === 'levels' && <LevelSelect />}
      {screen === 'settings' && <SettingsModal />}
      {screen === 'playing' && <GameHUD />}
      {screen === 'paused' && <PauseMenu />}
      {screen === 'failed' && <FailureScreen />}
      {screen === 'stageClear' && <StageClearScreen />}
      {screen === 'results' && <ResultsScreen />}

      {/* Stage 2 Interactive Signature Tablet */}
      {screen === 'playing' && stageIndex === 1 && sigOpen && (
        <SignaturePadOverlay
          onComplete={(score) => {
            setSigOpen(false);
            setBadgeReady(true, score);
            audio.paperRustle();
          }}
          onFail={(title, detail) => {
            setSigOpen(false);
            triggerFailure(title, detail);
          }}
        />
      )}

      {/* Stage 8 Interactive Corporate Interview Panel */}
      {screen === 'playing' && stageIndex === 7 && (
        <QuestionPanelOverlay
          key={resetToken}
          onDone={(score) => {
            audio.successChime();
            completeStage(score, 'Survived three panel questions without staring at a forehead.');
          }}
          onFail={(title, detail) => {
            triggerFailure(title, detail);
          }}
        />
      )}
    </div>
  );
}
