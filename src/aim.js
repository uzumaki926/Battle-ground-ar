export const NORMAL_HORIZONTAL_FOV = 88;
export const NORMAL_VERTICAL_FOV = 62;
export const AIM_HORIZONTAL_FOV = 72;
export const AIM_VERTICAL_FOV = 52;
export const NORMAL_HIT_TOLERANCE = 18;
export const AIM_HIT_TOLERANCE = 13;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SQRT_HALF = Math.SQRT1_2;

export function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

export function shortestAngleDelta(target, origin) {
  let delta = normalizeDegrees(target - origin);
  if (delta > 180) delta -= 360;
  return delta;
}

function multiplyQuaternions(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    ax * bw + aw * bx + ay * bz - az * by,
    ay * bw + aw * by + az * bx - ax * bz,
    az * bw + aw * bz + ax * by - ay * bx,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}

function rotateVector(quaternion, vector) {
  const [x, y, z, w] = quaternion;
  const [vx, vy, vz] = vector;
  const ix = w * vx + y * vz - z * vy;
  const iy = w * vy + z * vx - x * vz;
  const iz = w * vz + x * vy - y * vx;
  const iw = -x * vx - y * vy - z * vz;
  return [
    ix * w + iw * -x + iy * -z - iz * -y,
    iy * w + iw * -y + iz * -x - ix * -z,
    iz * w + iw * -z + ix * -y - iy * -x,
  ];
}

// Convert the phone's DeviceOrientation angles into the direction its rear camera faces.
// This follows the standard YXZ device-orientation conversion, then compensates for
// the screen's portrait/landscape rotation before projecting game targets.
export function getCameraPose(event, screenAngle = 0) {
  const { alpha, beta, gamma } = event ?? {};
  if (![alpha, beta, gamma].every((value) => typeof value === 'number' && Number.isFinite(value))) return null;

  const x = beta * DEG_TO_RAD;
  const y = alpha * DEG_TO_RAD;
  const z = -gamma * DEG_TO_RAD;
  const c1 = Math.cos(x / 2);
  const c2 = Math.cos(y / 2);
  const c3 = Math.cos(z / 2);
  const s1 = Math.sin(x / 2);
  const s2 = Math.sin(y / 2);
  const s3 = Math.sin(z / 2);

  let orientation = [
    s1 * c2 * c3 + c1 * s2 * s3,
    c1 * s2 * c3 - s1 * c2 * s3,
    c1 * c2 * s3 - s1 * s2 * c3,
    c1 * c2 * c3 + s1 * s2 * s3,
  ];
  orientation = multiplyQuaternions(orientation, [-SQRT_HALF, 0, 0, SQRT_HALF]);
  const screenRotation = -Number(screenAngle || 0) * DEG_TO_RAD;
  orientation = multiplyQuaternions(orientation, [0, 0, Math.sin(screenRotation / 2), Math.cos(screenRotation / 2)]);

  const [forwardX, forwardY, forwardZ] = rotateVector(orientation, [0, 0, -1]);
  return {
    yaw: normalizeDegrees(Math.atan2(forwardX, -forwardZ) * RAD_TO_DEG),
    pitch: Math.asin(Math.max(-1, Math.min(1, forwardY))) * RAD_TO_DEG,
  };
}

export function targetPoseAtTime(target, seconds = 0) {
  const phase = target.phase ?? 0;
  const orbitWobble = Math.sin(seconds * 0.42 + phase) * (target.orbitWobble ?? 2.4);
  const bob = Math.sin(seconds * (target.bobSpeed ?? 0.68) + phase) * (target.bobAmount ?? 2.2);
  return {
    ...target,
    bearing: normalizeDegrees(target.bearing + (target.orbitRate ?? 0) * seconds + orbitWobble),
    elevation: Math.max(-38, Math.min(38, target.elevation + bob)),
  };
}

export function projectTarget(target, cameraPose, {
  seconds = 0,
  aiming = false,
  sensorReady = true,
} = {}) {
  const movedTarget = targetPoseAtTime(target, seconds);
  if (!sensorReady) {
    const yawDelta = shortestAngleDelta(movedTarget.bearing, cameraPose.yaw);
    const pitchDelta = movedTarget.elevation - cameraPose.pitch;
    const screenX = target.fallbackX ?? 50;
    const fallbackY = target.fallbackY ?? 51;
    const flightOffset = movedTarget.elevation - target.elevation;
    const screenY = Math.max(12, Math.min(86, fallbackY - flightOffset * 0.72));
    return {
      ...movedTarget,
      screenX,
      screenY,
      yawDelta,
      pitchDelta,
      aimDistance: Math.hypot((screenX - 50) * 0.7, (screenY - 51) * 0.7),
      visible: true,
      scale: target.type === 'boss' ? 1.2 : target.scale ?? 1,
    };
  }

  const horizontalFov = aiming ? AIM_HORIZONTAL_FOV : NORMAL_HORIZONTAL_FOV;
  const verticalFov = aiming ? AIM_VERTICAL_FOV : NORMAL_VERTICAL_FOV;
  const yawDelta = shortestAngleDelta(movedTarget.bearing, cameraPose.yaw);
  const pitchDelta = movedTarget.elevation - cameraPose.pitch;
  const visible = Math.abs(yawDelta) <= horizontalFov / 2 && Math.abs(pitchDelta) <= verticalFov / 2;
  const rangeScale = Math.max(0.7, Math.min(1.12, 1.2 - (target.range ?? 5) * 0.045));

  return {
    ...movedTarget,
    screenX: 50 + (yawDelta / horizontalFov) * 72,
    screenY: 51 - (pitchDelta / verticalFov) * 62,
    yawDelta,
    pitchDelta,
    aimDistance: Math.hypot(yawDelta, pitchDelta * 1.15),
    visible,
    scale: target.type === 'boss' ? rangeScale * 1.15 : rangeScale,
  };
}

export function selectReticleTarget(targets, { aiming = false } = {}) {
  const tolerance = aiming ? AIM_HIT_TOLERANCE : NORMAL_HIT_TOLERANCE;
  let nearest = null;

  for (const target of targets) {
    if (!target.visible) continue;
    const assistedTolerance = tolerance + (target.type === 'boss' ? 2 : 0);
    if (target.aimDistance <= assistedTolerance && (!nearest || target.aimDistance < nearest.aimDistance)) {
      nearest = target;
    }
  }

  return nearest;
}

export function radarPosition(target, cameraYaw, seconds = 0) {
  const movedTarget = targetPoseAtTime(target, seconds);
  const relativeBearing = shortestAngleDelta(movedTarget.bearing, cameraYaw) * DEG_TO_RAD;
  return {
    left: 50 + Math.sin(relativeBearing) * 39,
    top: 50 - Math.cos(relativeBearing) * 35,
  };
}
