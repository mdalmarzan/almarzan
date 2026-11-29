import test from "node:test";
import assert from "node:assert/strict";
import {
  FLOOR_PLAN_ZONES,
  computeAmbientLightTargets,
  computeAtmosphereProfile,
  computeBloomTargets,
  computeCameraRigState,
  computeDustParallax,
  computeFloatingParticleMotion,
  computeFloorPlanCameraBlend,
  computeFloorPlanLayout,
  computeFloorTransform,
  computeMultiPlaneParallax,
  computeParallax3DTransform,
  computePointerTilt,
  computeRoomShaderProfile,
  computeScrollParticleDynamics,
  computeWindParticleDynamics,
  computeScrollPercentage,
  computeViewportRigScale,
  getAdjacentRoomId,
  projectFloorPlanPoint3D,
} from "./choreography";
import { computeRoomSoundscapeProfile } from "../audio/soundscape";

test("computeCameraRigState interpolates cleanly between rooms", () => {
  const start = computeCameraRigState(0, null);
  assert.equal(start.activeRoom, "r1");
  assert.equal(start.explodeFactor, 0.45);

  const midArch = computeCameraRigState(0.28, null);
  assert.equal(midArch.activeRoom, "r3");
  assert.ok(midArch.explodeFactor > 0.9, "Room 03 architecture should explode stack");

  const end = computeCameraRigState(1, null);
  assert.equal(end.activeRoom, "r8");
});

test("manual explode override takes precedence over scroll explode", () => {
  const state = computeCameraRigState(0, 1.35);
  assert.equal(state.explodeFactor, 1.35);

  const clamped = computeCameraRigState(0.5, 4.0);
  assert.equal(clamped.explodeFactor, 1.5);
});

test("computeFloorTransform elevates and pulls forward active floor", () => {
  const inactive = computeFloorTransform(3, null, 1.0);
  const active = computeFloorTransform(3, 3, 1.0);

  assert.ok(active.y > inactive.y);
  assert.ok(active.zOffset > inactive.zOffset);
  assert.ok(active.scale > inactive.scale);
  assert.ok(active.emissiveIntensity > inactive.emissiveIntensity);
});

test("computeViewportRigScale scales monotonically from mobile to desktop", () => {
  const mobile = computeViewportRigScale(0);
  const tablet = computeViewportRigScale(1);
  const laptop = computeViewportRigScale(2);
  const desktop = computeViewportRigScale(3);

  assert.ok(mobile.widthScale < tablet.widthScale);
  assert.ok(tablet.widthScale < laptop.widthScale);
  assert.ok(laptop.widthScale < desktop.widthScale);
});

test("computePointerTilt clamps to [-maxDeg, maxDeg]", () => {
  const extreme = computePointerTilt(3.5, -2.5, 8);
  assert.equal(extreme.rotateX, 8);
  assert.equal(extreme.rotateY, 8);

  const center = computePointerTilt(0, 0, 8);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
});

test("computeParallax3DTransform peaks translateZ at center and responds to pointer", () => {
  const centered = computeParallax3DTransform(0, 1);
  const below = computeParallax3DTransform(0.8, 1);
  const above = computeParallax3DTransform(-0.8, 1);

  assert.ok(centered.translateZ > below.translateZ);
  assert.ok(centered.scale > below.scale);
  assert.equal(centered.rotateX, 0);
  assert.ok(below.rotateX < 0);
  assert.ok(above.rotateX > 0);

  const pointerRight = computeParallax3DTransform(0, 1, 0.8, -0.5);
  assert.ok(pointerRight.translateX < 0);
  assert.ok(pointerRight.rotateY > 0);
  assert.ok(pointerRight.rotateX > 0);
});

test("computeMultiPlaneParallax scales offsets proportionally by depth plane", () => {
  const far = computeMultiPlaneParallax(0.8, -0.5, 0.75, 0.4);
  const near = computeMultiPlaneParallax(0.8, -0.5, 0.75, 1.8);

  assert.ok(Math.abs(near.offsetX) > Math.abs(far.offsetX));
  assert.ok(Math.abs(near.offsetY) > Math.abs(far.offsetY));
  assert.ok(Math.abs(near.rotY) > Math.abs(far.rotY));
});

