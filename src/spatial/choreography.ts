export type RoomId = "r1" | "r2" | "r3" | "r4" | "r5" | "r6" | "r7" | "r8";

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface RoomCameraKeyframe {
  roomId: RoomId;
  scrollAt: number;
  cameraPos: Vec3Tuple;
  lookAt: Vec3Tuple;
  stackOffset: Vec3Tuple;
  stackRotY: number;
  defaultExplode: number;
}

export const ROOM_ORDER: RoomId[] = ["r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"];

export const ROOM_KEYFRAMES: RoomCameraKeyframe[] = [
  {
    roomId: "r1",
    scrollAt: 0.0,
    cameraPos: { x: 4.8, y: 2.9, z: 8.6 },
    lookAt: { x: -0.4, y: 0.25, z: 0.0 },
    stackOffset: { x: 1.75, y: 0.1, z: 0.0 },
    stackRotY: -0.48,
    defaultExplode: 0.45,
  },
  {
    roomId: "r2",
    scrollAt: 0.14,
    cameraPos: { x: -4.6, y: 2.3, z: 7.8 },
    lookAt: { x: 0.4, y: 0.2, z: 0.0 },
    stackOffset: { x: -1.6, y: 0.15, z: -0.4 },
    stackRotY: 0.55,
    defaultExplode: 0.58,
  },
  {
    roomId: "r3",
    scrollAt: 0.28,
    cameraPos: { x: 5.4, y: 2.6, z: 7.8 },
    lookAt: { x: -0.35, y: 0.2, z: 0.0 },
    stackOffset: { x: -2.45, y: -0.1, z: -0.3 },
    stackRotY: -0.28,
    defaultExplode: 1.05,
  },
  {
    roomId: "r4",
    scrollAt: 0.44,
    cameraPos: { x: 0.8, y: 1.8, z: 7.4 },
    lookAt: { x: 2.4, y: 0.5, z: -3.2 },
    stackOffset: { x: -4.6, y: -0.4, z: -2.5 },
    stackRotY: 0.85,
    defaultExplode: 0.45,
  },
  {
    roomId: "r5",
    scrollAt: 0.60,
    cameraPos: { x: -2.6, y: 2.2, z: 6.6 },
    lookAt: { x: -2.8, y: 1.2, z: -4.2 },
    stackOffset: { x: 4.5, y: 0.6, z: -3.0 },
    stackRotY: 1.65,
    defaultExplode: 0.65,
  },
  {
    roomId: "r6",
    scrollAt: 0.74,
    cameraPos: { x: 2.2, y: -2.6, z: 6.8 },
    lookAt: { x: 0.0, y: -3.2, z: -2.2 },
    stackOffset: { x: 0.0, y: 3.4, z: -4.5 },
    stackRotY: 2.3,
    defaultExplode: 0.25,
  },
  {
    roomId: "r7",
    scrollAt: 0.88,
    cameraPos: { x: 4.8, y: 1.6, z: 7.2 },
    lookAt: { x: 3.6, y: 0.8, z: -2.8 },
    stackOffset: { x: -4.8, y: -0.2, z: -3.6 },
    stackRotY: 2.9,
    defaultExplode: 0.55,
  },
  {
    roomId: "r8",
    scrollAt: 1.0,
    cameraPos: { x: 0.4, y: 5.0, z: 11.4 },
    lookAt: { x: 0.0, y: 0.2, z: 0.0 },
    stackOffset: { x: -1.6, y: 0.15, z: -1.2 },
    stackRotY: 3.6,
    defaultExplode: 0.75,
  },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export interface CameraRigState {
  cameraPos: Vec3Tuple;
  lookAt: Vec3Tuple;
  stackOffset: Vec3Tuple;
  stackRotY: number;
  explodeFactor: number;
  activeRoom: RoomId;
}

export function computeCameraRigState(
  scrollProgress: number,
  manualExplodeOverride: number | null,
): CameraRigState {
  const p = clamp(scrollProgress, 0, 1);

  let lower = ROOM_KEYFRAMES[0];
  let upper = ROOM_KEYFRAMES[ROOM_KEYFRAMES.length - 1];

  for (let i = 0; i < ROOM_KEYFRAMES.length - 1; i++) {
    const a = ROOM_KEYFRAMES[i];
    const b = ROOM_KEYFRAMES[i + 1];
    if (p >= a.scrollAt && p <= b.scrollAt) {
      lower = a;
      upper = b;
      break;
    }
  }

  const span = Math.max(0.0001, upper.scrollAt - lower.scrollAt);
  const localT = smoothstep((p - lower.scrollAt) / span);

  const cameraPos = lerpVec3(lower.cameraPos, upper.cameraPos, localT);
  const lookAt = lerpVec3(lower.lookAt, upper.lookAt, localT);
  const stackOffset = lerpVec3(lower.stackOffset, upper.stackOffset, localT);
  const stackRotY = lerp(lower.stackRotY, upper.stackRotY, localT);
  const autoExplode = lerp(lower.defaultExplode, upper.defaultExplode, localT);

  const explodeFactor =
    manualExplodeOverride !== null ? clamp(manualExplodeOverride, 0, 1.5) : autoExplode;

  const activeRoom = localT < 0.5 ? lower.roomId : upper.roomId;

  return {
    cameraPos,
    lookAt,
    stackOffset,
    stackRotY,
    explodeFactor,
    activeRoom,
  };
}

export interface FloorTransformTarget {
  y: number;
  zOffset: number;
  scale: number;
  emissiveIntensity: number;
}

export function computeFloorTransform(
  floorIndex: number,
  activeFloor: number | null,
  explodeFactor: number,
): FloorTransformTarget {
  const baseSpacing = 0.34 + explodeFactor * 0.52;
  const centeredIndex = floorIndex - 2.5;
  const isActive = activeFloor === floorIndex;

  return {
    y: centeredIndex * baseSpacing + (isActive ? 0.14 : 0),
    zOffset: isActive ? 0.65 : 0,
    scale: isActive ? 1.06 : 1.0,
    emissiveIntensity: isActive ? 2.1 : 0.85,
  };
}

export function computeViewportRigScale(viewportIndex: number): {
  widthScale: number;
  heightScale: number;
  depthScale: number;
} {
  switch (clamp(Math.round(viewportIndex), 0, 3)) {
    case 0: // Mobile
      return { widthScale: 0.42, heightScale: 1.05, depthScale: 1.0 };
    case 1: // Tablet
      return { widthScale: 0.68, heightScale: 0.96, depthScale: 1.0 };
    case 2: // Laptop
      return { widthScale: 0.96, heightScale: 0.84, depthScale: 1.0 };
    case 3: // Desktop
    default:
      return { widthScale: 1.18, heightScale: 0.88, depthScale: 1.0 };
  }
}

export function computePointerTilt(
  normX: number,
  normY: number,
  maxDeg = 10,
): { rotateX: number; rotateY: number } {
  const cx = clamp(normX, -1, 1);
  const cy = clamp(normY, -1, 1);
  return {
    rotateX: -cy * maxDeg || 0,
    rotateY: cx * maxDeg || 0,
  };
}

export interface Parallax3DResult {
  translateX: number;
  translateY: number;
  translateZ: number;
  rotateX: number;
  rotateY: number;
  scale: number;
}

/**
 * Maps normalized viewport offset (-1 = above center, 0 = centered, +1 = below center)
 * and optional normalized pointer coordinates (-1..+1) into GPU-composited 3D parallax transforms.
 */
export function computeParallax3DTransform(
  viewportOffset: number,
  intensity = 1.0,
  pointerX = 0,
  pointerY = 0,
): Parallax3DResult {
  const v = clamp(viewportOffset, -1, 1);
  const k = clamp(intensity, 0, 2);
  const px = clamp(pointerX, -1, 1);
  const py = clamp(pointerY, -1, 1);

  const centeredness = 1 - Math.abs(v);
  const translateX = -px * 14 * k || 0;
  const translateY = (v * 30 - py * 10) * k || 0;
  const translateZ = centeredness * 34 * k || 0;
  const rotateX = clamp((-v * 6.0 - py * 3.5) * k, -12, 12) || 0;
  const rotateY = clamp(px * 4.8 * k, -12, 12) || 0;
  const scale = 1 + centeredness * 0.024 * k;

  return {
    translateX,
    translateY,
    translateZ,
    rotateX,
    rotateY,
    scale,
  };
}

export interface MultiPlaneParallax {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  rotX: number;
  rotY: number;
}

export function computeMultiPlaneParallax(
  pointerX: number,
  pointerY: number,
  scrollProgress: number,
  planeDepth: number,
): MultiPlaneParallax {
  const px = clamp(pointerX, -1, 1);
  const py = clamp(pointerY, -1, 1);
  const p = clamp(scrollProgress, 0, 1);
  const d = clamp(planeDepth, 0.1, 2.5);

  return {
    offsetX: -px * 0.72 * d || 0,
    offsetY: (-py * 0.48 + (p - 0.5) * 1.4) * d || 0,
    offsetZ: Math.sin(p * Math.PI) * 0.65 * d || 0,
    rotX: -py * 0.09 * d || 0,
    rotY: px * 0.12 * d || 0,
  };
}

export function computeFloatingParticleMotion(
  timeSec: number,
  phase: number,
  scrollEnergy: number,
  depthScale: number,
): { dx: number; dy: number; dz: number } {
  const e = clamp(scrollEnergy, 0, 1);
  const d = clamp(depthScale, 0.2, 2.5);
  const t = timeSec * (0.65 + e * 0.9);
  return {
    dx: Math.sin(t + phase) * 0.28 * d,
    dy: Math.cos(t * 0.82 + phase * 1.37) * 0.34 * d,
    dz: Math.sin(t * 0.55 + phase * 0.73) * 0.22 * d,
  };
}

export function computeDustParallax(
  scrollProgress: number,
  layerDepth: number,
): { offsetY: number; offsetZ: number } {
  const p = clamp(scrollProgress, 0, 1);
  const d = clamp(layerDepth, 0.2, 2.5);
  return {
    offsetY: p * 3.8 * d || 0,
    offsetZ: Math.sin(p * Math.PI) * 1.1 * d || 0,
  };
}

export interface AmbientLightTargets {
  ambientIntensity: number;
  hemiIntensity: number;
  envIntensity: number;
  keyIntensity: number;
  rimIntensity: number;
  exposure: number;
}

export type AtmospherePhase = "dawn" | "day" | "dusk" | "night";

export interface AtmosphereProfile {
  phase: AtmospherePhase;
  ambientMultiplier: number;
  backgroundColor: number;
}

interface AtmosphereKeyframe {
  ambientMultiplier: number;
  backgroundColor: number;
}

const NIGHT_ATMOSPHERE: AtmosphereKeyframe = {
  ambientMultiplier: 0.48,
  backgroundColor: 0x080a12,
};
const DAWN_ATMOSPHERE: AtmosphereKeyframe = {
  ambientMultiplier: 0.72,
  backgroundColor: 0x1a141c,
};
const DAY_ATMOSPHERE: AtmosphereKeyframe = {
  ambientMultiplier: 1,
  backgroundColor: 0x090a0d,
};
const DUSK_ATMOSPHERE: AtmosphereKeyframe = {
  ambientMultiplier: 0.68,
  backgroundColor: 0x1b1218,
};

function interpolateHexColor(from: number, to: number, progress: number): number {
  const t = clamp(progress, 0, 1);
  const r = Math.round(((from >> 16) & 0xff) * (1 - t) + ((to >> 16) & 0xff) * t);
  const g = Math.round(((from >> 8) & 0xff) * (1 - t) + ((to >> 8) & 0xff) * t);
  const b = Math.round((from & 0xff) * (1 - t) + (to & 0xff) * t);
  return (r << 16) | (g << 8) | b;
}

function interpolateAtmosphere(
  from: AtmosphereKeyframe,
  to: AtmosphereKeyframe,
  progress: number,
): Omit<AtmosphereProfile, "phase"> {
  const t = clamp(progress, 0, 1);
  return {
    ambientMultiplier:
      from.ambientMultiplier * (1 - t) + to.ambientMultiplier * t,
    backgroundColor: interpolateHexColor(
      from.backgroundColor,
      to.backgroundColor,
      t,
    ),
  };
}

export function computeAtmosphereProfile(localHour: number): AtmosphereProfile {
  const hour = ((localHour % 24) + 24) % 24;
  if (hour < 5 || hour >= 20) {
    return { phase: "night", ...NIGHT_ATMOSPHERE };
  }
  if (hour < 6) {
    return {
      phase: "dawn",
      ...interpolateAtmosphere(NIGHT_ATMOSPHERE, DAWN_ATMOSPHERE, hour - 5),
    };
  }
  if (hour < 8) {
    return {
      phase: "dawn",
      ...interpolateAtmosphere(DAWN_ATMOSPHERE, DAY_ATMOSPHERE, (hour - 6) / 2),
    };
  }
  if (hour < 17) {
    return { phase: "day", ...DAY_ATMOSPHERE };
  }
  if (hour < 18.5) {
    return {
      phase: "dusk",
      ...interpolateAtmosphere(DAY_ATMOSPHERE, DUSK_ATMOSPHERE, (hour - 17) / 1.5),
    };
  }
  return {
    phase: "dusk",
    ...interpolateAtmosphere(DUSK_ATMOSPHERE, NIGHT_ATMOSPHERE, (hour - 18.5) / 1.5),
  };
}

export function computeAmbientLightTargets(
  ambientEnabled: boolean,
  atmosphereMultiplier = 1,
): AmbientLightTargets {
  if (ambientEnabled) {
    const multiplier = clamp(atmosphereMultiplier, 0, 1);
    return {
      ambientIntensity: 0.72 * multiplier,
      hemiIntensity: 1.45 * multiplier,
      envIntensity: 1.0 * multiplier,
      keyIntensity: 3.0,
      rimIntensity: 1.45,
      exposure: 1.14,
    };
  }
  return {
    ambientIntensity: 0.0,
    hemiIntensity: 0.2,
    envIntensity: 0.22,
    keyIntensity: 1.35,
    rimIntensity: 1.85,
    exposure: 0.92,
  };
}

export interface ScrollParticleDynamics {
  energy: number;
  radialSpread: number;
  swirlSpeed: number;
  pointSize: number;
  opacity: number;
}

export function computeScrollParticleDynamics(
  scrollDelta: number,
  currentEnergy: number,
  deltaSec: number,
): ScrollParticleDynamics {
  const dt = clamp(deltaSec, 0.001, 0.25);
  const impulse = clamp(Math.abs(scrollDelta) * 26, 0, 1);
  const decayed = Math.max(0, clamp(currentEnergy, 0, 1) * Math.exp(-3.2 * dt));
  const energy = clamp(Math.max(decayed, impulse), 0, 1) || 0;

  return {
    energy,
    radialSpread: 1 + energy * 1.35,
    swirlSpeed: 0.25 + energy * 2.4,
    pointSize: 0.11 + energy * 0.14,
    opacity: 0.26 + energy * 0.72,
  };
}

export interface WindParticleDynamics {
  energy: number;
  direction: number;
  pointSize: number;
  opacity: number;
  triggered: boolean;
}

export function computeWindParticleDynamics(
  scrollDelta: number,
  roomDistance: number,
  elapsedSec: number,
  currentEnergy: number,
  deltaSec: number,
): WindParticleDynamics {
  const dt = clamp(deltaSec, 0.001, 0.25);
  const speed = Math.abs(scrollDelta) / Math.max(0.001, elapsedSec);
  const triggered = roomDistance >= 2 && speed >= 0.55;
  const impulse = triggered
    ? clamp(0.42 + Math.min(roomDistance - 2, 4) * 0.08 + Math.min(speed, 2) * 0.08, 0, 0.9)
    : 0;
  const energy = Math.max(
    clamp(currentEnergy, 0, 1) * Math.exp(-2.8 * dt),
    impulse,
  );

  return {
    energy,
    direction: Math.sign(scrollDelta),
    pointSize: 0.055 + energy * 0.09,
    opacity: energy * 0.28,
    triggered,
  };
}

export interface BloomTargets {
  enabled: boolean;
  strength: number;
  radius: number;
  threshold: number;
  emissiveMultiplier: number;
}

export function computeBloomTargets(
  bloomEnabled: boolean,
  ambientLightEnabled: boolean,
  scrollEnergy: number,
): BloomTargets {
  const energy = clamp(scrollEnergy, 0, 1);
  if (!bloomEnabled) {
    return {
      enabled: false,
      strength: 0,
      radius: 0.3,
      threshold: 0.9,
      emissiveMultiplier: 0.85,
    };
  }

  if (ambientLightEnabled) {
    return {
      enabled: true,
      strength: (0.2 + energy * 0.08) * 0.9,
      radius: 0.3,
      threshold: 0.82,
      emissiveMultiplier: 1.08 + energy * 0.1,
    };
  }

  return {
    enabled: true,
    strength: (0.34 + energy * 0.16) * 0.9,
    radius: 0.4,
    threshold: 0.7,
    emissiveMultiplier: 1.2 + energy * 0.15,
  };
}

export const SCROLL_SECTION_ORDER = [
  "r1",
  "r2",
  "r3",
  "integrations",
  "r4",
  "r5",
  "r6",
  "r7",
  "r8",
] as const;

export type ScrollSectionId = (typeof SCROLL_SECTION_ORDER)[number];

export function getAdjacentRoomId(
  currentRoom: string,
  direction: "prev" | "next",
): ScrollSectionId {
  const idx = SCROLL_SECTION_ORDER.indexOf(currentRoom as ScrollSectionId);
  const safeIdx = idx === -1 ? 0 : idx;
  if (direction === "next") {
    return SCROLL_SECTION_ORDER[Math.min(SCROLL_SECTION_ORDER.length - 1, safeIdx + 1)];
  }
  return SCROLL_SECTION_ORDER[Math.max(0, safeIdx - 1)];
}

export function computeScrollPercentage(scrollProgress: number): number {
  return Math.round(clamp(scrollProgress, 0, 1) * 100);
}

export interface RoomShaderProfile {
  roomId: string;
  roomIndex: number;
  shaderModeName: string;
  primaryColorHex: number;
  secondaryColorHex: number;
  waveFrequency: number;
  pulseSpeed: number;
  gridWarp: number;
  shaderIntensity: number;
  auraScale: number;
  auraPos: Vec3Tuple;
}

interface RoomShaderPreset {
  roomId: string;
  scrollAt: number;
  roomIndex: number;
  shaderModeName: string;
  primaryColorHex: number;
  secondaryColorHex: number;
  waveFrequency: number;
  pulseSpeed: number;
  gridWarp: number;
  shaderIntensity: number;
  auraScale: number;
  auraPos: Vec3Tuple;
}

const ROOM_SHADER_PRESETS: RoomShaderPreset[] = [
  {
    roomId: "r1",
    scrollAt: 0.0,
    roomIndex: 0.0,
    shaderModeName: "BLUEPRINT RINGS",
    primaryColorHex: 0x2ee59d,
    secondaryColorHex: 0x1a5f4d,
    waveFrequency: 2.2,
    pulseSpeed: 1.0,
    gridWarp: 0.15,
    shaderIntensity: 0.72,
    auraScale: 1.05,
    auraPos: { x: 1.75, y: 0.15, z: 0.0 },
  },
  {
    roomId: "r2",
    scrollAt: 0.12,
    roomIndex: 1.0,
    shaderModeName: "IDENTITY WAVE",
    primaryColorHex: 0x38bdf8,
    secondaryColorHex: 0x2ee59d,
    waveFrequency: 3.1,
    pulseSpeed: 1.15,
    gridWarp: 0.25,
    shaderIntensity: 0.78,
    auraScale: 1.12,
    auraPos: { x: -1.6, y: 0.2, z: -0.4 },
  },
  {
    roomId: "r3",
    scrollAt: 0.24,
    roomIndex: 2.0,
    shaderModeName: "EXPLODED STRATA",
    primaryColorHex: 0x2ee59d,
    secondaryColorHex: 0xa78bfa,
    waveFrequency: 4.0,
    pulseSpeed: 1.35,
    gridWarp: 0.32,
    shaderIntensity: 0.88,
    auraScale: 1.35,
    auraPos: { x: -2.45, y: 0.1, z: -0.3 },
  },
  {
    roomId: "integrations",
    scrollAt: 0.34,
    roomIndex: 3.0,
    shaderModeName: "CONDUIT INTERFERENCE",
    primaryColorHex: 0x2ee59d,
    secondaryColorHex: 0x60a5fa,
    waveFrequency: 4.8,
    pulseSpeed: 1.55,
    gridWarp: 0.45,
    shaderIntensity: 0.92,
    auraScale: 1.28,
    auraPos: { x: 0.4, y: 0.6, z: -2.2 },
  },
  {
    roomId: "r4",
    scrollAt: 0.46,
    roomIndex: 4.0,
    shaderModeName: "VIEWPORT SCAN",
    primaryColorHex: 0x34d399,
    secondaryColorHex: 0x818cf8,
    waveFrequency: 3.6,
    pulseSpeed: 1.25,
    gridWarp: 0.28,
    shaderIntensity: 0.84,
    auraScale: 1.18,
    auraPos: { x: 2.8, y: 0.5, z: -3.4 },
  },
  {
    roomId: "r5",
    scrollAt: 0.6,
    roomIndex: 5.0,
    shaderModeName: "NEURAL LATTICE",
    primaryColorHex: 0xa78bfa,
    secondaryColorHex: 0x2ee59d,
    waveFrequency: 5.6,
    pulseSpeed: 1.85,
    gridWarp: 0.75,
    shaderIntensity: 0.96,
    auraScale: 1.42,
    auraPos: { x: -3.0, y: 1.15, z: -4.4 },
  },
  {
    roomId: "r6",
    scrollAt: 0.74,
    roomIndex: 6.0,
    shaderModeName: "KERNEL TELEMETRY",
    primaryColorHex: 0x10b981,
    secondaryColorHex: 0x0ea5e9,
    waveFrequency: 6.4,
    pulseSpeed: 1.4,
    gridWarp: 0.2,
    shaderIntensity: 0.88,
    auraScale: 1.24,
    auraPos: { x: 0.0, y: -2.9, z: -2.2 },
  },
  {
    roomId: "r7",
    scrollAt: 0.88,
    roomIndex: 7.0,
    shaderModeName: "STAIR AURORA",
    primaryColorHex: 0x2ee59d,
    secondaryColorHex: 0xc084fc,
    waveFrequency: 3.8,
    pulseSpeed: 1.3,
    gridWarp: 0.52,
    shaderIntensity: 0.9,
    auraScale: 1.2,
    auraPos: { x: 3.6, y: 0.4, z: -2.8 },
  },
  {
    roomId: "r8",
    scrollAt: 1.0,
    roomIndex: 8.0,
    shaderModeName: "HORIZON PULSE",
    primaryColorHex: 0xa78bfa,
    secondaryColorHex: 0x2ee59d,
    waveFrequency: 2.6,
    pulseSpeed: 0.95,
    gridWarp: 0.35,
    shaderIntensity: 0.85,
    auraScale: 1.35,
    auraPos: { x: -1.2, y: 0.2, z: -1.0 },
  },
];

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;

  const r = Math.round(lerp(ar, br, t));
  const g = Math.round(lerp(ag, bg, t));
  const b = Math.round(lerp(ab, bb, t));
  return (r << 16) | (g << 8) | b;
}

