import * as THREE from "three";

export interface RoomHorizonUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uRoomIndex: THREE.IUniform<number>;
  uPrimaryColor: THREE.IUniform<THREE.Color>;
  uSecondaryColor: THREE.IUniform<THREE.Color>;
  uWaveFreq: THREE.IUniform<number>;
  uPulseSpeed: THREE.IUniform<number>;
  uGridWarp: THREE.IUniform<number>;
  uIntensity: THREE.IUniform<number>;
  uScrollEnergy: THREE.IUniform<number>;
  uAmbientFactor: THREE.IUniform<number>;
  uShaderEnabled: THREE.IUniform<number>;
  uPointer: THREE.IUniform<THREE.Vector2>;
}

export interface RoomDeckUniforms {
  uRoomTime: THREE.IUniform<number>;
  uRoomIndex: THREE.IUniform<number>;
  uRoomPrimary: THREE.IUniform<THREE.Color>;
  uRoomSecondary: THREE.IUniform<THREE.Color>;
  uRoomEnergy: THREE.IUniform<number>;
  uRoomEnabled: THREE.IUniform<number>;
}

export interface RoomAuraUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uRoomIndex: THREE.IUniform<number>;
  uPrimaryColor: THREE.IUniform<THREE.Color>;
  uSecondaryColor: THREE.IUniform<THREE.Color>;
  uWaveFreq: THREE.IUniform<number>;
  uPulseSpeed: THREE.IUniform<number>;
  uScrollEnergy: THREE.IUniform<number>;
  uShaderEnabled: THREE.IUniform<number>;
  uFloorPlanMode: THREE.IUniform<number>;
}

export function createRoomDeckUniforms(): RoomDeckUniforms {
  return {
    uRoomTime: { value: 0 },
    uRoomIndex: { value: 0 },
    uRoomPrimary: { value: new THREE.Color(0x2ee59d) },
    uRoomSecondary: { value: new THREE.Color(0xa78bfa) },
    uRoomEnergy: { value: 0 },
    uRoomEnabled: { value: 1 },
  };
}

/**
 * Extends a MeshStandardMaterial via onBeforeCompile to render a room-aware
 * traveling shader wave across the top deck while preserving full PBR lighting.
 */
