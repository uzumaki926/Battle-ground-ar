import { useEffect, useRef, useState } from 'react';

const MISSION_SECONDS = 180;

function buildWave(level, modeId = 'solo') {
  const bossWave = modeId === 'scramble'
    ? level === 1 || level % 2 === 0
    : modeId === 'squad'
      ? level % 3 === 0
      : level % 2 === 0;
  const normalPoints = [
    { x: 22, y: 37, type: 'drone' },
    { x: 45, y: 29, type: 'drone' },
    { x: 69, y: 38, type: 'drone' },
    { x: 58, y: 65, type: 'drone' },
    { x: 31, y: 61, type: 'drone' },
  ];
  const points = bossWave
    ? [
        { x: 52, y: 43, type: 'boss' },
        { x: 23, y: 60, type: 'drone' },
        { x: 76, y: 35, type: 'drone' },
        ...(modeId === 'squad' ? [{ x: 44, y: 68, type: 'drone' }] : []),
      ]
    : normalPoints.slice(0, modeId === 'squad' ? 5 : 4);

  return points.map((point, index) => {
    const offset = (level - 1) * 5 + index * 3;
    const hp = point.type === 'boss' ? 8 : 1;
    return {
      id: `${level}-${point.type}-${index}`,
      type: point.type,
      x: Math.max(16, Math.min(84, point.x + (offset % 7) - 3)),
      y: Math.max(24, Math.min(70, point.y + ((offset * 2) % 9) - 4)),
      hp,
      maxHp: hp,
      attackRate: point.type === 'boss' ? 5 : modeId === 'squad' ? 7 : 9,
      attackIn: point.type === 'boss' ? 4 : 7 + (index % 3),
    };
  });
}