export function computeRoomShaderProfile(
  scrollProgress: number,
  activeRoom?: string,
): RoomShaderProfile {
  const p = clamp(scrollProgress, 0, 1);

  let lower = ROOM_SHADER_PRESETS[0];
  let upper = ROOM_SHADER_PRESETS[ROOM_SHADER_PRESETS.length - 1];

  for (let i = 0; i < ROOM_SHADER_PRESETS.length - 1; i++) {
    const a = ROOM_SHADER_PRESETS[i];
    const b = ROOM_SHADER_PRESETS[i + 1];
    if (p >= a.scrollAt && p <= b.scrollAt) {
      lower = a;
      upper = b;
      break;
    }
  }

  const span = Math.max(0.0001, upper.scrollAt - lower.scrollAt);
  const t = smoothstep((p - lower.scrollAt) / span);
  const nearestPreset = t < 0.5 ? lower : upper;
  const matchedPreset = activeRoom
    ? ROOM_SHADER_PRESETS.find((preset) => preset.roomId === activeRoom) ?? nearestPreset
    : nearestPreset;

  return {
    roomId: matchedPreset.roomId,
    roomIndex: lerp(lower.roomIndex, upper.roomIndex, t),
    shaderModeName: matchedPreset.shaderModeName,
    primaryColorHex: lerpColorHex(lower.primaryColorHex, upper.primaryColorHex, t),
    secondaryColorHex: lerpColorHex(lower.secondaryColorHex, upper.secondaryColorHex, t),
    waveFrequency: lerp(lower.waveFrequency, upper.waveFrequency, t),
    pulseSpeed: lerp(lower.pulseSpeed, upper.pulseSpeed, t),
    gridWarp: lerp(lower.gridWarp, upper.gridWarp, t),
    shaderIntensity: lerp(lower.shaderIntensity, upper.shaderIntensity, t),
    auraScale: lerp(lower.auraScale, upper.auraScale, t),
    auraPos: lerpVec3(lower.auraPos, upper.auraPos, t),
  };
}