export function attachDeckRoomShader(
  material: THREE.MeshStandardMaterial,
  sharedUniforms: RoomDeckUniforms,
  floorIndex: number,
): void {
  material.customProgramCacheKey = () => `room_deck_shader_${floorIndex}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRoomTime = sharedUniforms.uRoomTime;
    shader.uniforms.uRoomIndex = sharedUniforms.uRoomIndex;
    shader.uniforms.uRoomPrimary = sharedUniforms.uRoomPrimary;
    shader.uniforms.uRoomSecondary = sharedUniforms.uRoomSecondary;
    shader.uniforms.uRoomEnergy = sharedUniforms.uRoomEnergy;
    shader.uniforms.uRoomEnabled = sharedUniforms.uRoomEnabled;
    shader.uniforms.uFloorIndex = { value: floorIndex };

    shader.vertexShader =
      `varying vec2 vDeckUv;\n` +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>\n  vDeckUv = uv;`,
      );

    shader.fragmentShader =
      `
      uniform float uRoomTime;
      uniform float uRoomIndex;
      uniform vec3 uRoomPrimary;
      uniform vec3 uRoomSecondary;
      uniform float uRoomEnergy;
      uniform float uRoomEnabled;
      uniform float uFloorIndex;
      varying vec2 vDeckUv;
      ` +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
        #include <emissivemap_fragment>
        vec2 centeredUv = vDeckUv - 0.5;
        float radial = length(centeredUv);
        float phase = uRoomTime * (1.2 + uRoomEnergy * 1.4) - uFloorIndex * 0.65;
        float ringWave = smoothstep(0.08, 0.0, abs(fract(radial * 2.4 - phase * 0.25) - 0.5));
        float scanLine = smoothstep(0.14, 0.0, abs(sin((vDeckUv.x + vDeckUv.y * 0.5) * 6.2831 - phase * 0.9)));
        float neuralBlend = smoothstep(3.5, 5.5, uRoomIndex) * (1.0 - smoothstep(5.5, 6.8, uRoomIndex));
        float kernelBars = step(0.65, fract(vDeckUv.y * 12.0 - phase * 0.4)) * smoothstep(5.4, 6.2, uRoomIndex) * (1.0 - smoothstep(6.2, 7.2, uRoomIndex));
        float shaderMask = mix(ringWave * 0.55 + scanLine * 0.45, ringWave * 0.9, neuralBlend) + kernelBars * 0.35;
        vec3 roomTint = mix(uRoomPrimary, uRoomSecondary, clamp(neuralBlend + sin(radial * 8.0 + uRoomTime) * 0.25, 0.0, 1.0));
        totalEmissiveRadiance += roomTint * shaderMask * (0.28 + uRoomEnergy * 0.45) * uRoomEnabled;
        `,
      );
  };
}

export function createRoomHorizonShaderMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: RoomHorizonUniforms;
} {
  const uniforms: RoomHorizonUniforms = {
    uTime: { value: 0 },
    uRoomIndex: { value: 0 },
    uPrimaryColor: { value: new THREE.Color(0x2ee59d) },
    uSecondaryColor: { value: new THREE.Color(0x1a5f4d) },
    uWaveFreq: { value: 2.2 },
    uPulseSpeed: { value: 1.0 },
    uGridWarp: { value: 0.15 },
    uIntensity: { value: 0.72 },
    uScrollEnergy: { value: 0 },
    uAmbientFactor: { value: 1.0 },
    uShaderEnabled: { value: 1.0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uRoomIndex;
      uniform float uWaveFreq;
      uniform float uPulseSpeed;
      uniform float uGridWarp;
      uniform float uShaderEnabled;
      uniform vec2 uPointer;

      varying vec2 vUv;
      varying float vElevation;

      void main() {
        vUv = uv;
        vec3 pos = position;
        vec2 p = (uv - 0.5) * 2.0;
        float dist = length(p - uPointer * 0.18);
        float t = uTime * uPulseSpeed;

        float radialWave = sin(dist * uWaveFreq * 3.0 - t * 1.4) * 0.14;
        float neuralRipple = sin(p.x * 6.0 + t) * cos(p.y * 6.0 - t * 0.8) * 0.12;
        float neuralWeight = smoothstep(3.8, 5.2, uRoomIndex) * (1.0 - smoothstep(5.4, 6.6, uRoomIndex));

        float elev = mix(radialWave, neuralRipple, neuralWeight) * uGridWarp * uShaderEnabled;
        pos.z += elev;
        vElevation = elev;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRoomIndex;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uWaveFreq;
      uniform float uPulseSpeed;
      uniform float uIntensity;
      uniform float uScrollEnergy;
      uniform float uAmbientFactor;
      uniform float uShaderEnabled;
      uniform vec2 uPointer;

      varying vec2 vUv;
      varying float vElevation;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float dist = length(p);
        float pointerDist = length(p - uPointer * 0.25);
        float angle = atan(p.y, p.x);
        float t = uTime * uPulseSpeed;

        float fade = smoothstep(1.0, 0.16, dist);

        // Motif A (Rooms 01-03): Architectural concentric blueprint pulse rings
        float ringSignal = sin(dist * (8.0 + uWaveFreq * 2.0) - t * 1.8);
        float rings = smoothstep(0.86, 0.99, ringSignal);
        float crosshairs = smoothstep(0.985, 1.0, cos(angle * 4.0));
        float archWeight = 1.0 - smoothstep(2.2, 3.4, uRoomIndex);
        float archField = (rings * 0.72 + crosshairs * 0.28) * archWeight;

        // Motif B (Integrations & Work, 2.5..4.5): Conduit interferometry waves
        float conduitWave = smoothstep(0.84, 0.99, sin(p.x * 12.0 + sin(p.y * 4.0 + t)) * cos(p.y * 10.0 - t * 0.9));
        float sweepRing = smoothstep(0.06, 0.0, abs(dist - fract(t * 0.18) * 0.95));
        float integWeight = smoothstep(2.0, 3.2, uRoomIndex) * (1.0 - smoothstep(4.2, 5.2, uRoomIndex));
        float integField = (conduitWave * 0.55 + sweepRing * 0.85) * integWeight;

        // Motif C (Room 05 AI): Synaptic neural interference lattice reactive to pointer
        float neuralNet = sin(pointerDist * 18.0 - t * 2.4) * cos(angle * 6.0 + t * 0.7);
        float neuralGlow = smoothstep(0.55, 0.98, abs(neuralNet));
        float neuralWeight = smoothstep(4.2, 5.0, uRoomIndex) * (1.0 - smoothstep(5.5, 6.4, uRoomIndex));
        float neuralField = (neuralGlow * 0.75 + smoothstep(0.32, 0.0, pointerDist) * 0.4) * neuralWeight;

        // Motif D (Rooms 06-08 Kernel/Journey/Contact): Telemetry scanlines & ascending horizon bands
        float scanbars = smoothstep(0.82, 0.98, sin(p.y * 28.0 - t * 2.2));
        float aurora = smoothstep(0.76, 0.98, sin(dist * 10.0 - angle * 2.0 - t * 1.3));
        float subWeight = smoothstep(5.5, 6.4, uRoomIndex);
        float subField = mix(scanbars, aurora, smoothstep(6.2, 7.5, uRoomIndex)) * subWeight;

        float combined = archField + integField + neuralField + subField;
        float glowBoost = (0.58 + uScrollEnergy * 0.42) * (0.95 + (1.0 - uAmbientFactor) * 0.45);
        vec3 col = mix(uSecondaryColor, uPrimaryColor, clamp(combined + vElevation * 2.8, 0.0, 1.0));
        float alpha = clamp(combined * uIntensity * glowBoost * fade * uShaderEnabled, 0.0, 0.78);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return { material, uniforms };
}

/**
 * Room-specific 3D holographic aura cylinder/beacon shader that wraps the active focal landmark
 * and morphs its procedural GLSL pattern smoothly across all 9 portfolio rooms.
 */
export function createRoomAuraShaderMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: RoomAuraUniforms;
} {
  const uniforms: RoomAuraUniforms = {
    uTime: { value: 0 },
    uRoomIndex: { value: 0 },
    uPrimaryColor: { value: new THREE.Color(0x2ee59d) },
    uSecondaryColor: { value: new THREE.Color(0x1a5f4d) },
    uWaveFreq: { value: 2.2 },
    uPulseSpeed: { value: 1.0 },
    uScrollEnergy: { value: 0 },
    uShaderEnabled: { value: 1.0 },
    uFloorPlanMode: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      uniform float uWaveFreq;
      uniform float uPulseSpeed;
      uniform float uShaderEnabled;

      varying vec2 vUv;
      varying float vRipple;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float t = uTime * uPulseSpeed;
        float ripple = sin(uv.y * (8.0 + uWaveFreq) - t * 2.1 + uv.x * 6.28318) * 0.08 * uShaderEnabled;
        pos += normal * ripple;
        vRipple = ripple;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRoomIndex;
      uniform vec3 uPrimaryColor;
      uniform vec3 uSecondaryColor;
      uniform float uWaveFreq;
      uniform float uPulseSpeed;
      uniform float uScrollEnergy;
      uniform float uShaderEnabled;
      uniform float uFloorPlanMode;

      varying vec2 vUv;
      varying float vRipple;

      void main() {
        float t = uTime * uPulseSpeed;
        float edgeFade = sin(vUv.y * 3.14159265);
        edgeFade = pow(clamp(edgeFade, 0.0, 1.0), 0.7);

        // 1. Blueprint Strata (Rooms 01-03)
        float strata = smoothstep(0.75, 0.99, sin(vUv.y * 24.0 - t * 1.6));
        float azimuth = smoothstep(0.92, 0.99, cos(vUv.x * 6.28318 * 8.0 + t * 0.4));
        float archWeight = 1.0 - smoothstep(2.2, 3.2, uRoomIndex);
        float archAura = (strata * 0.65 + azimuth * 0.45) * archWeight;

        // 2. Conduit & Viewport Telemetry Scan (Integrations & Work 3.0..4.5)
        float scan = smoothstep(0.05, 0.0, abs(fract(vUv.y * 3.0 - t * 0.35) - 0.5));
        float gridCols = smoothstep(0.94, 1.0, abs(sin(vUv.x * 6.28318 * 6.0)));
        float workWeight = smoothstep(2.1, 3.0, uRoomIndex) * (1.0 - smoothstep(4.2, 5.1, uRoomIndex));
        float workAura = (scan * 0.8 + gridCols * 0.35) * workWeight;

        // 3. Synaptic Neural Interference (Room 05 AI)
        float helixA = sin(vUv.x * 6.28318 * 3.0 + vUv.y * 12.0 - t * 2.2);
        float helixB = cos(vUv.x * 6.28318 * 5.0 - vUv.y * 10.0 + t * 1.7);
        float neuralAura = smoothstep(0.55, 0.98, abs(helixA * helixB)) * smoothstep(4.1, 4.9, uRoomIndex) * (1.0 - smoothstep(5.4, 6.2, uRoomIndex));

        // 4. Kernel Bit Matrix & Ascending Aurora (Rooms 06-08)
        float bitBars = step(0.68, fract(sin(floor(vUv.x * 24.0) * 19.3 + t * 1.4) * 4375.5)) * smoothstep(0.6, 0.95, sin(vUv.y * 32.0 - t * 2.6));
        float auroraHelix = smoothstep(0.65, 0.99, sin(vUv.x * 6.28318 * 2.0 + vUv.y * 14.0 - t * 1.5));
        float lowerWeight = smoothstep(5.4, 6.2, uRoomIndex);
        float lowerAura = mix(bitBars * 0.85, auroraHelix * 0.75, smoothstep(6.2, 7.6, uRoomIndex)) * lowerWeight;

        float signal = archAura + workAura + neuralAura + lowerAura;
        float energyBoost = 0.7 + uScrollEnergy * 0.5 + uFloorPlanMode * 0.25;
        vec3 col = mix(uSecondaryColor, uPrimaryColor, clamp(signal + vRipple * 6.0, 0.0, 1.0));
        float alpha = clamp(signal * edgeFade * 0.56 * energyBoost * uShaderEnabled, 0.0, 0.72);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return { material, uniforms };
}

