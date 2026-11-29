import * as THREE from "three";
import { FLOORS } from "../data";
import { FLOOR_PLAN_ZONES, type ScrollSectionId } from "./choreography";
import type { ProceduralTextureSet } from "./proceduralTextures";
import {
  attachDeckRoomShader,
  createRoomAuraShaderMaterial,
  createRoomDeckUniforms,
  createRoomHorizonShaderMaterial,
  type RoomAuraUniforms,
  type RoomDeckUniforms,
  type RoomHorizonUniforms,
} from "./roomShaders";

export interface BuiltFloorPlate {
  index: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  trimMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  beaconMesh: THREE.Mesh;
}

export interface IntegrationBeacon {
  id: number;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  conduitMat: THREE.MeshStandardMaterial;
  basePos: THREE.Vector3;
}

export interface BuiltFloorPlanZone {
  id: ScrollSectionId;
  group: THREE.Group;
  padMat: THREE.MeshStandardMaterial;
  frameMat: THREE.LineBasicMaterial;
  beaconMesh: THREE.Mesh;
  hitMesh: THREE.Mesh;
  baseBeaconY: number;
}

export interface SpatialSceneRig {
  root: THREE.Group;
  stackGroup: THREE.Group;
  floorPlates: BuiltFloorPlate[];
  gyroGroup: THREE.Group;
  gyroRingOuter: THREE.Mesh;
  gyroRingInner: THREE.Mesh;
  gyroMatOuter: THREE.MeshStandardMaterial;
  gyroMatInner: THREE.MeshStandardMaterial;
  orbitSatellites: THREE.Group;
  viewportRigGroup: THREE.Group;
  viewportScreenGroup: THREE.Group;
  neuralGroup: THREE.Group;
  neuralCore: THREE.Mesh;
  neuralCoreMat: THREE.MeshStandardMaterial;
  neuralNodes: THREE.Mesh[];
  neuralAxonMat: THREE.MeshStandardMaterial;
  systemsGroup: THREE.Group;
  systemsBlades: THREE.Group[];
  stairsGroup: THREE.Group;
  integrationsGroup: THREE.Group;
  integrationBeacons: IntegrationBeacon[];
  floorPlanGroup: THREE.Group;
  floorPlanZones: BuiltFloorPlanZone[];
  floorPlanCorridorMat: THREE.LineBasicMaterial;
  bloomHalos: THREE.Sprite[];
  dustNear: THREE.Points;
  dustNearBasePos: Float32Array;
  dustNearPhase: Float32Array;
  dustFar: THREE.Points;
  floatingParticles: THREE.Points;
  floatingParticleMat: THREE.PointsMaterial;
  floatingParticleBasePos: Float32Array;
  floatingParticlePhase: Float32Array;
  scrollParticles: THREE.Points;
  scrollParticleMat: THREE.PointsMaterial;
  scrollParticleBasePos: Float32Array;
  scrollParticlePhase: Float32Array;
  windParticles: THREE.Points;
  windParticleMat: THREE.PointsMaterial;
  windParticleBasePos: Float32Array;
  windParticlePhase: Float32Array;
  starInstances: THREE.InstancedMesh;
  roomHorizonMesh: THREE.Mesh;
  roomHorizonUniforms: RoomHorizonUniforms;
  roomDeckUniforms: RoomDeckUniforms;
  roomAuraMesh: THREE.Mesh;
  roomAuraUniforms: RoomAuraUniforms;
  dispose: () => void;
}

function createChamferedSlabGeometry(
  width: number,
  depth: number,
  height: number,
  chamfer = 0.28,
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + chamfer, -hd);
  shape.lineTo(hw - chamfer, -hd);
  shape.lineTo(hw, -hd + chamfer);
  shape.lineTo(hw, hd - chamfer);
  shape.lineTo(hw - chamfer, hd);
  shape.lineTo(-hw + chamfer, hd);
  shape.lineTo(-hw, hd - chamfer);
  shape.lineTo(-hw, -hd + chamfer);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