export interface FloorPlanZoneSpec {
  id: ScrollSectionId;
  code: string;
  title: string;
  wing: string;
  floorLevel: string;
  elevationY: number;
  blueprintPos: Vec3Tuple;
  padSize: [number, number];
  accent: "sg" | "uv";
  shaderModeName: string;
}

export const FLOOR_PLAN_ZONES: FloorPlanZoneSpec[] = [
  {
    id: "r1",
    code: "RM 01",
    title: "INDEX ATRIUM",
    wing: "CENTRAL CORE",
    floorLevel: "L5 · +2.4m",
    elevationY: 2.1,
    blueprintPos: { x: 0.2, y: 0.0, z: 3.0 },
    padSize: [2.2, 1.5],
    accent: "sg",
    shaderModeName: "BLUEPRINT RINGS",
  },
  {
    id: "r2",
    code: "RM 02",
    title: "IDENTITY WING",
    wing: "WEST GALLERY",
    floorLevel: "L4 · +1.6m",
    elevationY: 1.55,
    blueprintPos: { x: -3.3, y: 0.0, z: 1.9 },
    padSize: [2.0, 1.4],
    accent: "sg",
    shaderModeName: "IDENTITY WAVE",
  },
  {
    id: "r3",
    code: "RM 03",
    title: "6-FLOOR STACK",
    wing: "CENTRAL TOWER",
    floorLevel: "L0–L5 · AXIS",
    elevationY: 3.15,
    blueprintPos: { x: -0.65, y: 0.0, z: 0.35 },
    padSize: [2.5, 1.8],
    accent: "uv",
    shaderModeName: "EXPLODED STRATA",
  },
  {
    id: "integrations",
    code: "NODES",
    title: "3D CONDUITS",
    wing: "RING BRIDGE",
    floorLevel: "L3 · +1.1m",
    elevationY: 1.45,
    blueprintPos: { x: 3.25, y: 0.0, z: 1.2 },
    padSize: [1.9, 1.4],
    accent: "sg",
    shaderModeName: "CONDUIT INTERFERENCE",
  },
  {
    id: "r4",
    code: "RM 04",
    title: "WORK LAB",
    wing: "EAST STUDIO",
    floorLevel: "L3 · +0.9m",
    elevationY: 1.75,
    blueprintPos: { x: 3.5, y: 0.0, z: -2.0 },
    padSize: [2.3, 1.6],
    accent: "sg",
    shaderModeName: "VIEWPORT SCAN",
  },
  {
    id: "r5",
    code: "RM 05",
    title: "AI TENSOR BAY",
    wing: "NORTHWEST LAB",
    floorLevel: "L4 · +1.9m",
    elevationY: 2.25,
    blueprintPos: { x: -3.55, y: 0.0, z: -2.35 },
    padSize: [2.3, 1.6],
    accent: "uv",
    shaderModeName: "NEURAL LATTICE",
  },
  {
    id: "r6",
    code: "RM 06",
    title: "KERNEL VAULT",
    wing: "BELOW GRADE",
    floorLevel: "B1 · -1.8m",
    elevationY: -2.95,
    blueprintPos: { x: 0.55, y: 0.0, z: -1.85 },
    padSize: [2.2, 1.5],
    accent: "sg",
    shaderModeName: "KERNEL TELEMETRY",
  },
  {
    id: "r7",
    code: "RM 07",
    title: "STAIR GALLERY",
    wing: "NORTHEAST RAMP",
    floorLevel: "L2 · +0.6m",
    elevationY: 1.55,
    blueprintPos: { x: 3.15, y: 0.0, z: -5.0 },
    padSize: [2.0, 1.4],
    accent: "uv",
    shaderModeName: "STAIR AURORA",
  },
  {
    id: "r8",
    code: "RM 08",
    title: "CONTACT DECK",
    wing: "SOUTH HORIZON",
    floorLevel: "L5 · PANORAMA",
    elevationY: 2.0,
    blueprintPos: { x: -2.15, y: 0.0, z: -5.25 },
    padSize: [2.2, 1.4],
    accent: "sg",
    shaderModeName: "HORIZON PULSE",
  },
];

