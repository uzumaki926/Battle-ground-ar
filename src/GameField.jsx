import { useEffect, useRef, useState } from 'react';
import {
  AIM_HORIZONTAL_FOV,
  NORMAL_HORIZONTAL_FOV,
  getCameraPose,
  projectTarget,
  radarPosition,
  selectReticleTarget,
  shortestAngleDelta,
} from './aim.js';

const MISSION_SECONDS = 180;

function buildWave(level, modeId = 'solo') {
  const bossWave = modeId === 'scramble'
    ? level === 1 || level % 2 === 0
    : modeId === 'squad'
      ? level % 3 === 0
      : level % 2 === 0;

  const normalPoints = [
    { bearing: 0, elevation: 18, fallbackX: 50, fallbackY: 32 },
    { bearing: 76, elevation: 27, fallbackX: 77, fallbackY: 25 },
    { bearing: 171, elevation: 8, fallbackX: 67, fallbackY: 43 },
    { bearing: 263, elevation: 31, fallbackX: 27, fallbackY: 24 },
    { bearing: 318, elevation: 12, fallbackX: 34, fallbackY: 40 },
  ];
  const bossPoints = [
    { bearing: 0, elevation: 23, type: 'boss', fallbackX: 52, fallbackY: 30 },
    { bearing: 104, elevation: 31, type: 'drone', fallbackX: 23, fallbackY: 24 },
    { bearing: 244, elevation: 14, type: 'drone', fallbackX: 78, fallbackY: 38 },
    ...(modeId === 'squad' ? [{ bearing: 168, elevation: 35, type: 'drone', fallbackX: 44, fallbackY: 20 }] : []),
  ];
  const points = bossWave
    ? bossPoints
    : normalPoints.slice(0, modeId === 'squad' ? 5 : 4);

  return points.map((point, index) => {
    const jitter = level === 1 && index === 0 ? 0 : ((level * 13 + index * 17) % 13) - 6;
    const isBoss = point.type === 'boss';
    const hp = isBoss ? 8 + Math.floor(level / 4) : 1;
    const sign = (level + index) % 2 === 0 ? 1 : -1;

    return {
      id: `${level}-${isBoss ? 'boss' : 'drone'}-${index}`,
      type: point.type ?? 'drone',
      bearing: (point.bearing + jitter + 360) % 360,
      elevation: point.elevation + (((level + index) % 3) - 1) * 3,
      range: isBoss ? 5.2 : 5.5 + ((level + index * 2) % 5),
      orbitRate: sign * (isBoss ? 1.25 : 1.7 + ((level + index) % 4) * 0.45),
      orbitWobble: isBoss ? 1.7 : 3.2,
      bobAmount: isBoss ? 4.5 : 7 + ((level + index) % 3) * 2,
      bobSpeed: 0.72 + ((level + index) % 4) * 0.11,
      phase: ((level * 37 + index * 83) % 360) * (Math.PI / 180),
      fallbackX: point.fallbackX,
      fallbackY: point.fallbackY,
      hp,
      maxHp: hp,
      attackRate: isBoss ? 5 : modeId === 'squad' ? 7 : 9,
      attackIn: isBoss ? 4 : 7 + (index % 3),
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

function TargetGlyph({ type }) {
  const isBoss = type === 'boss';
  return (
    <img
      src={isBoss ? '/assets/warden-boss.webp' : '/assets/scout-drone.webp'}
      alt=""
      aria-hidden="true"
      draggable="false"
      decoding="async"
    />
  );
}

function MissionRadar({ targets, cameraYaw, seconds }) {
  return (
    <div className="mission-map" aria-label="360 degree compass radar of virtual targets">
      <div className="mission-map-heading"><span>360° CONTACT RADAR</span><span>NOT A ROOM SCAN</span></div>
      <div className="mission-map-display">
        <i className="map-ring map-ring-one" />
        <i className="map-ring map-ring-two" />
        <i className="map-axis map-axis-h" />
        <i className="map-axis map-axis-v" />
        <span className="map-north-marker">FWD</span>
        <span className="map-player" title="Player facing direction" />
        {targets.map((target) => {
          const position = radarPosition(target, cameraYaw, seconds);
          return (
            <span
              key={target.id}
              className={`map-contact ${target.type === 'boss' ? 'is-boss' : ''}`}
              style={{ left: `${position.left}%`, top: `${position.top}%` }}
              title={target.type === 'boss' ? 'Virtual boss bearing' : 'Virtual drone bearing'}
            />
          );
        })}
      </div>
      <div className="mission-map-legend"><span><i className="legend-player" /> YOU / FACING</span><span><i className="legend-target" /> HOSTILE BEARING</span></div>
    </div>
  );
}

function MissionTarget({ target, onShoot, pulseId, locked = false }) {
  const isBoss = target.type === 'boss';
  const health = Math.max(0, (target.hp / target.maxHp) * 100);
  const targetName = isBoss ? 'SIGNAL WARDEN' : 'SCOUT DRONE';

  return (
    <button
      className={`mission-target ${isBoss ? 'target-boss' : 'target-drone'} ${pulseId === target.id ? 'is-pulsed' : ''} ${locked ? 'is-aim-locked' : ''}`}
      style={{
        left: `${target.screenX}%`,
        top: `${target.screenY}%`,
        '--target-scale': target.scale,
      }}
      type="button"
      onClick={() => onShoot(target)}
      aria-label={`Shoot ${targetName}, ${target.hp} hit${target.hp === 1 ? '' : 's'} remaining`}
      title={`Tap to fire at ${targetName}`}
    >
      <span className="target-lock-corner target-lock-tl" />
      <span className="target-lock-corner target-lock-tr" />
      <span className="target-lock-corner target-lock-bl" />
      <span className="target-lock-corner target-lock-br" />
      <span className="target-label"><i /> {targetName}{isBoss ? ' / BOSS' : ''}</span>
      <span className="target-glyph"><TargetGlyph type={target.type} /></span>
      <span className="target-health-track"><i style={{ width: `${health}%` }} /></span>
      <span className="target-hit-prompt">TAP TO FIRE</span>
    </button>
  );
}

function WeaponView({ muzzleRef, firing, aiming }) {
  return (
    <div className={`mission-gun ${firing ? 'is-firing' : ''} ${aiming ? 'is-aiming' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 360 180" role="presentation">
        <defs>
          <linearGradient id="weapon-metal" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#a5b8b4" />
            <stop offset=".38" stopColor="#354750" />
            <stop offset="1" stopColor="#11191f" />
          </linearGradient>
          <linearGradient id="weapon-energy" x1="0" x2="1">
            <stop offset="0" stopColor="#65dcff" stopOpacity=".12" />
            <stop offset=".5" stopColor="#a6f3ff" stopOpacity=".95" />
            <stop offset="1" stopColor="#65dcff" stopOpacity=".2" />
          </linearGradient>
        </defs>
        <path className="weapon-barrel" d="M15 43h139l18 10v15H38l-23-7z" />
        <path className="weapon-muzzle" d="M9 40h28v28H9l-7-7V47z" />
        <path className="weapon-rail" d="M40 36h109v7H40zM61 30h66v6H61z" />
        <path className="weapon-sight" d="M79 18h36l7 12H72z" />
        <path className="weapon-body" d="M145 48h95l24 15-8 48-37 20-83-8-20-32 9-29z" />
        <path className="weapon-stock" d="m243 67 74-10 30 9-7 38-38 12-47-7z" />
        <path className="weapon-grip" d="m177 112 42 3-9 54-36-5-13-27z" />
        <path className="weapon-trigger" d="m171 112 27 2-7 17-14-1z" />
        <path className="weapon-core" d="m164 63 48-1 14 24-14 24-48-2-14-23z" />
        <path className="weapon-core-glow" d="m174 70 31 0 10 16-10 16-31 0-10-16z" />
        <path className="weapon-detail" d="M45 53h79M124 73H56M235 64l18 8-9 27h-25M277 75h45M274 89h36" />
        <circle className="weapon-bolt" cx="186" cy="86" r="5" />
      </svg>
      <span ref={muzzleRef} className="weapon-muzzle-anchor" />
      <i className="weapon-muzzle-flash" />
    </div>
  );
}

function MissionEndCard({ phase, kills, score, onRestart, onExit }) {
  const victory = phase === 'victory';
  return (
    <div className="mission-end-overlay" role="dialog" aria-modal="true" aria-labelledby="mission-end-title">
      <section className="mission-end-card">
        <span className="mission-end-kicker">LOCAL TRAINING / MISSION REPORT</span>
        <h2 id="mission-end-title">{victory ? 'FIELD SECURED' : 'SYSTEMS DOWN'}</h2>
        <p>{victory ? 'Training window complete. Your camera feed stayed on this device.' : 'The drone swarm overwhelmed your shield. Reset and re-scan the field.'}</p>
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

function MissionField({ videoRef, chosenMode, onExit }) {
  const [game, setGame] = useState(() => makeNewMission(chosenMode.id));
  const [aimPose, setAimPose] = useState({ yaw: 0, pitch: 0, sensorReady: false, seconds: 0 });
  const [aiming, setAiming] = useState(false);
  const [pulseId, setPulseId] = useState('');
  const [notice, setNotice] = useState('');
  const [firing, setFiring] = useState(false);
  const [shotFx, setShotFx] = useState(null);
  const fieldRef = useRef(null);
  const muzzleRef = useRef(null);
  const pulseTimerRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const firingTimerRef = useRef(null);
  const shotTimerRef = useRef(null);
  const missionStartedRef = useRef(0);
  const sensorRef = useRef({
    source: null,
    baselineYaw: null,
    baselinePitch: null,
    sourceYawOffset: 0,
    sourcePitchOffset: 0,
    lastYaw: null,
    lastPitch: null,
    targetYaw: 0,
    targetPitch: 0,
    yaw: 0,
    pitch: 0,
    ready: false,
  });

  useEffect(() => {
    missionStartedRef.current = performance.now();
    let frameId = 0;
    let lastPublished = 0;

    let absoluteStreamSeen = false;

    const updateOrientation = (event, forceAbsolute = false) => {
      const screenAngle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
      const pose = getCameraPose(event, screenAngle);
      if (!pose) return;

      const source = forceAbsolute || event.absolute === true ? 'absolute' : 'relative';
      if (source === 'absolute') absoluteStreamSeen = true;
      else if (absoluteStreamSeen) return;

      const sensor = sensorRef.current;
      if (sensor.source !== source) {
        sensor.source = source;
        sensor.baselineYaw = pose.yaw;
        sensor.baselinePitch = pose.pitch;
        sensor.sourceYawOffset = sensor.ready ? sensor.yaw : 0;
        sensor.sourcePitchOffset = sensor.ready ? sensor.pitch : 0;
        if (!sensor.ready) {
          sensor.yaw = 0;
          sensor.pitch = 0;
        }
      }

      sensor.lastYaw = pose.yaw;
      sensor.lastPitch = pose.pitch;
      sensor.targetYaw = sensor.sourceYawOffset + shortestAngleDelta(pose.yaw, sensor.baselineYaw);
      sensor.targetPitch = Math.max(-60, Math.min(60, sensor.sourcePitchOffset + pose.pitch - sensor.baselinePitch));
      sensor.ready = true;
    };

    const onOrientation = (event) => updateOrientation(event);
    const onAbsoluteOrientation = (event) => updateOrientation(event, true);

    window.addEventListener('deviceorientation', onOrientation, true);
    window.addEventListener('deviceorientationabsolute', onAbsoluteOrientation, true);

    const updateAim = (now) => {
      if (now - lastPublished >= 50) {
        lastPublished = now;
        const sensor = sensorRef.current;
        if (sensor.ready) {
          sensor.yaw += shortestAngleDelta(sensor.targetYaw, sensor.yaw) * 0.34;
          sensor.pitch += (sensor.targetPitch - sensor.pitch) * 0.34;
        }
        setAimPose({
          yaw: sensor.yaw,
          pitch: sensor.pitch,
          sensorReady: sensor.ready,
          seconds: (now - missionStartedRef.current) / 1000,
        });
      }
      frameId = window.requestAnimationFrame(updateAim);
    };

    frameId = window.requestAnimationFrame(updateAim);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('deviceorientation', onOrientation, true);
      window.removeEventListener('deviceorientationabsolute', onAbsoluteOrientation, true);
    };
  }, []);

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
    if (firingTimerRef.current) window.clearTimeout(firingTimerRef.current);
    if (shotTimerRef.current) window.clearTimeout(shotTimerRef.current);
  }, []);

  const announce = (text) => {
    setNotice(text);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(''), 1700);
  };

  const showShot = (screenX, screenY, hit) => {
    const field = fieldRef.current;
    if (!field) return;
    const fieldRect = field.getBoundingClientRect();
    const muzzleRect = muzzleRef.current?.getBoundingClientRect();
    const startX = muzzleRect ? muzzleRect.left + muzzleRect.width / 2 - fieldRect.left : fieldRect.width * 0.83;
    const startY = muzzleRect ? muzzleRect.top + muzzleRect.height / 2 - fieldRect.top : fieldRect.height * 0.78;
    const endX = (screenX / 100) * fieldRect.width;
    const endY = (screenY / 100) * fieldRect.height;
    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.max(1, Math.hypot(dx, dy));

    setShotFx({
      id: `${Date.now()}-${Math.random()}`,
      startX,
      startY,
      endX,
      endY,
      distance,
      angle: Math.atan2(dy, dx),
      dx,
      dy,
      hit,
    });
    setFiring(true);
    if (firingTimerRef.current) window.clearTimeout(firingTimerRef.current);
    firingTimerRef.current = window.setTimeout(() => setFiring(false), 190);
    if (shotTimerRef.current) window.clearTimeout(shotTimerRef.current);
    shotTimerRef.current = window.setTimeout(() => setShotFx(null), 230);
  };

  const projectedTargets = game.targets.map((target) => projectTarget(target, aimPose, {
    seconds: aimPose.seconds,
    aiming,
    sensorReady: aimPose.sensorReady,
  }));
  const visibleTargets = projectedTargets.filter((target) => target.visible);
  const reticleTarget = selectReticleTarget(visibleTargets, { aiming });
  const hiddenTargets = projectedTargets.filter((target) => !target.visible);
  const offscreenTarget = hiddenTargets.length > 0
    ? hiddenTargets.reduce((nearest, target) => target.aimDistance < nearest.aimDistance ? target : nearest)
    : null;
  const offscreenDirection = offscreenTarget
    ? Math.abs(offscreenTarget.yawDelta) > (aiming ? AIM_HORIZONTAL_FOV : NORMAL_HORIZONTAL_FOV) / 2
      ? { side: offscreenTarget.yawDelta > 0 ? 'right' : 'left', label: `TURN ${offscreenTarget.yawDelta > 0 ? 'RIGHT' : 'LEFT'}` }
      : { side: offscreenTarget.pitchDelta > 0 ? 'top' : 'bottom', label: `LOOK ${offscreenTarget.pitchDelta > 0 ? 'UP' : 'DOWN'}` }
    : null;

  const shootTarget = (projectedTarget) => {
    if (game.phase !== 'playing') return;
    const clickedTarget = game.targets.find((target) => target.id === projectedTarget.id);
    if (!clickedTarget) return;
    showShot(projectedTarget.screenX, projectedTarget.screenY, true);

    const targetDown = clickedTarget.hp <= 1;
    const targetName = clickedTarget.type === 'boss' ? 'WARDEN DOWN' : 'DRONE DOWN';
    const clearsWave = targetDown && game.targets.length === 1;
    const nextLevel = clearsWave ? game.level + 1 : game.level;
    const nextWaveHasBoss = clearsWave && buildWave(nextLevel, game.modeId).some((target) => target.type === 'boss');
    announce(clearsWave
      ? (nextWaveHasBoss ? `WAVE ${nextLevel} / WARDEN INBOUND` : `WAVE ${nextLevel} / DRONE SWARM`)
      : targetDown ? targetName : `HIT CONFIRMED / ${clickedTarget.hp - 1} HITS LEFT`);

    setPulseId(clickedTarget.id);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => setPulseId(''), 230);

    setGame((current) => {
      if (current.phase !== 'playing') return current;
      const target = current.targets.find((item) => item.id === clickedTarget.id);
      if (!target) return current;
      const remainingHp = target.hp - 1;
      let targets;
      let kills = current.kills;
      let score = current.score;
      let medkits = current.medkits;

      if (remainingHp <= 0) {
        targets = current.targets.filter((item) => item.id !== clickedTarget.id);
        kills += 1;
        score += target.type === 'boss' ? 750 : 125;
        if (target.type === 'boss') medkits = Math.min(3, medkits + 1);
      } else {
        targets = current.targets.map((item) => item.id === clickedTarget.id ? { ...item, hp: remainingHp } : item);
      }

      let level = current.level;
      if (targets.length === 0) {
        level += 1;
        targets = buildWave(level, current.modeId);
      }

      return { ...current, targets, kills, score, medkits, level, shots: current.shots + 1 };
    });
  };

  const fireAtReticle = () => {
    if (game.phase !== 'playing') return;
    if (reticleTarget) {
      shootTarget(reticleTarget);
      return;
    }

    showShot(50, 51, false);
    setGame((current) => current.phase === 'playing' ? { ...current, shots: current.shots + 1 } : current);
    announce('SHOT MISSED / CENTER THE SIGHT');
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
    const sensor = sensorRef.current;
    if (sensor.lastYaw !== null && sensor.lastPitch !== null) {
      sensor.baselineYaw = sensor.lastYaw;
      sensor.baselinePitch = sensor.lastPitch;
      sensor.sourceYawOffset = 0;
      sensor.sourcePitchOffset = 0;
      sensor.yaw = 0;
      sensor.pitch = 0;
      sensor.targetYaw = 0;
      sensor.targetPitch = 0;
    }
    missionStartedRef.current = performance.now();
    setAimPose((current) => ({ ...current, yaw: 0, pitch: 0, seconds: 0 }));
    setGame(makeNewMission(chosenMode.id));
    announce('WAVE 01 / TURN TO SCAN');
  };

  const healthTone = game.health <= 25 ? 'critical' : game.health <= 55 ? 'warning' : 'stable';
  const progress = Math.max(0, Math.min(100, (game.health / 100) * 100));
  const cameraState = videoRef.current?.srcObject ? 'LIVE / LOCAL' : 'CAMERA FEED';
  const motionLabel = aimPose.sensorReady ? 'MOTION AIM / LIVE' : 'TOUCH AIM / FALLBACK';

  return (
    <section ref={fieldRef} className={`field-screen mission-field ${aiming ? 'is-aiming' : ''} ${reticleTarget ? 'has-lock' : ''}`} aria-label="360 degree camera-aim drone mission">
      <video ref={videoRef} className="field-camera" autoPlay muted playsInline aria-label="Live local camera background for motion-aim training" />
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
        <div className={`mission-aim-signal ${aimPose.sensorReady ? 'is-ready' : ''}`}><i />{motionLabel}</div>
      </header>

      <div className="mission-targets" aria-label="Virtual drones and boss projected from motion sensors">
        {visibleTargets.map((target) => (
          <MissionTarget key={target.id} target={target} onShoot={shootTarget} pulseId={pulseId} locked={reticleTarget?.id === target.id} />
        ))}
      </div>

      {offscreenDirection && (
        <div className={`mission-turn-cue cue-${offscreenDirection.side}`} aria-live="polite">
          <span aria-hidden="true">{offscreenDirection.side === 'left' ? '◀' : offscreenDirection.side === 'right' ? '▶' : offscreenDirection.side === 'top' ? '▲' : '▼'}</span>
          <strong>{offscreenDirection.label}</strong>
          <small>{offscreenTarget.type === 'boss' ? 'WARDEN' : 'DRONE'} / {Math.round(offscreenTarget.aimDistance)}°</small>
        </div>
      )}

      <aside className="mission-right-panel">
        <MissionRadar targets={game.targets} cameraYaw={aimPose.yaw} seconds={aimPose.seconds} />
        <div className="mission-mode-chip"><span>ACTIVE PROTOCOL</span><strong>{chosenMode.title}</strong></div>
      </aside>

      <div className="mission-status-banner" aria-live="polite">
        <i /> {notice || (reticleTarget ? 'TARGET LOCK / FIRE NOW' : aimPose.sensorReady ? 'TURN TO SCAN / LOOK UP-DOWN / AIM' : 'MOTION SENSOR WAITING / TAP A VISIBLE TARGET')}
      </div>

      <WeaponView muzzleRef={muzzleRef} firing={firing} aiming={aiming} />
      {shotFx && (
        <div className={`mission-shot-fx ${shotFx.hit ? 'shot-hit' : 'shot-miss'}`} key={shotFx.id} aria-hidden="true">
          <span
            className="shot-tracer"
            style={{ left: shotFx.startX, top: shotFx.startY, width: shotFx.distance, transform: `rotate(${shotFx.angle}rad)` }}
          />
          <i
            className="shot-projectile"
            style={{ left: shotFx.startX, top: shotFx.startY, '--shot-distance': `${shotFx.distance}px`, '--shot-dx': `${shotFx.dx}px`, '--shot-dy': `${shotFx.dy}px` }}
          />
          <b className="shot-impact" style={{ left: shotFx.endX, top: shotFx.endY }} />
        </div>
      )}

      <footer className="mission-bottom-hud">
        <div className="mission-safety-copy"><span>VIRTUAL TARGETS ONLY</span><small>Turn in place · keep the room clear</small></div>
        <div className="mission-weapon-readout"><span className="pulse-weapon-icon"><i /><b /></span><span><strong>ARC / 01</strong><small>ENERGY CARBINE · {game.shots} SHOTS</small></span></div>
        <button className={`mission-aim-button ${aiming ? 'is-active' : ''}`} type="button" onClick={() => setAiming((current) => !current)} aria-pressed={aiming} aria-label={aiming ? 'Exit aim zoom' : 'Aim and zoom'}>
          <span className="aim-button-reticle" aria-hidden="true">⊙</span><strong>{aiming ? 'AIM ON' : 'AIM'}</strong>
        </button>
        <button className="mission-fire-button" type="button" onClick={fireAtReticle} disabled={game.phase !== 'playing'} aria-label="Fire at the center reticle">
          <span className="fire-button-rings" aria-hidden="true" />
          <strong>FIRE</strong>
          <small> RETICLE</small>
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

export default MissionField;