function makeNewMission(modeId = 'solo') {
  return {
    modeId,
    phase: 'playing',
    health: 100,
    level: 1,
    kills: 0,
    score: 0,
    shots: 0,
    medkits: 1,
    timeLeft: MISSION_SECONDS,
    targets: buildWave(1, modeId),
  };
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainder = (seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function DroneGlyph() {
  return (
    <svg viewBox="0 0 100 74" aria-hidden="true">
      <path d="M22 25 5 17l-2 6 17 12M78 25l17-8 2 6-17 12M21 47 5 56l3 6 18-10M79 47l16 9-3 6-18-10" />
      <path d="m31 22 19-10 19 10 8 17-8 17-19 8-19-8-8-17z" />
      <path d="m41 31 9-5 9 5v12l-9 5-9-5z" />
      <circle cx="50" cy="37" r="4" />
      <path d="M12 17h8M80 17h8M12 58h8M80 58h8" />
    </svg>
  );
}

function BossGlyph() {
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <path d="M60 5 70 23l21-6 1 22 21 9-14 18 8 21-23 1-11 12-13-16-20 7-6-22-20-8 12-19-7-19 23-4z" />
      <path d="m40 35 20-12 20 12v27L60 74 40 62z" />
      <path d="m51 42 9-5 9 5v12l-9 5-9-5z" />
      <circle cx="60" cy="48" r="4" />
      <path d="M18 50h20M82 50h20M60 5v16M60 78v17" />
      <circle cx="26" cy="50" r="3" />
      <circle cx="94" cy="50" r="3" />
    </svg>
  );
}

function TargetGlyph({ type }) {
  return type === 'boss' ? <BossGlyph /> : <DroneGlyph />;
}

function MissionRadar({ targets }) {
  return (
    <div className="mission-map" aria-label="Schematic radar showing virtual target positions">
      <div className="mission-map-heading"><span>TACTICAL RADAR</span><span>SCREEN SCHEMATIC</span></div>
      <div className="mission-map-display">
        <i className="map-ring map-ring-one" />
        <i className="map-ring map-ring-two" />
        <i className="map-axis map-axis-h" />
        <i className="map-axis map-axis-v" />
        <span className="map-player" title="Player position" />
        {targets.map((target) => (
          <span
            key={target.id}
            className={`map-contact ${target.type === 'boss' ? 'is-boss' : ''}`}
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
          />
        ))}
      </div>
      <div className="mission-map-legend"><span><i className="legend-player" /> YOU</span><span><i className="legend-target" /> VIRTUAL HOSTILE</span></div>
    </div>
  );
}

function MissionTarget({ target, onShoot, pulseId }) {
  const isBoss = target.type === 'boss';
  const health = Math.max(0, (target.hp / target.maxHp) * 100);
  const targetName = isBoss ? 'SIGNAL WARDEN' : 'SCOUT DRONE';

  return (
    <button
      className={`mission-target ${isBoss ? 'target-boss' : 'target-drone'} ${pulseId === target.id ? 'is-pulsed' : ''}`}
      style={{ left: `${target.x}%`, top: `${target.y}%` }}
      type="button"
      onClick={() => onShoot(target.id)}
      aria-label={`Pulse ${targetName}, ${target.hp} hit${target.hp === 1 ? '' : 's'} remaining`}
      title={`Tap to pulse ${targetName}`}
    >
      <span className="target-lock-corner target-lock-tl" />
      <span className="target-lock-corner target-lock-tr" />
      <span className="target-lock-corner target-lock-bl" />
      <span className="target-lock-corner target-lock-br" />
      <span className="target-label"><i /> {targetName}{isBoss ? ' / BOSS' : ''}</span>
      <span className="target-glyph"><TargetGlyph type={target.type} /></span>
      <span className="target-health-track"><i style={{ width: `${health}%` }} /></span>
      <span className="target-hit-prompt">TAP TO PULSE</span>
    </button>
  );
}

function MissionEndCard({ phase, kills, score, onRestart, onExit }) {
  const victory = phase === 'victory';
  return (
    <div className="mission-end-overlay" role="dialog" aria-modal="true" aria-labelledby="mission-end-title">
      <section className="mission-end-card">
        <span className="mission-end-kicker">LOCAL TRAINING / MISSION REPORT</span>
        <h2 id="mission-end-title">{victory ? 'FIELD SECURED' : 'SYSTEMS DOWN'}</h2>
        <p>{victory ? 'Training window complete. Your camera feed stayed on this device.' : 'The signal swarm overwhelmed your shield. Reset and try another run.'}</p>
        <div className="mission-report-stats">
          <span><strong>{kills}</strong><small>ELIMINATIONS</small></span>
          <span><strong>{score}</strong><small>FIELD SCORE</small></span>
        </div>
        <div className="mission-end-actions">
          <button className="mission-restart-button" type="button" onClick={onRestart}>RUN AGAIN</button>
          <button className="mission-exit-button" type="button" onClick={onExit}>BACK TO LOBBY</button>
        </div>
      </section>
    </div>
  );
}

function GameField({ videoRef, chosenMode, onExit }) {
  const [game, setGame] = useState(() => makeNewMission(chosenMode.id));
  const [pulseId, setPulseId] = useState('');
  const [notice, setNotice] = useState('TAG A DRONE OR USE PULSE FIRE');
  const pulseTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    if (game.phase !== 'playing') return undefined;
    const timer = window.setInterval(() => {
      setGame((current) => {
        if (current.phase !== 'playing') return current;
        let incomingDamage = 0;
        const targets = current.targets.map((target) => {
          if (target.attackIn <= 1) {
            incomingDamage += target.type === 'boss' ? 14 : 6;
            return { ...target, attackIn: target.attackRate };
          }
          return { ...target, attackIn: target.attackIn - 1 };
        });
        const health = Math.max(0, current.health - incomingDamage);
        const timeLeft = Math.max(0, current.timeLeft - 1);
        return {
          ...current,
          targets,
          health,
          timeLeft,
          phase: health === 0 ? 'defeat' : timeLeft === 0 ? 'victory' : 'playing',
        };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [game.phase]);

  useEffect(() => () => {
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
  }, []);

  const announce = (text) => {
    setNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 1500);
  };

  const pulseTarget = (targetId) => {
    if (game.phase !== 'playing') return;
    const clickedTarget = game.targets.find((target) => target.id === targetId);
    if (!clickedTarget) return;

    const targetDown = clickedTarget.hp === 1;
    const targetName = clickedTarget.type === 'boss' ? 'WARDEN DOWN' : 'DRONE DOWN';
    const clearsWave = targetDown && game.targets.length === 1;
    const nextLevel = clearsWave ? game.level + 1 : game.level;
    const nextWaveHasBoss = clearsWave && buildWave(nextLevel, game.modeId).some((target) => target.type === 'boss');
    announce(clearsWave
      ? (nextWaveHasBoss ? `WAVE ${nextLevel} / WARDEN INBOUND` : `WAVE ${nextLevel} / DRONE SWARM`)
      : targetDown ? targetName : `PULSE HIT / ${clickedTarget.hp - 1} HITS LEFT`);
    setPulseId(targetId);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPulseId(''), 230);

    setGame((current) => {
      if (current.phase !== 'playing') return current;
      const target = current.targets.find((item) => item.id === targetId);
      if (!target) return current;
      const remainingHp = target.hp - 1;
      let targets;
      let kills = current.kills;
      let score = current.score;
      let medkits = current.medkits;

      if (remainingHp <= 0) {
        targets = current.targets.filter((item) => item.id !== targetId);
        kills += 1;
        score += target.type === 'boss' ? 750 : 125;
        if (target.type === 'boss') medkits = Math.min(3, medkits + 1);
      } else {
        targets = current.targets.map((item) => item.id === targetId ? { ...item, hp: remainingHp } : item);
      }

      let level = current.level;
      if (targets.length === 0) {
        level += 1;
        targets = buildWave(level, current.modeId);
      }

      return { ...current, targets, kills, score, medkits, level, shots: current.shots + 1 };
    });
  };

  const pulseNearest = () => {
    if (!game.targets.length) return;
    const nearest = game.targets.reduce((best, target) => {
      const distance = Math.hypot(target.x - 50, target.y - 48);
      const bestDistance = Math.hypot(best.x - 50, best.y - 48);
      return distance < bestDistance ? target : best;
    }, game.targets[0]);
    pulseTarget(nearest.id);
  };

  const useMedkit = () => {
    if (game.phase !== 'playing' || game.medkits < 1 || game.health >= 100) return;
    setGame((current) => ({
      ...current,
      health: Math.min(100, current.health + 38),
      medkits: current.medkits - 1,
    }));
    announce('MEDKIT APPLIED / SHIELD RESTORED');
  };

  const restartMission = () => {
    setGame(makeNewMission(chosenMode.id));
    announce('WAVE 01 / DRONE SWARM');
  };

  const healthTone = game.health <= 25 ? 'critical' : game.health <= 55 ? 'warning' : 'stable';
  const progress = Math.max(0, Math.min(100, (game.health / 100) * 100));
  const cameraState = videoRef.current?.srcObject ? 'LIVE / LOCAL' : 'CAMERA FEED';

  return (
    <section className="field-screen mission-field" aria-label="Local drone training mission">
      <video ref={videoRef} className="field-camera" autoPlay muted playsInline aria-label="Live local camera background" />
      <div className="field-vignette" aria-hidden="true" />
      <div className="field-grid" aria-hidden="true" />
      <div className="mission-reticle" aria-hidden="true"><i /><i /><b /></div>

      <header className="mission-top-hud">
        <button className="mission-exit" type="button" onClick={onExit} aria-label="Exit training mission">×</button>
        <div className="mission-brand-block">
          <img src="/battle-ground-ar-logo.png" alt="Battle Ground AR" />
          <div><span>LOCAL PVE / {chosenMode.label}</span><strong>WAVE {String(game.level).padStart(2, '0')}</strong></div>
        </div>
        <div className="mission-kill-stat"><strong>{String(game.kills).padStart(2, '0')}</strong><span>ELIMINATIONS</span></div>
        <div className="mission-score-stat"><strong>{String(game.score).padStart(5, '0')}</strong><span>FIELD SCORE</span></div>
        <div className={`mission-health-panel ${healthTone}`}>
          <div className="mission-health-copy"><span>SHIELD / HEALTH</span><strong>{game.health}<i> / 100</i></strong></div>
          <div className="mission-health-track"><i style={{ width: `${progress}%` }} /></div>
        </div>
        <div className="mission-clock"><span>TIME LEFT</span><strong>{formatTime(game.timeLeft)}</strong></div>
      </header>

      <div className="mission-targets" aria-label="Virtual targets">
        {game.targets.map((target) => (
          <MissionTarget key={target.id} target={target} onShoot={pulseTarget} pulseId={pulseId} />
        ))}
      </div>

      <aside className="mission-right-panel">
        <MissionRadar targets={game.targets} />
        <div className="mission-mode-chip"><span>ACTIVE PROTOCOL</span><strong>{chosenMode.title}</strong></div>
      </aside>

      <div className="mission-status-banner" aria-live="polite">
        <i /> {notice || (game.targets.some((target) => target.type === 'boss') ? 'BOSS SIGNAL DETECTED' : 'VIRTUAL DRONE SIGNALS DETECTED')}
      </div>

      <footer className="mission-bottom-hud">
        <div className="mission-safety-copy"><span>VIRTUAL TARGETS ONLY</span><small>Camera stays on this device · no people are detected or targeted</small></div>
        <div className="mission-weapon-readout"><span className="pulse-weapon-icon"><i /><b /></span><span><strong>PULSE / 01</strong><small>ENERGY TAGGER · {game.shots} SHOTS</small></span></div>
        <button className="mission-fire-button" type="button" onClick={pulseNearest} disabled={game.phase !== 'playing' || game.targets.length === 0} aria-label="Fire one pulse at the nearest virtual target">
          <span className="fire-button-rings" aria-hidden="true" />
          <strong>FIRE</strong>
          <small> TAP</small>
        </button>
        <button className="mission-medkit" type="button" onClick={useMedkit} disabled={game.phase !== 'playing' || game.medkits < 1 || game.health >= 100} aria-label={`Use medkit, ${game.medkits} available`}>
          <span className="medkit-cross" aria-hidden="true">+</span>
          <span><strong>MEDKIT</strong><small>{game.medkits} AVAILABLE</small></span>
        </button>
        <div className="mission-camera-status"><i /> {cameraState}</div>
      </footer>

      {game.phase !== 'playing' && (
        <MissionEndCard phase={game.phase} kills={game.kills} score={game.score} onRestart={restartMission} onExit={onExit} />
      )}
    </section>
  );
}

export default GameField;