export function buildSpatialScene(
  textures: ProceduralTextureSet,
  _isSoftwareGl: boolean,
): SpatialSceneRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();

  // Shared PBR materials with distinct roughness/metalness contrast
  const chassisDarkMat = track(
    _isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0x273043,
          metalness: 0.65,
          roughness: 0.32,
          roughnessMap: textures.brushedMetalRoughness,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0x273043,
          metalness: 0.65,
          roughness: 0.32,
          roughnessMap: textures.brushedMetalRoughness,
          clearcoat: 0.45,
          clearcoatRoughness: 0.22,
        }),
  );

  const titaniumStrutMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.2,
    }),
  );

  const deckSurfaceMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.floorGridColor,
      roughness: 0.55,
      metalness: 0.2,
    }),
  );

  // ------------------------------------------------------------------
  // 1. THE 6-FLOOR ARCHITECTURAL STACK (Composite 8-part per floor)
  // ------------------------------------------------------------------
  const stackGroup = new THREE.Group();
  root.add(stackGroup);

  const slabGeo = track(createChamferedSlabGeometry(3.4, 2.5, 0.14, 0.3));
  const deckOverlayGeo = track(new THREE.PlaneGeometry(2.9, 2.0));
  deckOverlayGeo.rotateX(-Math.PI / 2);

  const cornerStrutGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12));
  const railTubePoints = [
    new THREE.Vector3(-1.45, 0.02, -1.05),
    new THREE.Vector3(1.45, 0.02, -1.05),
    new THREE.Vector3(1.45, 0.02, 1.05),
    new THREE.Vector3(-1.45, 0.02, 1.05),
  ];
  const railCurve = new THREE.CatmullRomCurve3(railTubePoints, true, "catmullrom", 0.08);
  const railGeo = track(new THREE.TubeGeometry(railCurve, 48, 0.022, 8, true));
  const beaconGeo = track(new THREE.OctahedronGeometry(0.11, 0));
  const hitGeo = track(new THREE.BoxGeometry(3.6, 0.36, 2.7));
  const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));

  const roomDeckUniforms = createRoomDeckUniforms();

  const floorPlates: BuiltFloorPlate[] = [];

  for (let idx = 0; idx < FLOORS.length; idx++) {
    // FLOORS array is ordered L5 -> L0; map logical index 0..5 bottom-to-top
    const floorSpec = FLOORS[FLOORS.length - 1 - idx];
    const floorGroup = new THREE.Group();
    floorGroup.userData.floorIndex = floorSpec.i;

    const accentHex =
      floorSpec.accent === "sg"
        ? 0x2ee59d
        : floorSpec.accent === "uv"
          ? 0xa78bfa
          : 0x64748b;

    const trimMat = track(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.4,
        metalness: 0.65,
        roughness: 0.25,
      }),
    );

    const coreMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x242936,
        emissive: accentHex,
        emissiveIntensity: 0.15,
        metalness: 0.4,
        roughness: 0.55,
      }),
    );

    // Part 1: Chamfered primary architectural slab
    const slabMesh = new THREE.Mesh(slabGeo, chassisDarkMat);
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    floorGroup.add(slabMesh);

    // Part 2: Offset circuit blueprint top deck (prevent z-fighting via +0.085 Y + polygonOffset)
    const deckMat = deckSurfaceMat.clone();
    deckMat.polygonOffset = true;
    deckMat.polygonOffsetFactor = -1;
    deckMat.polygonOffsetUnits = -1;
    attachDeckRoomShader(deckMat, roomDeckUniforms, floorSpec.i);
    track(deckMat);
    const deckMesh = new THREE.Mesh(deckOverlayGeo, deckMat);
    deckMesh.position.y = 0.11;
    floorGroup.add(deckMesh);

    // Part 3: Emissive perimeter conduit tube rail
    const railMesh = new THREE.Mesh(railGeo, trimMat);
    railMesh.position.y = 0.085;
    floorGroup.add(railMesh);

    // Parts 4-7: 4 Precision corner structural columns
    const cornerCoords: [number, number][] = [
      [-1.38, -0.98],
      [1.38, -0.98],
      [1.38, 0.98],
      [-1.38, 0.98],
    ];
    for (const [cx, cz] of cornerCoords) {
      const strut = new THREE.Mesh(cornerStrutGeo, titaniumStrutMat);
      strut.position.set(cx, 0, cz);
      floorGroup.add(strut);
    }

    // Part 8: Floating architectural index beacon crystal on front-right corner
    const beaconMesh = new THREE.Mesh(beaconGeo, trimMat);
    beaconMesh.position.set(1.55, 0.22, 1.15);
    floorGroup.add(beaconMesh);

    // Raycast hit proxy on layer 1
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.layers.set(1);
    hitMesh.userData.floorIndex = floorSpec.i;
    floorGroup.add(hitMesh);

    stackGroup.add(floorGroup);
    floorPlates.push({
      index: floorSpec.i,
      group: floorGroup,
      hitMesh,
      trimMat,
      coreMat,
      beaconMesh,
    });
  }

  // Contact shadow grounding plane below stack
  const contactGeo = track(new THREE.PlaneGeometry(7.2, 7.2));
  contactGeo.rotateX(-Math.PI / 2);
  const contactMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const contactDisc = new THREE.Mesh(contactGeo, contactMat);
  contactDisc.position.y = -2.45;
  stackGroup.add(contactDisc);

  // ------------------------------------------------------------------
  // 2. ORBITAL GYROSCOPE ASSEMBLY (3-part precision gimbal)
  // ------------------------------------------------------------------
  const gyroGroup = new THREE.Group();
  const outerRingGeo = track(new THREE.TorusGeometry(3.35, 0.028, 12, 96));
  const innerRingGeo = track(new THREE.TorusGeometry(2.85, 0.02, 12, 84));
  const gyroMatOuter = track(
    new THREE.MeshStandardMaterial({
      color: 0x2ee59d,
      emissive: 0x2ee59d,
      emissiveIntensity: 0.85,
      metalness: 0.75,
      roughness: 0.2,
    }),
  );
  const gyroMatInner = track(
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.7,
      metalness: 0.75,
      roughness: 0.24,
    }),
  );

  const gyroRingOuter = new THREE.Mesh(outerRingGeo, gyroMatOuter);
  gyroRingOuter.rotation.x = Math.PI * 0.38;
  const gyroRingInner = new THREE.Mesh(innerRingGeo, gyroMatInner);
  gyroRingInner.rotation.y = Math.PI * 0.3;
  gyroGroup.add(gyroRingOuter, gyroRingInner);
  stackGroup.add(gyroGroup);

  // Orbiting 3D geometric satellites around the monolith
  const orbitSatellites = new THREE.Group();
  const satGeo = track(new THREE.IcosahedronGeometry(0.16, 0));
  for (let s = 0; s < 6; s++) {
    const angle = (s / 6) * Math.PI * 2;
    const sat = new THREE.Mesh(satGeo, s % 2 === 0 ? gyroMatOuter : gyroMatInner);
    sat.position.set(Math.cos(angle) * 3.1, ((s % 3) - 1) * 0.9, Math.sin(angle) * 3.1);
    orbitSatellites.add(sat);
  }
  stackGroup.add(orbitSatellites);

  // Architectural 3D floor reference grid below the tower
  const spatialGrid = new THREE.GridHelper(36, 36, 0x2ee59d, 0x1d2536);
  spatialGrid.position.y = -2.65;
  const gridMat = spatialGrid.material as THREE.Material;
  if (gridMat) {
    gridMat.transparent = true;
    gridMat.opacity = 0.34;
    disposables.push(gridMat);
  }
  disposables.push(spatialGrid.geometry);
  root.add(spatialGrid);

  // Room-specific GLSL Shader Horizon Field (0.03 above spatialGrid to prevent z-fighting)
  const roomHorizonGeo = track(new THREE.PlaneGeometry(40, 40, 40, 40));
  roomHorizonGeo.rotateX(-Math.PI / 2);
  const { material: roomHorizonMat, uniforms: roomHorizonUniforms } =
    createRoomHorizonShaderMaterial();
  track(roomHorizonMat);
  const roomHorizonMesh = new THREE.Mesh(roomHorizonGeo, roomHorizonMat);
  roomHorizonMesh.position.y = -2.62;
  roomHorizonMesh.frustumCulled = false;
  root.add(roomHorizonMesh);

  // Room-specific Volumetric Aura Shader Shell wrapping active room focal landmark
  const roomAuraGeo = track(new THREE.CylinderGeometry(2.35, 2.55, 2.85, 48, 12, true));
  const { material: roomAuraMat, uniforms: roomAuraUniforms } =
    createRoomAuraShaderMaterial();
  track(roomAuraMat);
  const roomAuraMesh = new THREE.Mesh(roomAuraGeo, roomAuraMat);
  roomAuraMesh.position.set(1.75, 0.15, 0.0);
  roomAuraMesh.frustumCulled = false;
  root.add(roomAuraMesh);

  // ------------------------------------------------------------------
  // 2b. 3D ARCHITECTURAL FLOOR PLAN BLUEPRINT PLANE (9 room zones at y = -2.58)
  // ------------------------------------------------------------------
  const floorPlanGroup = new THREE.Group();
  floorPlanGroup.position.y = -2.58;
  root.add(floorPlanGroup);

  const floorPlanZones: BuiltFloorPlanZone[] = [];
  const corridorPts: THREE.Vector3[] = [];
  const fpBeaconGeo = track(new THREE.OctahedronGeometry(0.14, 0));
  const fpMastGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8));

  for (const zone of FLOOR_PLAN_ZONES) {
    const zGroup = new THREE.Group();
    zGroup.position.set(zone.blueprintPos.x, 0, zone.blueprintPos.z);

    const accentHex = zone.accent === "uv" ? 0xa78bfa : 0x2ee59d;
    const padGeo = track(createChamferedSlabGeometry(zone.padSize[0], zone.padSize[1], 0.05, 0.16));
    const padMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x161c28,
        emissive: accentHex,
        emissiveIntensity: 0.25,
        metalness: 0.55,
        roughness: 0.35,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    const padMesh = new THREE.Mesh(padGeo, padMat);
    zGroup.add(padMesh);

    const edgesGeo = track(new THREE.EdgesGeometry(padGeo));
    const frameMat = track(
      new THREE.LineBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const frameLines = new THREE.LineSegments(edgesGeo, frameMat);
    frameLines.position.y = 0.012;
    zGroup.add(frameLines);

    const mastHeight = Math.max(0.45, Math.abs(zone.elevationY) * 0.48 + 0.35);
    const mastMesh = new THREE.Mesh(fpMastGeo, titaniumStrutMat);
    mastMesh.scale.y = mastHeight;
    mastMesh.position.y = mastHeight * 0.5 + 0.02;
    zGroup.add(mastMesh);

    const beaconMesh = new THREE.Mesh(fpBeaconGeo, padMat);
    const baseBeaconY = mastHeight + 0.18;
    beaconMesh.position.y = baseBeaconY;
    zGroup.add(beaconMesh);

    const zoneHitGeo = track(new THREE.BoxGeometry(zone.padSize[0] + 0.2, 0.65, zone.padSize[1] + 0.2));
    const zoneHitMesh = new THREE.Mesh(zoneHitGeo, hitMat);
    zoneHitMesh.layers.set(1);
    zoneHitMesh.position.y = 0.25;
    zoneHitMesh.userData.floorPlanRoomId = zone.id;
    zGroup.add(zoneHitMesh);

    floorPlanGroup.add(zGroup);
    corridorPts.push(new THREE.Vector3(zone.blueprintPos.x, 0.04, zone.blueprintPos.z));

    floorPlanZones.push({
      id: zone.id,
      group: zGroup,
      padMat,
      frameMat,
      beaconMesh,
      hitMesh: zoneHitMesh,
      baseBeaconY,
    });
  }

  const corridorGeo = track(new THREE.BufferGeometry().setFromPoints(corridorPts));
  const floorPlanCorridorMat = track(
    new THREE.LineBasicMaterial({
      color: 0x2ee59d,
      transparent: true,
      opacity: 0.42,
    }),
  );
  const corridorLine = new THREE.Line(corridorGeo, floorPlanCorridorMat);
  floorPlanGroup.add(corridorLine);

  // ------------------------------------------------------------------
  // 3. WORK VIEWPORT PROJECTION RIG (Room 04 Landmark - 5 parts)
  // ------------------------------------------------------------------
  const viewportRigGroup = new THREE.Group();
  viewportRigGroup.position.set(2.8, 0.5, -3.4);
  viewportRigGroup.rotation.y = -0.35;
  root.add(viewportRigGroup);

  const viewportScreenGroup = new THREE.Group();
  viewportRigGroup.add(viewportScreenGroup);

  const frameGeo = track(createChamferedSlabGeometry(2.8, 0.14, 1.9, 0.12));
  frameGeo.rotateX(Math.PI / 2);
  const frameMesh = new THREE.Mesh(frameGeo, chassisDarkMat);
  viewportScreenGroup.add(frameMesh);

  const screenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.matrixPlateColor,
      emissive: 0x16382b,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );
  const screenGeo = track(new THREE.PlaneGeometry(2.52, 1.64));
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = 0.095;
  viewportScreenGroup.add(screenMesh);

  // Stand pedestal (grounded at bottom)
  const standStemGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 1.15, 16));
  const standBaseGeo = track(createChamferedSlabGeometry(1.5, 0.9, 0.08, 0.15));
  const standStem = new THREE.Mesh(standStemGeo, titaniumStrutMat);
  standStem.position.set(0, -1.35, -0.15);
  const standBase = new THREE.Mesh(standBaseGeo, chassisDarkMat);
  standBase.position.set(0, -1.9, -0.15);
  viewportRigGroup.add(standStem, standBase);

  // ------------------------------------------------------------------
  // 4. 3D NEURAL TENSOR CORE (Room 05 Landmark - 12+ parts)
  // ------------------------------------------------------------------
  const neuralGroup = new THREE.Group();
  neuralGroup.position.set(-3.0, 1.15, -4.4);
  root.add(neuralGroup);

  const neuralCoreGeo = track(new THREE.IcosahedronGeometry(0.68, 1));
  const neuralCoreMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.55,
      metalness: 0.35,
      roughness: 0.18,
      wireframe: true,
    }),
  );
  const neuralCore = new THREE.Mesh(neuralCoreGeo, neuralCoreMat);
  neuralGroup.add(neuralCore);

  const nodeGeo = track(new THREE.SphereGeometry(0.095, 14, 14));
  const nodeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2ee59d,
      emissive: 0x2ee59d,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.4,
    }),
  );
  const neuralAxonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.4,
      roughness: 0.4,
      metalness: 0.5,
    }),
  );

  const neuralNodes: THREE.Mesh[] = [];
  const nodeOffsets: [number, number, number][] = [
    [-1.4, 0.7, 0.3],
    [-1.4, -0.7, -0.3],
    [0.0, 1.35, 0.4],
    [0.0, -1.35, -0.4],
    [1.4, 0.7, -0.3],
    [1.4, -0.7, 0.3],
  ];
  for (const [nx, ny, nz] of nodeOffsets) {
    const nMesh = new THREE.Mesh(nodeGeo, nodeMat);
    nMesh.position.set(nx, ny, nz);
    neuralGroup.add(nMesh);
    neuralNodes.push(nMesh);

    const axonCurve = new THREE.LineCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(nx, ny, nz),
    );
    const axonGeo = track(new THREE.TubeGeometry(axonCurve, 8, 0.015, 6, false));
    neuralGroup.add(new THREE.Mesh(axonGeo, neuralAxonMat));
  }

  // ------------------------------------------------------------------
  // 5. SUBTERRANEAN KERNEL RACK MATRIX (Room 06 Below Grade)
  // ------------------------------------------------------------------
  const systemsGroup = new THREE.Group();
  systemsGroup.position.set(0, -3.2, -2.2);
  root.add(systemsGroup);

  const bladeGeo = track(createChamferedSlabGeometry(0.45, 1.4, 1.25, 0.08));
  const ledStripGeo = track(new THREE.BoxGeometry(0.32, 0.04, 0.04));
  const ledStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2ee59d,
      emissive: 0x2ee59d,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );

  const systemsBlades: THREE.Group[] = [];
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Group();
    blade.position.set((b - 1.5) * 0.95, 0, 0);
    const body = new THREE.Mesh(bladeGeo, chassisDarkMat);
    const strip = new THREE.Mesh(ledStripGeo, ledStripMat);
    strip.position.set(0, 0.35, 0.74);
    const stripLow = new THREE.Mesh(ledStripGeo, gyroMatInner);
    stripLow.position.set(0, -0.25, 0.74);
    blade.add(body, strip, stripLow);
    systemsGroup.add(blade);
    systemsBlades.push(blade);
  }

  // ------------------------------------------------------------------
  // 6. ASCENDING STAIRCASE MONUMENT (Room 07 Landmark)
  // ------------------------------------------------------------------
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(3.6, -0.6, -2.8);
  stairsGroup.rotation.y = -0.5;
  root.add(stairsGroup);

  const treadGeo = track(createChamferedSlabGeometry(1.1, 0.55, 0.12, 0.06));
  for (let s = 0; s < 5; s++) {
    const stepMesh = new THREE.Mesh(
      treadGeo,
      s === 4 ? gyroMatOuter : s % 2 === 1 ? titaniumStrutMat : chassisDarkMat,
    );
    stepMesh.position.set((s - 2) * 0.42, s * 0.36, -s * 0.25);
    stairsGroup.add(stepMesh);
  }

  // ------------------------------------------------------------------
  // 7. 3D INTEGRATIONS CONSTELLATION & SPLINE CONDUITS (6 nodes)
  // ------------------------------------------------------------------
  const integrationsGroup = new THREE.Group();
  root.add(integrationsGroup);

  const housingGeo = track(new THREE.TorusGeometry(0.28, 0.032, 8, 8));
  const coreDiamondGeo = track(new THREE.OctahedronGeometry(0.14, 0));
  const integrationBeacons: IntegrationBeacon[] = [];

  const beaconCoords: [number, number, number, number][] = [
    [-3.6, 2.5, -1.6, 0xa78bfa],
    [4.4, 2.2, -1.2, 0x2ee59d],
    [3.8, -1.2, -3.2, 0x2ee59d],
    [-3.4, -1.4, -3.4, 0xa78bfa],
    [0.6, 3.6, -4.4, 0x2ee59d],
    [-0.8, -2.5, -4.2, 0xa78bfa],
  ];

  for (let i = 0; i < beaconCoords.length; i++) {
    const [bx, by, bz, hex] = beaconCoords[i];
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);

    const conduitMat = track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.55,
        metalness: 0.65,
        roughness: 0.25,
      }),
    );

    const ring = new THREE.Mesh(housingGeo, titaniumStrutMat);
    const core = new THREE.Mesh(coreDiamondGeo, conduitMat);
    bGroup.add(ring, core);
    integrationsGroup.add(bGroup);

    // Curved 3D energy conduit connecting stack vicinity to integration beacon
    const mid = new THREE.Vector3(bx * 0.45, by * 0.65 + 0.55, bz * 0.45);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, (i - 2.5) * 0.35, -0.5),
      mid,
      new THREE.Vector3(bx, by, bz),
    ]);
    const conduitGeo = track(new THREE.TubeGeometry(curve, 20, 0.016, 6, false));
    integrationsGroup.add(new THREE.Mesh(conduitGeo, conduitMat));

    integrationBeacons.push({
      id: i,
      group: bGroup,
      coreMesh: core,
      conduitMat,
      basePos: new THREE.Vector3(bx, by, bz),
    });
  }

  // Lightweight additive bloom aura sprites (enhances bloom halos on both GPU and software WebGL)
  const bloomHalos: THREE.Sprite[] = [];
  const createHalo = (hex: number, scale: number, baseOpacity: number) => {
    const mat = track(
      new THREE.SpriteMaterial({
        map: textures.dustSprite,
        color: hex,
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scale, scale, 1);
    sprite.userData.baseOpacity = baseOpacity;
    sprite.userData.baseScale = scale;
    bloomHalos.push(sprite);
    return sprite;
  };

  const stackHaloSg = createHalo(0x2ee59d, 5.4, 0.22);
  stackHaloSg.position.set(0, 0.2, 0);
  const stackHaloUv = createHalo(0xa78bfa, 4.2, 0.18);
  stackHaloUv.position.set(0.15, -0.25, 0.2);
  stackGroup.add(stackHaloSg, stackHaloUv);

  const neuralHalo = createHalo(0xa78bfa, 3.6, 0.26);
  neuralGroup.add(neuralHalo);

  for (let i = 0; i < integrationBeacons.length; i++) {
    const beacon = integrationBeacons[i];
    const hex = i % 2 === 0 ? 0xa78bfa : 0x2ee59d;
    const bHalo = createHalo(hex, 1.35, 0.24);
    beacon.group.add(bHalo);
  }

  // ------------------------------------------------------------------
  // 8. FLOATING 3D DUST CLOUD & LUMINOUS FLOATING PARTICLES
  // ------------------------------------------------------------------
  const buildDustLayer = (
    count: number,
    spreadX: number,
    spreadY: number,
    zMin: number,
    zMax: number,
    size: number,
    seed: number,
    opacity = 0.78,
  ) => {
    const positions = new Float32Array(count * 3);
    const basePositions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Deterministic golden-ratio pseudo-random scatter
      const h1 = Math.sin(i * 12.9898 + seed) * 43758.5453;
      const h2 = Math.sin(i * 78.233 + seed * 1.7) * 24634.6345;
      const h3 = Math.sin(i * 39.425 + seed * 2.3) * 19531.2319;
      const rx = h1 - Math.floor(h1);
      const ry = h2 - Math.floor(h2);
      const rz = h3 - Math.floor(h3);

      const px = (rx - 0.5) * spreadX;
      const py = (ry - 0.5) * spreadY;
      const pz = zMin + rz * (zMax - zMin);

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      basePositions[i * 3] = px;
      basePositions[i * 3 + 1] = py;
      basePositions[i * 3 + 2] = pz;
      phases[i] = (rx + ry + rz) * Math.PI * 2;

      if (i % 5 === 0) col.setHex(0x2ee59d);
      else if (i % 7 === 0) col.setHex(0xa78bfa);
      else if (i % 11 === 0) col.setHex(0x7dd3fc);
      else col.setHex(0xdce6f5);

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = track(
      new THREE.PointsMaterial({
        size,
        map: textures.dustSprite,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true,
        sizeAttenuation: true,
      }),
    );

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    return { points, mat, basePositions, phases };
  };

  const dustNearLayer = buildDustLayer(190, 22, 16, 0.5, 7.5, 0.14, 1.3, 0.78);
  const dustFarLayer = buildDustLayer(230, 32, 22, -12.0, 0.5, 0.21, 7.9, 0.72);
  const floatingParticleLayer = buildDustLayer(136, 22, 15, -4.5, 5.8, 0.28, 17.4, 0.88);
  const dustNear = dustNearLayer.points;
  const dustFar = dustFarLayer.points;
  const floatingParticles = floatingParticleLayer.points;
  root.add(dustNear, dustFar, floatingParticles);

  // 8b. SCROLL-TRIGGERED HELICAL PARTICLE SURGE (160 dynamic energy motes)
  const burstCount = 160;
  const scrollParticlePositions = new Float32Array(burstCount * 3);
  const scrollParticleBasePos = new Float32Array(burstCount * 3);
  const scrollParticlePhase = new Float32Array(burstCount);
  const scrollParticleColors = new Float32Array(burstCount * 3);
  const burstCol = new THREE.Color();

  for (let i = 0; i < burstCount; i++) {
    const t = i / burstCount;
    const angle = t * Math.PI * 10;
    const radius = 2.4 + (i % 5) * 0.65;
    const y = (t - 0.5) * 8.5;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 0.8;

    scrollParticleBasePos[i * 3] = x;
    scrollParticleBasePos[i * 3 + 1] = y;
    scrollParticleBasePos[i * 3 + 2] = z;

    scrollParticlePositions[i * 3] = x;
    scrollParticlePositions[i * 3 + 1] = y;
    scrollParticlePositions[i * 3 + 2] = z;

    scrollParticlePhase[i] = angle;

    if (i % 3 === 0) burstCol.setHex(0x2ee59d);
    else if (i % 3 === 1) burstCol.setHex(0xa78bfa);
    else burstCol.setHex(0xe2f8ef);

    scrollParticleColors[i * 3] = burstCol.r;
    scrollParticleColors[i * 3 + 1] = burstCol.g;
    scrollParticleColors[i * 3 + 2] = burstCol.b;
  }

  const scrollParticleGeo = track(new THREE.BufferGeometry());
  scrollParticleGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(scrollParticlePositions, 3),
  );
  scrollParticleGeo.setAttribute(
    "color",
    new THREE.BufferAttribute(scrollParticleColors, 3),
  );

  const scrollParticleMat = track(
    new THREE.PointsMaterial({
      size: 0.14,
      map: textures.dustSprite,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
      sizeAttenuation: true,
    }),
  );

  const scrollParticles = new THREE.Points(scrollParticleGeo, scrollParticleMat);
  scrollParticles.frustumCulled = false;
  root.add(scrollParticles);

  // 8c. SUBTLE ROOM-TRANSITION WIND PARTICLES
  const windCount = 112;
  const windParticlePositions = new Float32Array(windCount * 3);
  const windParticleBasePos = new Float32Array(windCount * 3);
  const windParticlePhase = new Float32Array(windCount);
  const windParticleColors = new Float32Array(windCount * 3);
  const windColor = new THREE.Color();

  for (let i = 0; i < windCount; i++) {
    const phase = i * 2.399963;
    const x = ((i * 37) % windCount) / windCount * 18 - 9;
    const y = Math.sin(phase * 0.73) * 3.8;
    const z = Math.cos(phase * 1.17) * 5.2;
    const idx = i * 3;

    windParticleBasePos[idx] = x;
    windParticleBasePos[idx + 1] = y;
    windParticleBasePos[idx + 2] = z;
    windParticlePositions[idx] = x;
    windParticlePositions[idx + 1] = y;
    windParticlePositions[idx + 2] = z;
    windParticlePhase[i] = phase;

    if (i % 4 === 0) windColor.setHex(0x2ee59d);
    else if (i % 4 === 1) windColor.setHex(0xa78bfa);
    else windColor.setHex(0xe2f8ef);
    windParticleColors[idx] = windColor.r;
    windParticleColors[idx + 1] = windColor.g;
    windParticleColors[idx + 2] = windColor.b;
  }

  const windParticleGeo = track(new THREE.BufferGeometry());
  windParticleGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(windParticlePositions, 3),
  );
  windParticleGeo.setAttribute(
    "color",
    new THREE.BufferAttribute(windParticleColors, 3),
  );

  const windParticleMat = track(
    new THREE.PointsMaterial({
      size: 0.055,
      map: textures.dustSprite,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
      sizeAttenuation: true,
    }),
  );

  const windParticles = new THREE.Points(windParticleGeo, windParticleMat);
  windParticles.frustumCulled = false;
  windParticles.visible = false;
  root.add(windParticles);

  // ------------------------------------------------------------------
  // 9. INSTANCED SPATIAL FIELD (> 80 geometric nodes)
  // ------------------------------------------------------------------
  const starCount = 96;
  const starGeo = track(new THREE.OctahedronGeometry(0.045, 0));
  const starMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.6,
    }),
  );
  const starInstances = new THREE.InstancedMesh(starGeo, starMat, starCount);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  for (let i = 0; i < starCount; i++) {
    const angle = i * 2.39996;
    const radius = 5.5 + (i % 7) * 1.45;
    const y = ((i % 13) - 6) * 1.15;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 1.5);
    const s = 0.65 + (i % 5) * 0.16;
    dummy.scale.setScalar(s);
    dummy.rotation.set(i * 0.4, i * 0.7, 0);
    dummy.updateMatrix();
    starInstances.setMatrixAt(i, dummy.matrix);

    if (i % 5 === 0) cColor.setHex(0x2ee59d);
    else if (i % 7 === 0) cColor.setHex(0xa78bfa);
    else cColor.setHex(0x64748b);
    starInstances.setColorAt(i, cColor);
  }
  starInstances.instanceMatrix.needsUpdate = true;
  if (starInstances.instanceColor) starInstances.instanceColor.needsUpdate = true;
  starInstances.computeBoundingSphere();
  root.add(starInstances);

  return {
    root,
    stackGroup,
    floorPlates,
    gyroGroup,
    gyroRingOuter,
    gyroRingInner,
    gyroMatOuter,
    gyroMatInner,
    orbitSatellites,
    viewportRigGroup,
    viewportScreenGroup,
    neuralGroup,
    neuralCore,
    neuralCoreMat,
    neuralNodes,
    neuralAxonMat,
    systemsGroup,
    systemsBlades,
    stairsGroup,
    integrationsGroup,
    integrationBeacons,
    floorPlanGroup,
    floorPlanZones,
    floorPlanCorridorMat,
    bloomHalos,
    dustNear,
    dustNearBasePos: dustNearLayer.basePositions,
    dustNearPhase: dustNearLayer.phases,
    dustFar,
    floatingParticles,
    floatingParticleMat: floatingParticleLayer.mat,
    floatingParticleBasePos: floatingParticleLayer.basePositions,
    floatingParticlePhase: floatingParticleLayer.phases,
    scrollParticles,
    scrollParticleMat,
    scrollParticleBasePos,
    scrollParticlePhase,
    windParticles,
    windParticleMat,
    windParticleBasePos,
    windParticlePhase,
    starInstances,
    roomHorizonMesh,
    roomHorizonUniforms,
    roomDeckUniforms,
    roomAuraMesh,
    roomAuraUniforms,
    dispose: () => {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