test("computeFloatingParticleMotion returns bounded oscillatory drift", () => {
  const a = computeFloatingParticleMotion(0, 0.5, 0, 1.2);
  const b = computeFloatingParticleMotion(2.5, 0.5, 0.6, 1.2);
  assert.notEqual(a.dx, b.dx);
  assert.ok(Math.abs(b.dy) <= 0.34 * 1.2 + 1e-6);
});

test("computeDustParallax scales linearly with depth layer", () => {
  const far = computeDustParallax(0.5, 0.5);
  const near = computeDustParallax(0.5, 1.5);

  assert.ok(near.offsetY > far.offsetY);
  assert.ok(near.offsetZ > far.offsetZ);
});

test("computeAmbientLightTargets contrasts lit and nocturne modes", () => {
  const lit = computeAmbientLightTargets(true);
  const nocturne = computeAmbientLightTargets(false);

  assert.ok(lit.ambientIntensity > nocturne.ambientIntensity);
  assert.ok(lit.hemiIntensity > nocturne.hemiIntensity);
  assert.ok(lit.envIntensity > nocturne.envIntensity);
  assert.equal(nocturne.ambientIntensity, 0);
});

test("computeAtmosphereProfile follows local dawn, day, dusk, and night periods", () => {
  const night = computeAtmosphereProfile(2);
  const dawn = computeAtmosphereProfile(6.5);
  const day = computeAtmosphereProfile(12);
  const dusk = computeAtmosphereProfile(18.5);

  assert.equal(night.phase, "night");
  assert.equal(dawn.phase, "dawn");
  assert.equal(day.phase, "day");
  assert.equal(dusk.phase, "dusk");
  assert.ok(night.ambientMultiplier < dawn.ambientMultiplier);
  assert.ok(dawn.ambientMultiplier < day.ambientMultiplier);
  assert.notEqual(night.backgroundColor, day.backgroundColor);
  assert.ok(
    computeAmbientLightTargets(true, night.ambientMultiplier).ambientIntensity <
      computeAmbientLightTargets(true, day.ambientMultiplier).ambientIntensity,
  );
  assert.equal(computeAmbientLightTargets(false, day.ambientMultiplier).ambientIntensity, 0);
});

test("computeScrollParticleDynamics spikes on scroll and decays when idle", () => {
  const burst = computeScrollParticleDynamics(0.04, 0, 0.016);
  assert.ok(burst.energy > 0.7);
  assert.ok(burst.opacity > 0.7);
  assert.ok(burst.pointSize > 0.15);

  const decayed = computeScrollParticleDynamics(0, burst.energy, 0.25);
  assert.ok(decayed.energy < burst.energy);
  assert.ok(decayed.radialSpread < burst.radialSpread);
});

test("computeWindParticleDynamics only bursts on rapid travel across distant rooms", () => {
  const distantRapid = computeWindParticleDynamics(0.4, 3, 0.2, 0, 0.016);
  assert.equal(distantRapid.triggered, true);
  assert.equal(distantRapid.direction, 1);
  assert.ok(distantRapid.energy > 0.4);

  const adjacentRapid = computeWindParticleDynamics(0.4, 1, 0.2, 0, 0.016);
  assert.equal(adjacentRapid.triggered, false);
  assert.equal(adjacentRapid.energy, 0);

  const distantSlow = computeWindParticleDynamics(0.4, 3, 1.2, 0, 0.016);
  assert.equal(distantSlow.triggered, false);
  assert.equal(distantSlow.energy, 0);

  const fading = computeWindParticleDynamics(0, 0, 1, distantRapid.energy, 0.2);
  assert.ok(fading.energy < distantRapid.energy);
});

