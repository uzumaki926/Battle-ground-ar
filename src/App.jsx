import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import GameField from './GameField.jsx';

const IS_NATIVE_ANDROID = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

const MODES = [
  {
    id: 'solo',
    number: '01',
    label: 'DRONE SWEEP',
    title: 'Scout sweep',
    players: 'LOCAL / SOLO',
    description: 'Clear a wave of scout drones with short-range virtual energy pulses.',
    icon: 'echo',
    accent: 'lime',
  },
  {
    id: 'scramble',
    number: '02',
    label: 'BOSS ENCOUNTER',
    title: 'Warden trial',
    players: 'BOSS / SOLO',
    description: 'Face the Signal Warden immediately, with two scouts supporting it.',
    icon: 'orbit',
    accent: 'violet',
  },
  {
    id: 'squad',
    number: '03',
    label: 'SURVIVAL RUN',
    title: 'Last signal',
    players: 'LOCAL / SOLO',
    description: 'Hold out against larger waves; a boss arrives every third wave.',
    icon: 'squad',
    accent: 'orange',
  },
];

function BrandMark() {
  return <img className="brand-mark" src="/battle-ground-ar-logo.png" alt="" aria-hidden="true" />;
}

function ModeIcon({ type }) {
  if (type === 'orbit') {
    return (
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r="4" />
        <ellipse cx="22" cy="22" rx="18" ry="8" transform="rotate(-32 22 22)" />
        <circle className="icon-dot" cx="35" cy="12" r="2.5" />
      </svg>
    );
  }
  if (type === 'squad') {
    return (
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="15" cy="16" r="5" />
        <circle cx="29" cy="16" r="5" />
        <path d="M6.5 34c.7-5 3.6-8 8.5-8s7.8 3 8.5 8M20.5 34c.7-5 3.6-8 8.5-8s7.8 3 8.5 8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <path d="M22 5 37 22 22 39 7 22 22 5Z" />
      <path d="M22 14v9l6 4" />
      <circle cx="22" cy="22" r="2" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3.5 10h12M10 4.5l5.5 5.5-5.5 5.5" />
    </svg>
  );
}

function NativeLobby({ selectedMode, onSelectMode, chosenMode, onOpenSetup, cameraStatus }) {
  const activeIndex = MODES.findIndex((mode) => mode.id === selectedMode) + 1;
  const cameraLabel = cameraStatus === 'ready' ? 'READY' : cameraStatus === 'checking' ? 'CHECKING' : 'STANDBY';

  return (
    <main className="native-lobby" aria-label="Battle Ground AR game lobby">
      <div className="native-lobby-glow" aria-hidden="true" />
      <header className="native-topbar">
        <div className="native-brand">
          <BrandMark />
          <span><strong>BATTLE GROUND AR</strong><small>FIELD SYSTEMS</small></span>
        </div>
        <div className="native-build-tag"><i /> LOCAL PVE / TRAINING BUILD</div>
        <div className="native-user-state"><span className="native-local-state"><i /> LOCAL MODE</span><span className="native-avatar">R</span></div>
      </header>

      <div className="native-lobby-body">
        <nav className="native-rail" aria-label="Game navigation">
          <span className="native-rail-kicker">HUB</span>
          <div className="native-rail-current" aria-current="page">
            <span className="native-rail-icon"><i /><i /><i /><i /></span>
            <small>PLAY</small>
          </div>
          <button className="native-rail-button" type="button" onClick={onOpenSetup} aria-label="Open device check">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l1.5-2h5L16 7h4v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            <small>DEVICE</small>
          </button>
          <div className="native-rail-bottom"><span>PHASE</span><strong>02</strong></div>
        </nav>

        <div className="native-lobby-grid">
          <section className="native-welcome-panel">
            <span className="native-eyebrow"><i /> PRIVATE FIELD / 01</span>
            <h1 className="native-hero-title">READY<br /><em>TO PLAY?</em></h1>
            <p className="native-hero-copy">Choose a local PvE protocol, confirm your play space and enter the camera-backed training field.</p>
            <button className="native-launch-button" type="button" onClick={onOpenSetup}>
              <span className="native-launch-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l1.5-2h5L16 7h4v12H4z" /><circle cx="12" cy="13" r="3.5" /></svg></span>
              <span className="native-launch-copy"><strong>ENTER THE FIELD</strong><small>CAMERA + DEVICE CHECK</small></span>
              <ArrowIcon />
            </button>
            <div className="native-quick-stats">
              <div><strong>03</strong><span>PROTOCOLS</span></div>
              <div><strong>11+</strong><span>ANDROID</span></div>
              <div><strong>LOCAL</strong><span>PREVIEW</span></div>
            </div>
          </section>

          <section className="native-protocol-panel" aria-labelledby="protocol-title">
            <div className="native-panel-heading">
              <div><span className="native-section-label">MATCH SETUP</span><h2 id="protocol-title">Select protocol</h2></div>
              <span className="native-step-count">0{activeIndex} <i /> 03</span>
            </div>
            <div className="native-mode-list" role="group" aria-label="Select a game mode">
              {MODES.map((mode) => (
                <button
                  key={mode.id}
                  className={`native-mode-button accent-${mode.accent} ${selectedMode === mode.id ? 'selected' : ''}`}
                  type="button"
                  onClick={() => onSelectMode(mode.id)}
                  aria-pressed={selectedMode === mode.id}
                >
                  <span className="native-mode-number">{mode.number}</span>
                  <span className="native-mode-icon"><ModeIcon type={mode.icon} /></span>
                  <span className="native-mode-copy"><small>{mode.label}</small><strong>{mode.title}</strong></span>
                  <span className="native-mode-players">{mode.players}</span>
                  <span className="native-mode-check" aria-hidden="true">{selectedMode === mode.id ? '✓' : ''}</span>
                </button>
              ))}
            </div>
            <div className="native-active-protocol">
              <div><span>ACTIVE PROTOCOL</span><strong>{chosenMode.title}</strong></div>
              <p>{chosenMode.description}</p>
            </div>
          </section>

          <aside className="native-field-panel" aria-label="Field system status">
            <div className="native-field-heading"><span>FIELD SCAN</span><span>STANDBY</span></div>
            <div className="native-radar" aria-hidden="true">
              <i className="native-radar-ring native-radar-ring-outer" />
              <i className="native-radar-ring native-radar-ring-mid" />
              <i className="native-radar-ring native-radar-ring-inner" />
              <i className="native-radar-axis native-radar-axis-x" />
              <i className="native-radar-axis native-radar-axis-y" />
              <i className="native-radar-sweep" />
              <i className="native-radar-target"><b /></i>
              <span className="native-radar-coord native-radar-coord-top">X / 00.00</span>
              <span className="native-radar-coord native-radar-coord-bottom">Y / 00.00</span>
            </div>
            <div className="native-device-status"><span><i /> CAMERA / {cameraLabel}</span><strong>ANDROID 11+</strong></div>
            <p className="native-field-note">360° motion-aim overlays · no room mesh, depth occlusion or multiplayer.</p>
          </aside>
        </div>
      </div>

      <footer className="native-footer"><span>BATTLE GROUND AR / BUILD 0.2.0</span><span>SAFE PLAY SPACE REQUIRED</span><span>PHASE 02 / LOCAL PVE</span></footer>
    </main>
  );
}

function App() {
  const [selectedMode, setSelectedMode] = useState('solo');
  const [setupOpen, setSetupOpen] = useState(false);
  const [fieldOpen, setFieldOpen] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('idle');
  const [cameraError, setCameraError] = useState('');
  const [motionStatus, setMotionStatus] = useState('idle');
  const [arSupported, setArSupported] = useState(null);
  const [safeSpaceConfirmed, setSafeSpaceConfirmed] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const motionHandlerRef = useRef(null);
  const motionTimerRef = useRef(null);

  const chosenMode = MODES.find((mode) => mode.id === selectedMode) ?? MODES[0];

  useEffect(() => {
    let mounted = true;

    if (navigator.xr?.isSessionSupported) {
      navigator.xr.isSessionSupported('immersive-ar')
        .then((supported) => mounted && setArSupported(supported))
        .catch(() => mounted && setArSupported(false));
    } else {
      setArSupported(false);
    }

    const onInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);

    if (!IS_NATIVE_ANDROID && import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    return () => {
      mounted = false;
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
      if (motionHandlerRef.current) {
        window.removeEventListener('deviceorientation', motionHandlerRef.current);
        window.removeEventListener('deviceorientationabsolute', motionHandlerRef.current);
      }
      if (motionTimerRef.current) window.clearTimeout(motionTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (video && streamRef.current) {
      video.srcObject = streamRef.current;
      video.play().catch(() => {});
    }
  }, [cameraStatus, setupOpen, fieldOpen]);

  useEffect(() => {
    if (!setupOpen && !fieldOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (fieldOpen) closeField();
        else closeSetup();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // closeField and closeSetup are stable for this effect's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupOpen, fieldOpen]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const closeSetup = useCallback(() => {
    stopStream();
    setSetupOpen(false);
    setCameraStatus('idle');
    setCameraError('');
    setMotionStatus('idle');
    setSafeSpaceConfirmed(false);
  }, [stopStream]);

  const closeField = useCallback(() => {
    stopStream();
    setFieldOpen(false);
    setCameraStatus('idle');
    setCameraError('');
    setMotionStatus('idle');
    setSafeSpaceConfirmed(false);
  }, [stopStream]);

  const openSetup = () => {
    setCameraStatus('idle');
    setCameraError('');
    setMotionStatus('idle');
    setSafeSpaceConfirmed(false);
    setSetupOpen(true);
  };

  const requestCamera = async () => {
    setCameraError('');
    if (!window.isSecureContext) {
      setCameraStatus('error');
      setCameraError(IS_NATIVE_ANDROID ? 'Secure camera access is unavailable in this build. Update the app and Android System WebView, then retry.' : 'Camera access needs a secure HTTPS page. Open the installed app or its secure preview.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('error');
      setCameraError(IS_NATIVE_ANDROID ? 'Camera access is unavailable in this app build. Update Android System WebView and retry.' : 'This browser does not expose camera access. Try an up-to-date browser on your phone.');
      return;
    }

    setCameraStatus('checking');
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
      } catch (error) {
        if (error.name !== 'OverconstrainedError' && error.name !== 'NotFoundError') throw error;
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }
      streamRef.current = stream;
      setCameraStatus('ready');
    } catch (error) {
      setCameraStatus('error');
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setCameraError(IS_NATIVE_ANDROID ? 'Camera permission was not granted. Allow Battle Ground AR camera access in Android app settings, then retry.' : 'Camera permission was not granted. Allow camera access in your browser settings and try again.');
      } else if (error.name === 'NotFoundError') {
        setCameraError('No available camera was found on this device.');
      } else {
        setCameraError('The camera could not start. Close other camera apps, then try again.');
      }
    }
  };

  const testMotion = async () => {
    setMotionStatus('checking');
    if (!('DeviceOrientationEvent' in window)) {
      setMotionStatus('unsupported');
      return;
    }

    try {
      const OrientationEvent = window.DeviceOrientationEvent;
      if (typeof OrientationEvent.requestPermission === 'function') {
        const permission = await OrientationEvent.requestPermission();
        if (permission !== 'granted') {
          setMotionStatus('denied');
          return;
        }
      }

      if (motionHandlerRef.current) {
        window.removeEventListener('deviceorientation', motionHandlerRef.current);
        window.removeEventListener('deviceorientationabsolute', motionHandlerRef.current);
      }
      const onOrientation = (event) => {
        const hasReading = [event.alpha, event.beta, event.gamma].every((value) => Number.isFinite(value));
        if (!hasReading) return;
        window.removeEventListener('deviceorientation', onOrientation);
        window.removeEventListener('deviceorientationabsolute', onOrientation);
        motionHandlerRef.current = null;
        if (motionTimerRef.current) window.clearTimeout(motionTimerRef.current);
        setMotionStatus('ready');
      };
      motionHandlerRef.current = onOrientation;
      window.addEventListener('deviceorientation', onOrientation);
      window.addEventListener('deviceorientationabsolute', onOrientation);
      motionTimerRef.current = window.setTimeout(() => {
        window.removeEventListener('deviceorientation', onOrientation);
        window.removeEventListener('deviceorientationabsolute', onOrientation);
        motionHandlerRef.current = null;
        setMotionStatus((current) => current === 'checking' ? 'no-signal' : current);
      }, 1800);
    } catch {
      setMotionStatus('denied');
    }
  };

  const startFieldPreview = async () => {
    if (!safeSpaceConfirmed || cameraStatus !== 'ready') return;
    const OrientationEvent = window.DeviceOrientationEvent;

    if (!OrientationEvent) {
      setMotionStatus('unsupported');
    } else if (typeof OrientationEvent.requestPermission === 'function' && motionStatus !== 'ready') {
      setMotionStatus('checking');
      try {
        const permission = await OrientationEvent.requestPermission();
        setMotionStatus(permission === 'granted' ? 'ready' : 'denied');
      } catch {
        setMotionStatus('denied');
      }
    }

    setSetupOpen(false);
    setFieldOpen(true);
  };

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const statusLabel = cameraStatus === 'ready' ? 'CAMERA READY' : cameraStatus === 'checking' ? 'REQUESTING CAMERA' : 'CAMERA OFF';

  return (
    <div className={`app-shell ${IS_NATIVE_ANDROID ? 'app-shell-native' : ''}`}>
      {!IS_NATIVE_ANDROID && !fieldOpen && (
        <>
          <div className="ambient ambient-one" aria-hidden="true" />
          <div className="ambient ambient-two" aria-hidden="true" />

          <header className="topbar">
            <button className="brand" type="button" aria-label="Battle Ground AR home">
              <BrandMark />
              <span className="brand-copy">
                <strong>BATTLE GROUND AR</strong>
                <small>LOCAL PVE / FIELD SYSTEMS</small>
              </span>
            </button>
            <div className="topbar-right">
              <span className="build-pill"><i /> LOCAL PVE / BUILD 02</span>
              {installPrompt && (
                <button className="install-button" type="button" onClick={installApp}>
                  <span aria-hidden="true">＋</span> Install
                </button>
              )}
              <button className="profile-button" type="button" aria-label="Profile preview" title="Profile is coming in a later phase">
                <span>R</span>
              </button>
            </div>
          </header>
        </>
      )}

      {fieldOpen ? (
        <GameField videoRef={videoRef} chosenMode={chosenMode} onExit={closeField} />
      ) : IS_NATIVE_ANDROID ? (
        <NativeLobby
          selectedMode={selectedMode}
          onSelectMode={setSelectedMode}
          chosenMode={chosenMode}
          onOpenSetup={openSetup}
          cameraStatus={cameraStatus}
        />
      ) : (
        <>
          <main>
            <section className="hero-section">
              <div className="hero-copy">
                <div className="eyebrow"><span className="eyebrow-mark" /> CAMERA GAMEPLAY <b>/</b> VIRTUAL TARGETS ONLY</div>
                <h1>Turn your room<br />into a <em>new signal.</em></h1>
                <p className="hero-description">A single-player camera-backed PvE prototype. Choose a protocol, check your phone, then tag fictional drones and a boss in a safe space.</p>
                <div className="hero-actions">
                  <button className="primary-button" type="button" onClick={openSetup}>
                    Set up your field <ArrowIcon />
                  </button>
                  <a className="text-button" href="#modes">Explore modes <span>↓</span></a>
                </div>
                <div className="hero-specs" aria-label="Prototype targets">
                  <div><strong>01</strong><span>LOCAL PLAYER</span></div>
                  <div><strong>3</strong><span>PROTOCOLS</span></div>
                  <div><strong>11+</strong><span>ANDROID TARGET</span></div>
                </div>
              </div>

              <div className="hero-art-wrap" aria-label="Decorative tactical-signal visual">
                <div className="art-corner art-corner-tl" />
                <div className="art-corner art-corner-tr" />
                <div className="art-corner art-corner-bl" />
                <div className="art-corner art-corner-br" />
                <div className="art-grid" />
                <div className="art-topline"><span>TRAINING FIELD / 01</span><span>SCHEMATIC / IDLE</span></div>
                <div className="scan-plane">
                  <div className="orbit orbit-outer" />
                  <div className="orbit orbit-mid" />
                  <div className="orbit orbit-inner" />
                  <div className="signal-diamond"><span /><i /><b /></div>
                  <div className="signal-node node-a" />
                  <div className="signal-node node-b" />
                  <div className="signal-node node-c" />
                  <div className="scan-beam" />
                  <div className="axis-line axis-x" />
                  <div className="axis-line axis-y" />
                  <span className="art-coord coord-a">X 14.08</span>
                  <span className="art-coord coord-b">Y 02.41</span>
                  <span className="art-coord coord-c">SIGNAL LOCK / IDLE</span>
                </div>
                <div className="art-bottomline"><span>LOCAL PREVIEW</span><span>CAMERA + MOTION CHECK</span></div>
                <div className="art-sticker"><span>B</span><small>SAFE<br />PLAY</small></div>
              </div>
            </section>

            <section className="mode-section" id="modes">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">CHOOSE YOUR PROTOCOL</span>
                  <h2>How do you want to play?</h2>
                </div>
                <span className="section-index">01 <i /> 03</span>
              </div>
              <div className="mode-grid" role="group" aria-label="Select a game mode">
                {MODES.map((mode) => (
                  <button
                    key={mode.id}
                    className={`mode-card accent-${mode.accent} ${selectedMode === mode.id ? 'selected' : ''}`}
                    type="button"
                    onClick={() => setSelectedMode(mode.id)}
                    aria-pressed={selectedMode === mode.id}
                  >
                    <div className="mode-card-top"><span>{mode.number} <i /> {mode.label}</span><span className="mode-arrow"><ArrowIcon /></span></div>
                    <div className="mode-symbol"><ModeIcon type={mode.icon} /></div>
                    <div className="mode-card-copy">
                      <h3>{mode.title}</h3>
                      <p>{mode.description}</p>
                    </div>
                    <div className="mode-card-foot"><span>{mode.players}</span><span className="select-indicator">{selectedMode === mode.id ? 'SELECTED' : 'SELECT'}</span></div>
                  </button>
                ))}
              </div>
              <div className="selection-note"><span className="selection-pulse" /> SELECTED: <strong>{chosenMode.label}</strong><span className="selection-divider">/</span>{chosenMode.players}<button type="button" onClick={openSetup}>Continue to setup <ArrowIcon /></button></div>
            </section>

            <section className="principles-section">
              <div className="principles-title">
                <span className="section-kicker">MADE FOR SAFE PRACTICE</span>
                <h2>Big game energy.<br /><em>Small setup.</em></h2>
              </div>
              <div className="principles-list">
                <article className="principle-item"><span className="principle-number">A /</span><div><h3>Your phone is the kit.</h3><p>No wearable gear or separate blaster in this prototype. Camera preview stays on this device.</p></div><span className="principle-symbol">⌁</span></article>
                <article className="principle-item"><span className="principle-number">B /</span><div><h3>Hold your ground.</h3><p>Tap only the virtual drone overlays; keep the floor clear and stay in a private, well-lit play space.</p></div><span className="principle-symbol">◎</span></article>
                <article className="principle-item"><span className="principle-number">C /</span><div><h3>Start with a device check.</h3><p>Android 11+ is the target. Advanced AR is optional; camera and sensor fallbacks keep the first test broad.</p></div><span className="principle-symbol">↗</span></article>
              </div>
            </section>
          </main>

          <footer className="site-footer">
            <div className="footer-brand"><BrandMark /><span>BATTLE GROUND AR <small>FIELD SYSTEMS</small></span></div>
            <p>Original concept & interface · Phase 02: local PvE</p>
            <span className="footer-build"><i /> BUILD 0.2.0</span>
          </footer>
        </>
      )}

      {setupOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeSetup()}>
          <section className="setup-dialog" role="dialog" aria-modal="true" aria-labelledby="setup-title">
            <div className="dialog-heading">
              <div>
                <span className="section-kicker">DEVICE CHECK / {chosenMode.label}</span>
                <h2 id="setup-title">Prepare the field.</h2>
                <p>Camera access is requested only when you tap below. This phase keeps the preview on this device.</p>
              </div>
              <button className="dialog-close" type="button" onClick={closeSetup} aria-label="Close setup">×</button>
            </div>

            <div className="setup-status-row">
              <span className={`status-chip ${cameraStatus === 'ready' ? 'is-ready' : ''}`}><i /> {statusLabel}</span>
              <span className={`status-chip ${arSupported ? 'is-ready' : ''}`}><i /> {arSupported === null ? 'AR CHECKING' : arSupported ? 'IMMERSIVE AR FOUND' : 'AR FALLBACK READY'}</span>
            </div>

            <div className="camera-check-panel">
              <div className={`camera-frame ${cameraStatus === 'ready' ? 'has-camera' : ''}`}>
                {cameraStatus === 'ready' ? (
                  <video ref={videoRef} autoPlay muted playsInline aria-label="Local live camera preview" />
                ) : (
                  <div className="camera-placeholder">
                    <div className="camera-crosshair"><span /><i /></div>
                    <span>CAMERA STANDBY</span>
                  </div>
                )}
                <span className="camera-local-tag"><i /> {cameraStatus === 'ready' ? 'LOCAL LIVE VIEW' : 'NO VIDEO SAVED IN THIS DEMO'}</span>
              </div>
              <div className="camera-check-copy">
                <span className="step-number">01 / OPTICS</span>
                <h3>Check your camera</h3>
                <p>We ask for rear-camera access on this device. If a rear camera is unavailable, Android may offer another camera.</p>
                {cameraError && <p className="inline-error" role="alert">{cameraError}</p>}
                <button className="outline-button" type="button" onClick={requestCamera} disabled={cameraStatus === 'checking' || cameraStatus === 'ready'}>
                  {cameraStatus === 'checking' ? 'Requesting permission…' : cameraStatus === 'ready' ? 'Camera connected' : 'Allow camera'}
                  {cameraStatus !== 'ready' && <ArrowIcon />}
                </button>
              </div>
            </div>

            <div className="check-grid">
              <div className="check-card">
                <div className="check-card-head"><span className="step-number">02 / AIM SENSORS</span><span className={`mini-state ${motionStatus === 'ready' ? 'state-ready' : ''}`}>{motionStatus === 'ready' ? 'SIGNAL FOUND' : motionStatus === 'checking' ? 'LISTENING' : motionStatus === 'unsupported' ? 'UNAVAILABLE' : motionStatus === 'denied' ? 'TOUCH FALLBACK' : motionStatus === 'no-signal' ? 'NO READING' : 'NOT TESTED'}</span></div>
                <h3>Turn to aim</h3>
                <p>{motionStatus === 'ready' ? 'Aim sensor is live. Face forward briefly when the mission opens, then turn in place and tilt up or down to track drones at different virtual heights.' : 'Motion drives 360-degree turn-to-aim and vertical flight. Test it now or use tappable targets if the sensor is unavailable.'}</p>
                <button className="quiet-button" type="button" onClick={testMotion} disabled={motionStatus === 'checking'}>{motionStatus === 'checking' ? 'Move your phone gently…' : 'Test turn-to-aim'} <ArrowIcon /></button>
              </div>
              <div className="check-card ar-check-card">
                <div className="check-card-head"><span className="step-number">03 / SPATIAL AR</span><span className="mini-state">NOT IN BUILD</span></div>
                <h3>Room-anchor status</h3>
                <p>{arSupported ? 'WebXR AR is available on this phone, but this prototype does not start an AR session. Drones use motion bearings without room anchors or surface occlusion.' : 'This phone will use the camera plus motion bearings; no room mesh, depth or occlusion is available in this build.'}</p>
                <div className="compatibility-note"><span>ANDROID TARGET</span><strong>11 AND NEWER</strong></div>
              </div>
            </div>

            <label className="safety-check">
              <input type="checkbox" checked={safeSpaceConfirmed} onChange={(event) => setSafeSpaceConfirmed(event.target.checked)} />
              <span className="custom-check" aria-hidden="true"><b /></span>
              <span><strong>My play space is private and clear.</strong><small>I have checked for stairs, glass, pets, water and other people. I will stay in place and stop if the area becomes unsafe.</small></span>
            </label>

            <div className="dialog-footer">
              <span className="phase-note">PHASE 02 / LOCAL TRAINING</span>
              <button className="primary-button" type="button" onClick={startFieldPreview} disabled={!safeSpaceConfirmed || cameraStatus !== 'ready' || motionStatus === 'checking'}>
                {motionStatus === 'checking' ? 'Requesting aim sensor…' : 'Enter camera mission'} <ArrowIcon />
              </button>
            </div>
            <p className="prototype-disclaimer">Targets use motion-based direction only—not an ARCore room mesh, depth or occlusion. No real people or objects are detected; the camera stays on this device.</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
