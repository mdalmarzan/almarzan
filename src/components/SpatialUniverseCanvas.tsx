import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import {
  computeAmbientLightTargets,
  computeAtmosphereProfile,
  computeBloomTargets,
  computeCameraRigState,
  computeDustParallax,
  computeFloatingParticleMotion,
  computeFloorPlanCameraBlend,
  computeFloorTransform,
  computeMultiPlaneParallax,
  computeRoomShaderProfile,
  computeScrollParticleDynamics,
  computeWindParticleDynamics,
  computeViewportRigScale,
  ROOM_ORDER,
  type ScrollSectionId,
} from "../spatial/choreography";
import { createProceduralTextures } from "../spatial/proceduralTextures";
import { buildSpatialScene } from "../spatial/sceneBuilders";

export interface SpatialUniverseState {
  scrollProgress: number;
  activeRoom: string;
  activeFloor: number | null;
  activeIntegration: number | null;
  explodeOverride: number | null;
  viewportIndex: number;
  aiTopicIndex: number;
  autoOrbit: boolean;
  wireframe: boolean;
  dustEnabled: boolean;
  ambientLightEnabled: boolean;
  bloomEnabled: boolean;
  shadersEnabled: boolean;
  floorPlanOpen: boolean;
  cameraResetNonce: number;
}

interface SpatialUniverseCanvasProps {
  spatialState: SpatialUniverseState;
  onSelectFloor: (floorIndex: number | null) => void;
  onSelectRoom?: (roomId: ScrollSectionId) => void;
}