test("computeBloomTargets responds to toggle, ambient mode, and scroll energy", () => {
  const disabled = computeBloomTargets(false, true, 0.8);
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.strength, 0);

  const litIdle = computeBloomTargets(true, true, 0);
  const nocturneScroll = computeBloomTargets(true, false, 0.8);
  assert.equal(litIdle.enabled, true);
  assert.ok(litIdle.strength < 0.2);
  assert.ok(nocturneScroll.strength < 0.34 + 0.8 * 0.16);
  assert.ok(nocturneScroll.strength > litIdle.strength);
  assert.ok(nocturneScroll.threshold < litIdle.threshold);
  assert.ok(nocturneScroll.emissiveMultiplier > litIdle.emissiveMultiplier);
});

test("getAdjacentRoomId and computeScrollPercentage step cleanly across sections", () => {
  assert.equal(getAdjacentRoomId("r1", "prev"), "r1");
  assert.equal(getAdjacentRoomId("r1", "next"), "r2");
  assert.equal(getAdjacentRoomId("r3", "next"), "integrations");
  assert.equal(getAdjacentRoomId("integrations", "next"), "r4");
  assert.equal(getAdjacentRoomId("r8", "next"), "r8");

  assert.equal(computeScrollPercentage(-0.2), 0);
  assert.equal(computeScrollPercentage(0.456), 46);
  assert.equal(computeScrollPercentage(1.4), 100);
});

test("computeRoomShaderProfile transitions cleanly across rooms and reports mode names", () => {
  const r1 = computeRoomShaderProfile(0.0, "r1");
  const r5 = computeRoomShaderProfile(0.6, "r5");
  const r6 = computeRoomShaderProfile(0.74, "r6");

  assert.equal(r1.roomIndex, 0);
  assert.equal(r1.shaderModeName, "BLUEPRINT RINGS");
  assert.equal(r1.primaryColorHex, 0x2ee59d);
  assert.equal(r5.primaryColorHex, 0xa78bfa);
  assert.equal(r5.shaderModeName, "NEURAL LATTICE");
  assert.equal(r6.shaderModeName, "KERNEL TELEMETRY");
  assert.ok(r5.gridWarp > r1.gridWarp);
  assert.ok(r6.waveFrequency > r1.waveFrequency);
});

test("computeRoomSoundscapeProfile returns distinct acoustic frequencies per room", () => {
  const indexRoom = computeRoomSoundscapeProfile("r1", 0);
  const aiRoom = computeRoomSoundscapeProfile("r5", 0.6);
  const kernelRoom = computeRoomSoundscapeProfile("r6", 0.74);

  assert.ok(aiRoom.rootHz > indexRoom.rootHz);
  assert.ok(kernelRoom.rootHz < indexRoom.rootHz);
  assert.ok(aiRoom.filterCutoffHz > kernelRoom.filterCutoffHz);
});

test("computeFloorPlanLayout covers all 9 zones and builds connected corridors", () => {
  assert.equal(FLOOR_PLAN_ZONES.length, 9);
  const layout = computeFloorPlanLayout("r5");
  assert.equal(layout.activeZone.id, "r5");
  assert.equal(layout.corridors.length, 8);
  assert.equal(layout.zones.filter((z) => z.active).length, 1);
});

test("projectFloorPlanPoint3D and computeFloorPlanCameraBlend produce valid 3D coordinates", () => {
  const frontLeft = projectFloorPlanPoint3D({ x: -3, y: 1.5, z: 2 }, -28, 38);
  const rotated = projectFloorPlanPoint3D({ x: -3, y: 1.5, z: 2 }, 32, 38);
  assert.notEqual(frontLeft.x, rotated.x);
  assert.ok(frontLeft.scale > 0);

  const rig = computeCameraRigState(0.28, null);
  const closed = computeFloorPlanCameraBlend(rig, false);
  const opened = computeFloorPlanCameraBlend(rig, true);
  assert.equal(closed.cameraPos.y, rig.cameraPos.y);
  assert.ok(opened.cameraPos.y > rig.cameraPos.y);
});