export interface FloorPlanZoneState extends FloorPlanZoneSpec {
  active: boolean;
  index: number;
}

export function computeFloorPlanLayout(activeRoom: string): {
  zones: FloorPlanZoneState[];
  activeZone: FloorPlanZoneState;
  corridors: Array<{ from: ScrollSectionId; to: ScrollSectionId }>;
} {
  const zones: FloorPlanZoneState[] = FLOOR_PLAN_ZONES.map((zone, index) => ({
    ...zone,
    active: zone.id === activeRoom,
    index,
  }));
  const activeZone = zones.find((z) => z.active) ?? zones[0];
  const corridors: Array<{ from: ScrollSectionId; to: ScrollSectionId }> = [];
  for (let i = 0; i < zones.length - 1; i++) {
    corridors.push({ from: zones[i].id, to: zones[i + 1].id });
  }
  return { zones, activeZone, corridors };
}

export interface ProjectedPoint2D {
  x: number;
  y: number;
  depth: number;
  scale: number;
}

/**
 * Pure 3D yaw + pitch + perspective projection onto SVG coordinates (centered at 260, 155).
 */
export function projectFloorPlanPoint3D(
  pos: Vec3Tuple,
  yawDeg: number,
  pitchDeg: number,
  zoom = 34,
): ProjectedPoint2D {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (clamp(pitchDeg, 12, 80) * Math.PI) / 180;

  // Center around the blueprint centroid z = -1.25
  const cx = pos.x;
  const cy = pos.y;
  const cz = pos.z + 1.25;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = cx * cosY - cz * sinY;
  const rz = cx * sinY + cz * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const py = cy * cosP - rz * sinP;
  const pz = cy * sinP + rz * cosP;

  const cameraDist = 18;
  const perspective = cameraDist / Math.max(4, cameraDist - pz);
  const x = 260 + rx * zoom * perspective;
  const y = 160 - py * zoom * perspective;

  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    depth: Number(pz.toFixed(3)),
    scale: Number(perspective.toFixed(4)),
  };
}

export function computeFloorPlanCameraBlend(
  rig: CameraRigState,
  floorPlanOpen: boolean,
): { cameraPos: Vec3Tuple; lookAt: Vec3Tuple } {
  if (!floorPlanOpen) {
    return { cameraPos: rig.cameraPos, lookAt: rig.lookAt };
  }
  const overviewCam: Vec3Tuple = { x: 0.0, y: 10.2, z: 9.8 };
  const overviewLook: Vec3Tuple = { x: 0.0, y: -1.4, z: -1.5 };
  return {
    cameraPos: lerpVec3(rig.cameraPos, overviewCam, 0.72),
    lookAt: lerpVec3(rig.lookAt, overviewLook, 0.72),
  };
}