const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _shaderPrimaryColor = new THREE.Color();
const _shaderSecondaryColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getLocalHour(): number {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

export function SpatialUniverseCanvas({
  spatialState,
  onSelectFloor,
  onSelectRoom,
}: SpatialUniverseCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(spatialState);
  const onSelectFloorRef = useRef(onSelectFloor);
  const onSelectRoomRef = useRef(onSelectRoom);
  const [contextLost, setContextLost] = useState(false);

  stateRef.current = spatialState;
  onSelectFloorRef.current = onSelectFloor;
  onSelectRoomRef.current = onSelectRoom;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
        preserveDrawingBuffer: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const isLowPowerDevice =
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
      window.matchMedia("(max-width: 700px)").matches;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1.25 : 1.5),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(window.innerWidth, window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    const scene = new THREE.Scene();
    let atmosphereProfile = computeAtmosphereProfile(getLocalHour());
    let lastAtmosphereUpdate = performance.now();
    const backgroundColor = new THREE.Color(atmosphereProfile.backgroundColor);
    const targetBackgroundColor = backgroundColor.clone();
    scene.background = backgroundColor;
    scene.fog = new THREE.FogExp2(backgroundColor, 0.022);

    const camera = new THREE.PerspectiveCamera(
      44,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      120,
    );
    camera.position.set(4.8, 2.9, 8.6);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-point warm/cool lighting rig + ambient fill + stack accent light
    const ambientLight = new THREE.AmbientLight(0xbfd6f6, 0.72);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xbfe0ff, 0x1a2234, 1.45);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, 3.0);
    keyLight.position.set(8, 12, 7);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 512;
      keyLight.shadow.mapSize.height = 512;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 32;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8b5cf6, 1.45);
    rimLight.position.set(-7, 4, -8);
    scene.add(rimLight);

    const stackAccentLight = new THREE.PointLight(0x2ee59d, 5.5, 22, 1.4);
    stackAccentLight.position.set(3.5, 2.8, 4.5);
    scene.add(stackAccentLight);

    const textures = createProceduralTextures(renderer);
    const rig = buildSpatialScene(textures, isSoftwareGl);
    scene.add(rig.root);

    // Post-processing Bloom pipeline on GPUs (skipped on software WebGL for responsive pacing)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, Math.max(1, window.innerHeight)),
        0.46,
        0.45,
        0.68,
      );
      outputPass = new OutputPass();
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      renderer.compile(scene, camera);
    }

    // Raycaster restricted to layer 1 (floor plate proxies + 3D floor plan zone pads)
    _raycaster.layers.set(1);
    const hitTargets = [
      ...rig.floorPlates.map((fp) => fp.hitMesh),
      ...rig.floorPlanZones.map((fz) => fz.hitMesh),
    ];

    let pointerNormX = 0;
    let pointerNormY = 0;
    let hoveredFloor: number | null = null;
    let hoveredPlanRoom: ScrollSectionId | null = null;
    let lastRaycastAt = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerNormX = (e.clientX / w) * 2 - 1;
      pointerNormY = -(e.clientY / h) * 2 + 1;

      const now = performance.now();
      if (now - lastRaycastAt < 60) return;
      lastRaycastAt = now;

      _pointer.set(pointerNormX, pointerNormY);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitTargets, false);
      const firstHit = hits.length > 0 ? hits[0].object : null;
      hoveredFloor =
        firstHit && typeof firstHit.userData.floorIndex === "number"
          ? (firstHit.userData.floorIndex as number)
          : null;
      hoveredPlanRoom =
        firstHit && typeof firstHit.userData.floorPlanRoomId === "string"
          ? (firstHit.userData.floorPlanRoomId as ScrollSectionId)
          : null;
    };

    const handleCanvasClick = (e: MouseEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      _pointer.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (typeof hitObj.userData.floorIndex === "number") {
          const idx = hitObj.userData.floorIndex as number;
          onSelectFloorRef.current(stateRef.current.activeFloor === idx ? null : idx);
        } else if (typeof hitObj.userData.floorPlanRoomId === "string") {
          onSelectRoomRef.current?.(hitObj.userData.floorPlanRoomId as ScrollSectionId);
        }
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    canvas.addEventListener("click", handleCanvasClick);

    const handleResize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer && bloomPass) {
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
      if (composer && bloomPass && stateRef.current.bloomEnabled) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener("resize", handleResize);

    // Snap initial rig state so frame 0 renders centered with zero blank lag
    const initialRig = computeCameraRigState(
      stateRef.current.scrollProgress,
      stateRef.current.explodeOverride,
    );
    camera.position.set(
      initialRig.cameraPos.x,
      initialRig.cameraPos.y,
      initialRig.cameraPos.z,
    );
    const currentLookAt = new THREE.Vector3(
      initialRig.lookAt.x,
      initialRig.lookAt.y,
      initialRig.lookAt.z,
    );
    camera.lookAt(currentLookAt);
    rig.stackGroup.position.set(
      initialRig.stackOffset.x,
      initialRig.stackOffset.y,
      initialRig.stackOffset.z,
    );
    rig.stackGroup.rotation.y = initialRig.stackRotY;
    for (const fp of rig.floorPlates) {
      const ft = computeFloorTransform(
        fp.index,
        stateRef.current.activeFloor,
        initialRig.explodeFactor,
      );
      fp.group.position.y = ft.y;
      fp.group.position.z = ft.zOffset;
    }

    // State tracking for smooth damped transitions
    let lastResetNonce = stateRef.current.cameraResetNonce;
    let orbitPhase = 0;
    let lastWireframe = false;
    let lastTime = performance.now();
    let prevScrollProgress = stateRef.current.scrollProgress;
    let scrollEnergy = 0;
    let scrollSwirlAngle = 0;
    let previousWindRoomIndex = ROOM_ORDER.findIndex(
      (roomId) => roomId === stateRef.current.activeRoom,
    );
    let windOriginRoomIndex = previousWindRoomIndex;
    let windOriginProgress = stateRef.current.scrollProgress;
    let windOriginTime = lastTime;
    let windEnergy = 0;
    let windDirection = 1;
    let windTravel = 0;
    let disposed = false;
    let frameId = 0;
    let lastRenderAt = 0;
    const renderInterval = isLowPowerDevice || isSoftwareGl ? 1000 / 24 : 1000 / 30;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      if (document.hidden) {
        frameId = window.requestAnimationFrame(tick);
        return;
      }
      if (!isSoftwareGl && now - lastRenderAt < renderInterval) {
        frameId = window.requestAnimationFrame(tick);
        return;
      }
      lastRenderAt = now;
      const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;

      if (now - lastAtmosphereUpdate >= 60_000) {
        atmosphereProfile = computeAtmosphereProfile(getLocalHour());
        targetBackgroundColor.setHex(atmosphereProfile.backgroundColor);
        lastAtmosphereUpdate = now;
      }
      backgroundColor.lerp(
        targetBackgroundColor,
        Math.min(1, delta * 0.65),
      );
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(backgroundColor);
      }

      if (s.cameraResetNonce !== lastResetNonce) {
        lastResetNonce = s.cameraResetNonce;
        orbitPhase = 0;
        pointerNormX = 0;
        pointerNormY = 0;
      }

      if (s.wireframe !== lastWireframe) {
        lastWireframe = s.wireframe;
        rig.root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material && !Array.isArray(mesh.material)) {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (
              mat !== rig.neuralCore.material &&
              mat !== rig.roomHorizonMesh.material &&
              mat !== rig.roomAuraMesh.material &&
              "wireframe" in mat
            ) {
              mat.wireframe = s.wireframe;
            }
          }
        });
      }

      const targetRig = computeCameraRigState(s.scrollProgress, s.explodeOverride);
      const blendedView = computeFloorPlanCameraBlend(targetRig, s.floorPlanOpen);

      if (s.autoOrbit) {
        orbitPhase += delta * 0.22;
      }

      // Smooth damped camera tracking with enhanced pointer 3D parallax & optional 3D floor-plan vantage
      const parallaxX = pointerNormX * 0.78;
      const parallaxY = pointerNormY * 0.48;

      _camTarget.set(
        blendedView.cameraPos.x + parallaxX,
        blendedView.cameraPos.y + parallaxY,
        blendedView.cameraPos.z,
      );
      _lookTarget.set(blendedView.lookAt.x, blendedView.lookAt.y, blendedView.lookAt.z);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTarget.x, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTarget.y, 4.5, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTarget.z, 4.5, delta);

      currentLookAt.x = THREE.MathUtils.damp(currentLookAt.x, _lookTarget.x, 5.2, delta);
      currentLookAt.y = THREE.MathUtils.damp(currentLookAt.y, _lookTarget.y, 5.2, delta);
      currentLookAt.z = THREE.MathUtils.damp(currentLookAt.z, _lookTarget.z, 5.2, delta);
      camera.lookAt(currentLookAt);

      // Stack group position & rotation with subtle pitch parallax
      rig.stackGroup.position.x = THREE.MathUtils.damp(
        rig.stackGroup.position.x,
        targetRig.stackOffset.x,
        4.2,
        delta,
      );
      rig.stackGroup.position.y = THREE.MathUtils.damp(
        rig.stackGroup.position.y,
        targetRig.stackOffset.y,
        4.2,
        delta,
      );
      rig.stackGroup.position.z = THREE.MathUtils.damp(
        rig.stackGroup.position.z,
        targetRig.stackOffset.z,
        4.2,
        delta,
      );
      rig.stackGroup.rotation.x = THREE.MathUtils.damp(
        rig.stackGroup.rotation.x,
        pointerNormY * 0.08,
        4.2,
        delta,
      );
      rig.stackGroup.rotation.y = THREE.MathUtils.damp(
        rig.stackGroup.rotation.y,
        targetRig.stackRotY + orbitPhase + pointerNormX * 0.1,
        4.0,
        delta,
      );

      const bloomTargets = computeBloomTargets(
        s.bloomEnabled,
        s.ambientLightEnabled,
        scrollEnergy,
      );

      // Individual 6-floor plate kinematics
      const effectiveFloor = s.activeFloor !== null ? s.activeFloor : hoveredFloor;
      for (const fp of rig.floorPlates) {
        const ft = computeFloorTransform(fp.index, effectiveFloor, targetRig.explodeFactor);
        fp.group.position.y = THREE.MathUtils.damp(fp.group.position.y, ft.y, 6.5, delta);
        fp.group.position.z = THREE.MathUtils.damp(fp.group.position.z, ft.zOffset, 6.5, delta);
        const sc = THREE.MathUtils.damp(fp.group.scale.x, ft.scale, 6.5, delta);
        fp.group.scale.setScalar(sc);
        fp.trimMat.emissiveIntensity = THREE.MathUtils.damp(
          fp.trimMat.emissiveIntensity,
          ft.emissiveIntensity * bloomTargets.emissiveMultiplier,
          6.0,
          delta,
        );
        fp.beaconMesh.rotation.y += delta * (effectiveFloor === fp.index ? 2.4 : 0.7);
      }

      // Orbital gyroscope & satellite motion
      rig.gyroRingOuter.rotation.z += delta * 0.28;
      rig.gyroRingInner.rotation.x -= delta * 0.36;
      rig.orbitSatellites.rotation.y += delta * 0.32;
      rig.orbitSatellites.position.y = Math.sin(now * 0.0011) * 0.18;

      // Room 04 Viewport Projection Rig aspect morph
      const vpScale = computeViewportRigScale(s.viewportIndex);
      rig.viewportScreenGroup.scale.x = THREE.MathUtils.damp(
        rig.viewportScreenGroup.scale.x,
        vpScale.widthScale,
        6.0,
        delta,
      );
      rig.viewportScreenGroup.scale.y = THREE.MathUtils.damp(
        rig.viewportScreenGroup.scale.y,
        vpScale.heightScale,
        6.0,
        delta,
      );
      rig.viewportRigGroup.rotation.y = THREE.MathUtils.damp(
        rig.viewportRigGroup.rotation.y,
        -0.35 + pointerNormX * 0.16,
        4.0,
        delta,
      );

      // Multi-plane 3D parallax targets across depth layers
      const starPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 0.35);
      const neuralPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 0.75);
      const systemsPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 0.85);
      const stairsPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 0.95);
      const integPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 1.1);
      const nearDustPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 1.55);
      const floatingPlane = computeMultiPlaneParallax(pointerNormX, pointerNormY, s.scrollProgress, 1.95);

      // Room 05 Neural Tensor Core animation + depth parallax
      rig.neuralCore.rotation.y += delta * 0.45;
      rig.neuralCore.rotation.x += delta * 0.22;
      rig.neuralGroup.position.x = THREE.MathUtils.damp(rig.neuralGroup.position.x, -3.0 + neuralPlane.offsetX * 0.55, 4.0, delta);
      rig.neuralGroup.position.y = THREE.MathUtils.damp(rig.neuralGroup.position.y, 1.15 + neuralPlane.offsetY * 0.45, 4.0, delta);
      rig.neuralGroup.rotation.x = THREE.MathUtils.damp(rig.neuralGroup.rotation.x, neuralPlane.rotX, 4.0, delta);
      rig.neuralGroup.rotation.y = THREE.MathUtils.damp(rig.neuralGroup.rotation.y, neuralPlane.rotY, 4.0, delta);
      for (let i = 0; i < rig.neuralNodes.length; i++) {
        const node = rig.neuralNodes[i];
        const isTopicNode = i === s.aiTopicIndex % rig.neuralNodes.length;
        const targetNodeScale = isTopicNode ? 1.65 : 1.0;
        const ns = THREE.MathUtils.damp(node.scale.x, targetNodeScale, 7.0, delta);
        node.scale.setScalar(ns);
      }

      // Room 06 Subterranean Kernel Rack subtle hover oscillation + parallax
      rig.systemsGroup.position.x = THREE.MathUtils.damp(rig.systemsGroup.position.x, systemsPlane.offsetX * 0.45, 4.0, delta);
      rig.systemsGroup.position.y = THREE.MathUtils.damp(rig.systemsGroup.position.y, -3.2 + systemsPlane.offsetY * 0.35, 4.0, delta);
      for (let i = 0; i < rig.systemsBlades.length; i++) {
        const blade = rig.systemsBlades[i];
        blade.position.y = Math.sin(now * 0.0014 + i * 1.1) * 0.06;
      }

      // Room 07 Ascending Stairs float rotation + parallax
      rig.stairsGroup.position.x = THREE.MathUtils.damp(rig.stairsGroup.position.x, 3.6 + stairsPlane.offsetX * 0.5, 4.0, delta);
      rig.stairsGroup.position.y = THREE.MathUtils.damp(rig.stairsGroup.position.y, -0.6 + stairsPlane.offsetY * 0.4, 4.0, delta);
      rig.stairsGroup.rotation.y = -0.5 + Math.sin(now * 0.0007) * 0.12 + stairsPlane.rotY * 0.6;

      // Instanced star field gentle drift + multi-plane parallax
      rig.starInstances.rotation.y += delta * 0.035;
      rig.starInstances.position.x = THREE.MathUtils.damp(rig.starInstances.position.x, starPlane.offsetX, 3.5, delta);
      rig.starInstances.position.y = THREE.MathUtils.damp(rig.starInstances.position.y, -s.scrollProgress * 1.3 + starPlane.offsetY * 0.5, 3.5, delta);

      // Integrations constellation parallax
      rig.integrationsGroup.position.x = THREE.MathUtils.damp(rig.integrationsGroup.position.x, integPlane.offsetX * 0.5, 4.0, delta);
      rig.integrationsGroup.position.y = THREE.MathUtils.damp(rig.integrationsGroup.position.y, integPlane.offsetY * 0.35, 4.0, delta);

      // Floating 3D dust cloud + dedicated luminous floating particles (zero-GC in-place motion)
      rig.dustNear.visible = s.dustEnabled;
      rig.dustFar.visible = s.dustEnabled;
      rig.floatingParticles.visible = s.dustEnabled;
      if (s.dustEnabled) {
        const timeSec = now * 0.001;
        const nearP = computeDustParallax(s.scrollProgress, 1.55);
        const farP = computeDustParallax(s.scrollProgress, 0.65);

        rig.dustNear.position.y = THREE.MathUtils.damp(
          rig.dustNear.position.y,
          nearP.offsetY + nearDustPlane.offsetY * 0.65,
          4.0,
          delta,
        );
        rig.dustNear.position.x = THREE.MathUtils.damp(
          rig.dustNear.position.x,
          nearDustPlane.offsetX * 0.75,
          4.0,
          delta,
        );
        rig.dustNear.position.z = THREE.MathUtils.damp(
          rig.dustNear.position.z,
          nearP.offsetZ + nearDustPlane.offsetZ * 0.4,
          4.0,
          delta,
        );
        rig.dustNear.rotation.y += delta * 0.024;

        const dnAttr = rig.dustNear.geometry.getAttribute("position") as THREE.BufferAttribute;
        const dnArr = dnAttr.array as Float32Array;
        const dnBase = rig.dustNearBasePos;
        const dnPhase = rig.dustNearPhase;
        for (let i = 0; i < dnPhase.length; i++) {
          const idx = i * 3;
          const m = computeFloatingParticleMotion(timeSec, dnPhase[i], scrollEnergy, 0.68);
          dnArr[idx] = dnBase[idx] + m.dx;
          dnArr[idx + 1] = dnBase[idx + 1] + m.dy;
          dnArr[idx + 2] = dnBase[idx + 2] + m.dz;
        }
        dnAttr.needsUpdate = true;

        rig.dustFar.position.y = THREE.MathUtils.damp(
          rig.dustFar.position.y,
          farP.offsetY + Math.cos(now * 0.0003) * 0.16 - pointerNormY * 0.22,
          3.5,
          delta,
        );
        rig.dustFar.position.x = THREE.MathUtils.damp(
          rig.dustFar.position.x,
          -pointerNormX * 0.28,
          3.5,
          delta,
        );
        rig.dustFar.rotation.y -= delta * 0.012;

        // Dedicated luminous foreground/midground floating particle swarm
        rig.floatingParticles.position.x = THREE.MathUtils.damp(
          rig.floatingParticles.position.x,
          floatingPlane.offsetX,
          4.2,
          delta,
        );
        rig.floatingParticles.position.y = THREE.MathUtils.damp(
          rig.floatingParticles.position.y,
          nearP.offsetY * 0.8 + floatingPlane.offsetY * 0.75,
          4.2,
          delta,
        );
        rig.floatingParticles.position.z = THREE.MathUtils.damp(
          rig.floatingParticles.position.z,
          floatingPlane.offsetZ * 0.55,
          4.2,
          delta,
        );
        rig.floatingParticleMat.size = THREE.MathUtils.damp(
          rig.floatingParticleMat.size,
          0.27 + scrollEnergy * 0.1 + (s.bloomEnabled ? 0.03 : 0),
          6.0,
          delta,
        );
        rig.floatingParticleMat.opacity = THREE.MathUtils.damp(
          rig.floatingParticleMat.opacity,
          0.84 + scrollEnergy * 0.16,
          6.0,
          delta,
        );

        const fpAttr = rig.floatingParticles.geometry.getAttribute("position") as THREE.BufferAttribute;
        const fpArr = fpAttr.array as Float32Array;
        const fpBase = rig.floatingParticleBasePos;
        const fpPhase = rig.floatingParticlePhase;
        for (let i = 0; i < fpPhase.length; i++) {
          const idx = i * 3;
          const m = computeFloatingParticleMotion(timeSec, fpPhase[i], scrollEnergy, 1.25);
          fpArr[idx] = fpBase[idx] + m.dx;
          fpArr[idx + 1] = fpBase[idx + 1] + m.dy;
          fpArr[idx + 2] = fpBase[idx + 2] + m.dz;
        }
        fpAttr.needsUpdate = true;
      }

      // Ambient light toggle smooth damping
      const lightTargets = computeAmbientLightTargets(
        s.ambientLightEnabled,
        atmosphereProfile.ambientMultiplier,
      );
      ambientLight.intensity = THREE.MathUtils.damp(
        ambientLight.intensity,
        lightTargets.ambientIntensity,
        5.5,
        delta,
      );
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        lightTargets.hemiIntensity,
        5.5,
        delta,
      );
      scene.environmentIntensity = THREE.MathUtils.damp(
        scene.environmentIntensity,
        lightTargets.envIntensity,
        5.5,
        delta,
      );
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        lightTargets.keyIntensity,
        5.5,
        delta,
      );
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        lightTargets.rimIntensity,
        5.5,
        delta,
      );
      renderer.toneMappingExposure = THREE.MathUtils.damp(
        renderer.toneMappingExposure,
        lightTargets.exposure,
        5.5,
        delta,
      );

      // Scroll-triggered helical particle burst (in-place BufferAttribute update, zero GC)
      const scrollDelta = s.scrollProgress - prevScrollProgress;
      const currentWindRoomIndex = ROOM_ORDER.findIndex(
        (roomId) => roomId === s.activeRoom,
      );
      if (now - windOriginTime > 700) {
        windOriginRoomIndex = previousWindRoomIndex;
        windOriginProgress = prevScrollProgress;
        windOriginTime = now;
      }
      if (currentWindRoomIndex >= 0) {
        const windDynamics = computeWindParticleDynamics(
          s.scrollProgress - windOriginProgress,
          Math.abs(currentWindRoomIndex - windOriginRoomIndex),
          (now - windOriginTime) / 1000,
          windEnergy,
          delta,
        );
        windEnergy = windDynamics.energy;
        if (windDynamics.triggered) {
          windDirection = windDynamics.direction;
          windOriginRoomIndex = currentWindRoomIndex;
          windOriginProgress = s.scrollProgress;
          windOriginTime = now;
        }
        previousWindRoomIndex = currentWindRoomIndex;

        rig.windParticles.visible = windEnergy > 0.015;
        rig.windParticleMat.size = THREE.MathUtils.damp(
          rig.windParticleMat.size,
          windDynamics.pointSize,
          7.0,
          delta,
        );
        rig.windParticleMat.opacity = THREE.MathUtils.damp(
          rig.windParticleMat.opacity,
          windDynamics.opacity,
          7.0,
          delta,
        );
        if (windEnergy > 0.015) {
          windTravel += delta * (2.8 + windEnergy * 7) * windDirection;
          const windAttr = rig.windParticles.geometry.getAttribute(
            "position",
          ) as THREE.BufferAttribute;
          const windArr = windAttr.array as Float32Array;
          const windBase = rig.windParticleBasePos;
          const windPhase = rig.windParticlePhase;
          const timeSec = now * 0.001;
          for (let i = 0; i < windPhase.length; i++) {
            const idx = i * 3;
            const x = windBase[idx] + windTravel;
            windArr[idx] = ((x + 9) % 18 + 18) % 18 - 9;
            windArr[idx + 1] =
              windBase[idx + 1] + Math.sin(timeSec * 2.4 + windPhase[i]) * 0.1;
            windArr[idx + 2] =
              windBase[idx + 2] + Math.cos(timeSec * 1.8 + windPhase[i]) * 0.06;
          }
          windAttr.needsUpdate = true;
        }
      }
      prevScrollProgress = s.scrollProgress;
      const burst = computeScrollParticleDynamics(scrollDelta, scrollEnergy, delta);
      scrollEnergy = burst.energy;
      const dirSign = scrollDelta >= 0 ? 1 : -1;
      scrollSwirlAngle += delta * burst.swirlSpeed * dirSign;

      rig.scrollParticleMat.size = THREE.MathUtils.damp(
        rig.scrollParticleMat.size,
        burst.pointSize,
        8.0,
        delta,
      );
      rig.scrollParticleMat.opacity = THREE.MathUtils.damp(
        rig.scrollParticleMat.opacity,
        burst.opacity,
        8.0,
        delta,
      );
      const spAttr = rig.scrollParticles.geometry.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const spArr = spAttr.array as Float32Array;
      const baseArr = rig.scrollParticleBasePos;
      const phaseArr = rig.scrollParticlePhase;
      const verticalShift = (s.scrollProgress - 0.5) * -3.6;
      const radialBoost = burst.radialSpread;
      for (let i = 0; i < phaseArr.length; i++) {
        const idx = i * 3;
        const bx = baseArr[idx];
        const by = baseArr[idx + 1];
        const bz = baseArr[idx + 2];
        const angleOffset = scrollSwirlAngle + phaseArr[i] * 0.12;
        const cosA = Math.cos(angleOffset);
        const sinA = Math.sin(angleOffset);
        spArr[idx] = (bx * cosA - bz * sinA) * radialBoost;
        spArr[idx + 1] = by + verticalShift + Math.sin(now * 0.0022 + phaseArr[i]) * (0.14 + scrollEnergy * 0.42);
        spArr[idx + 2] = (bx * sinA + bz * cosA) * radialBoost;
      }
      spAttr.needsUpdate = true;

      // Room-specific GLSL shader uniforms (horizon field + PBR floor deck wave + volumetric landmark aura)
      const shaderProfile = computeRoomShaderProfile(s.scrollProgress, s.activeRoom);
      const timeSec = now * 0.001;
      const shaderToggleTarget = s.shadersEnabled ? 1.0 : 0.0;
      _shaderPrimaryColor.setHex(shaderProfile.primaryColorHex);
      _shaderSecondaryColor.setHex(shaderProfile.secondaryColorHex);

      const hu = rig.roomHorizonUniforms;
      hu.uTime.value = timeSec;
      hu.uRoomIndex.value = THREE.MathUtils.damp(hu.uRoomIndex.value, shaderProfile.roomIndex, 5.5, delta);
      hu.uPrimaryColor.value.lerp(_shaderPrimaryColor, Math.min(1, delta * 5.0));
      hu.uSecondaryColor.value.lerp(_shaderSecondaryColor, Math.min(1, delta * 5.0));
      hu.uWaveFreq.value = THREE.MathUtils.damp(hu.uWaveFreq.value, shaderProfile.waveFrequency, 5.0, delta);
      hu.uPulseSpeed.value = THREE.MathUtils.damp(hu.uPulseSpeed.value, shaderProfile.pulseSpeed, 5.0, delta);
      hu.uGridWarp.value = THREE.MathUtils.damp(hu.uGridWarp.value, shaderProfile.gridWarp, 5.0, delta);
      hu.uIntensity.value = THREE.MathUtils.damp(hu.uIntensity.value, shaderProfile.shaderIntensity, 5.0, delta);
      hu.uScrollEnergy.value = scrollEnergy;
      hu.uAmbientFactor.value = s.ambientLightEnabled ? 1.0 : 0.0;
      hu.uShaderEnabled.value = THREE.MathUtils.damp(hu.uShaderEnabled.value, shaderToggleTarget, 6.0, delta);
      hu.uPointer.value.set(pointerNormX, pointerNormY);
      rig.roomHorizonMesh.visible = hu.uShaderEnabled.value > 0.01;

      const du = rig.roomDeckUniforms;
      du.uRoomTime.value = timeSec;
      du.uRoomIndex.value = hu.uRoomIndex.value;
      du.uRoomPrimary.value.copy(hu.uPrimaryColor.value);
      du.uRoomSecondary.value.copy(hu.uSecondaryColor.value);
      du.uRoomEnergy.value = scrollEnergy;
      du.uRoomEnabled.value = hu.uShaderEnabled.value;

      const au = rig.roomAuraUniforms;
      au.uTime.value = timeSec;
      au.uRoomIndex.value = hu.uRoomIndex.value;
      au.uPrimaryColor.value.copy(hu.uPrimaryColor.value);
      au.uSecondaryColor.value.copy(hu.uSecondaryColor.value);
      au.uWaveFreq.value = hu.uWaveFreq.value;
      au.uPulseSpeed.value = hu.uPulseSpeed.value;
      au.uScrollEnergy.value = scrollEnergy;
      au.uShaderEnabled.value = hu.uShaderEnabled.value;
      au.uFloorPlanMode.value = THREE.MathUtils.damp(
        au.uFloorPlanMode.value,
        s.floorPlanOpen ? 1.0 : 0.0,
        5.0,
        delta,
      );
      rig.roomAuraMesh.visible = au.uShaderEnabled.value > 0.01;
      rig.roomAuraMesh.position.x = THREE.MathUtils.damp(rig.roomAuraMesh.position.x, shaderProfile.auraPos.x, 4.0, delta);
      rig.roomAuraMesh.position.y = THREE.MathUtils.damp(rig.roomAuraMesh.position.y, shaderProfile.auraPos.y, 4.0, delta);
      rig.roomAuraMesh.position.z = THREE.MathUtils.damp(rig.roomAuraMesh.position.z, shaderProfile.auraPos.z, 4.0, delta);
      const auraS = THREE.MathUtils.damp(rig.roomAuraMesh.scale.x, shaderProfile.auraScale, 4.5, delta);
      rig.roomAuraMesh.scale.set(auraS, auraS, auraS);
      rig.roomAuraMesh.rotation.y += delta * 0.16;

      // 3D Architectural Floor Plan zone beacon & pad highlight animation
      const planBoost = s.floorPlanOpen ? 1.65 : 1.0;
      rig.floorPlanCorridorMat.opacity = THREE.MathUtils.damp(
        rig.floorPlanCorridorMat.opacity,
        s.floorPlanOpen ? 0.82 : 0.36,
        5.5,
        delta,
      );
      for (let i = 0; i < rig.floorPlanZones.length; i++) {
        const fz = rig.floorPlanZones[i];
        const isZoneActive = fz.id === s.activeRoom || fz.id === hoveredPlanRoom;
        const targetPadEmissive = (isZoneActive ? 1.85 : 0.28) * planBoost * bloomTargets.emissiveMultiplier;
        fz.padMat.emissiveIntensity = THREE.MathUtils.damp(
          fz.padMat.emissiveIntensity,
          targetPadEmissive,
          6.0,
          delta,
        );
        fz.frameMat.opacity = THREE.MathUtils.damp(
          fz.frameMat.opacity,
          isZoneActive ? 1.0 : s.floorPlanOpen ? 0.78 : 0.45,
          6.0,
          delta,
        );
        const targetBeaconScale = isZoneActive ? 1.55 : s.floorPlanOpen ? 1.18 : 0.92;
        const bsc = THREE.MathUtils.damp(fz.beaconMesh.scale.x, targetBeaconScale, 6.0, delta);
        fz.beaconMesh.scale.setScalar(bsc);
        fz.beaconMesh.rotation.y += delta * (isZoneActive ? 2.8 : 0.75);
        fz.beaconMesh.position.y =
          fz.baseBeaconY + Math.sin(now * 0.002 + i * 0.7) * (isZoneActive ? 0.14 : 0.05);
      }

      // 3D Integrations Constellation & energy conduits
      rig.integrationsGroup.rotation.y = THREE.MathUtils.damp(
        rig.integrationsGroup.rotation.y,
        s.scrollProgress * 1.15 + orbitPhase * 0.35,
        3.8,
        delta,
      );
      rig.neuralAxonMat.emissiveIntensity = THREE.MathUtils.damp(
        rig.neuralAxonMat.emissiveIntensity,
        0.4 * bloomTargets.emissiveMultiplier,
        6.0,
        delta,
      );
      rig.neuralCoreMat.emissiveIntensity = THREE.MathUtils.damp(
        rig.neuralCoreMat.emissiveIntensity,
        0.58 * bloomTargets.emissiveMultiplier,
        6.0,
        delta,
      );
      rig.gyroMatOuter.emissiveIntensity = THREE.MathUtils.damp(
        rig.gyroMatOuter.emissiveIntensity,
        0.85 * bloomTargets.emissiveMultiplier,
        6.0,
        delta,
      );
      rig.gyroMatInner.emissiveIntensity = THREE.MathUtils.damp(
        rig.gyroMatInner.emissiveIntensity,
        0.72 * bloomTargets.emissiveMultiplier,
        6.0,
        delta,
      );

      for (let i = 0; i < rig.bloomHalos.length; i++) {
        const halo = rig.bloomHalos[i];
        const mat = halo.material as THREE.SpriteMaterial;
        const baseOpacity = (halo.userData.baseOpacity as number) ?? 0.22;
        const baseScale = (halo.userData.baseScale as number) ?? 3.0;
        const targetOpacity = bloomTargets.enabled
          ? baseOpacity * (s.ambientLightEnabled ? 0.65 : 1.0) * (1 + scrollEnergy * 0.15) * 0.9
          : 0;
        const targetHaloScale = bloomTargets.enabled
          ? baseScale * (1 + (s.ambientLightEnabled ? 0.01 : 0.1) + scrollEnergy * 0.04)
          : baseScale * 0.7;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 6.0, delta);
        const curScale = THREE.MathUtils.damp(halo.scale.x, targetHaloScale, 6.0, delta);
        halo.scale.set(curScale, curScale, 1);
        halo.visible = mat.opacity > 0.008;
      }

      for (let i = 0; i < rig.integrationBeacons.length; i++) {
        const beacon = rig.integrationBeacons[i];
        const isActive = s.activeIntegration === beacon.id;
        const targetScale = isActive ? 1.6 : 1.0;
        const bs = THREE.MathUtils.damp(beacon.group.scale.x, targetScale, 6.5, delta);
        beacon.group.scale.setScalar(bs);
        beacon.group.position.y =
          beacon.basePos.y + Math.sin(now * 0.0016 + i * 0.9) * (isActive ? 0.18 : 0.08);
        beacon.coreMesh.rotation.y += delta * (isActive ? 3.2 : 0.9);
        beacon.coreMesh.rotation.x += delta * (isActive ? 1.8 : 0.45);
        beacon.conduitMat.emissiveIntensity = THREE.MathUtils.damp(
          beacon.conduitMat.emissiveIntensity,
          (isActive ? 2.2 : 0.55) * bloomTargets.emissiveMultiplier,
          6.0,
          delta,
        );
      }

      if (composer && bloomPass && bloomTargets.enabled) {
        bloomPass.enabled = true;
        bloomPass.strength = THREE.MathUtils.damp(
          bloomPass.strength,
          bloomTargets.strength,
          6.0,
          delta,
        );
        bloomPass.radius = THREE.MathUtils.damp(
          bloomPass.radius,
          bloomTargets.radius,
          6.0,
          delta,
        );
        bloomPass.threshold = THREE.MathUtils.damp(
          bloomPass.threshold,
          bloomTargets.threshold,
          6.0,
          delta,
        );
        composer.render();
      } else {
        if (bloomPass) bloomPass.enabled = false;
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("click", handleCanvasClick);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      bloomPass?.dispose();
      outputPass?.dispose();
      composer?.dispose();
      rig.dispose();
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-auto"
      data-testid="spatial-universe-canvas"
      aria-hidden="true"
    >
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-[#090a0d]"
          role="presentation"
        >
          <div className="text-center font-mono text-xs text-[#8c8e94] tracking-widest uppercase">
            3D Spatial Viewport Standby
          </div>
        </div>
      )}
    </div>
  );
}
