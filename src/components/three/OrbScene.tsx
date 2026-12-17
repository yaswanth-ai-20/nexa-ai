import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbState } from '@/src/types/nexa';

interface OrbSceneProps {
  orbState: OrbState;
  reducedMotion: boolean;
  isSoftwareGl: boolean;
  interactive?: boolean;
}

interface StateTarget {
  speed: number;
  displacement: number;
  colorMix: number;
  glowIntensity: number;
  ringSpeed: number;
  ringTilt: number;
  particleSwirl: number;
  particleRadiusScale: number;
  pulseFreq: number;
  pulseAmp: number;
}

const STATE_TARGETS: Record<OrbState, StateTarget> = {
  idle: {
    speed: 0.75,
    displacement: 0.08,
    colorMix: 0.35,
    glowIntensity: 1.0,
    ringSpeed: 0.35,
    ringTilt: 0.0,
    particleSwirl: 0.18,
    particleRadiusScale: 1.0,
    pulseFreq: 1.4,
    pulseAmp: 0.025,
  },
  listening: {
    speed: 1.25,
    displacement: 0.12,
    colorMix: 0.12,
    glowIntensity: 1.35,
    ringSpeed: 0.75,
    ringTilt: 0.32,
    particleSwirl: 0.42,
    particleRadiusScale: 0.86,
    pulseFreq: 2.8,
    pulseAmp: 0.04,
  },
  thinking: {
    speed: 2.4,
    displacement: 0.21,
    colorMix: 0.82,
    glowIntensity: 1.55,
    ringSpeed: 1.85,
    ringTilt: 0.65,
    particleSwirl: 1.15,
    particleRadiusScale: 1.04,
    pulseFreq: 4.2,
    pulseAmp: 0.032,
  },
  responding: {
    speed: 1.75,
    displacement: 0.17,
    colorMix: 0.52,
    glowIntensity: 1.7,
    ringSpeed: 1.1,
    ringTilt: 0.2,
    particleSwirl: 0.65,
    particleRadiusScale: 1.12,
    pulseFreq: 6.2,
    pulseAmp: 0.055,
  },
};

const CORE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDisplacement;
  uniform float uPulseFreq;
  uniform float uPulseAmp;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWave;

  // Compact 3D harmonic turbulence for organic energy surface
  float harmonicNoise(vec3 p, float t) {
    float n = sin(p.x * 3.1 + t * 1.3) * cos(p.y * 3.4 - t * 1.1) * sin(p.z * 2.9 + t * 0.9);
    n += 0.5 * sin(p.y * 6.2 + t * 1.9) * cos(p.z * 5.7 - t * 1.6);
    n += 0.25 * cos(p.x * 9.8 - t * 2.4) * sin(p.z * 9.1 + t * 2.1);
    return n;
  }

  void main() {
    vUv = uv;
    float wave = harmonicNoise(position, uTime);
    vWave = wave;

    float breathe = 1.0 + sin(uTime * uPulseFreq) * uPulseAmp;
    vec3 displaced = position * breathe + normal * (wave * uDisplacement);

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormal = normalize(normalMatrix * normal);

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const CORE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uColorMix;
  uniform float uGlowIntensity;
  uniform vec3 uColorBlue;
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(0.0, dot(viewDir, normalize(vNormal))), 2.6);

    float band = 0.5 + 0.5 * sin(vWave * 3.6 + uTime * 0.8);
    vec3 primaryTone = mix(uColorBlue, uColorViolet, clamp(uColorMix + vWave * 0.25, 0.0, 1.0));
    vec3 coreColor = mix(vec3(0.03, 0.06, 0.18), primaryTone, 0.55 + band * 0.45);

    // Subtle holographic lattice shimmer
    float scan = 0.92 + 0.08 * sin(vWorldPos.y * 28.0 - uTime * 3.2);
    vec3 rimGlow = mix(uColorCyan, uColorViolet, uColorMix) * fresnel * (1.35 * uGlowIntensity);

    vec3 finalColor = coreColor * scan + rimGlow;
    gl_FragColor = vec4(finalColor, 0.96);
  }
`;

const AURA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const AURA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uColorMix;
  uniform float uGlowIntensity;
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = 1.0 - max(0.0, dot(viewDir, normalize(vNormal)));
    float aura = pow(rim, 3.4) * 0.68 * uGlowIntensity;
    vec3 color = mix(uColorCyan, uColorViolet, uColorMix);
    gl_FragColor = vec4(color, clamp(aura, 0.0, 0.72));
  }
`;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSwirl;
  uniform float uRadiusScale;
  uniform float uPixelRatio;

  attribute float aScale;
  attribute float aPhase;
  attribute float aColorMix;

  varying float vAlpha;
  varying float vColorMix;

  void main() {
    vec3 pos = position * uRadiusScale;
    float angle = uTime * (0.14 + uSwirl * 0.32) + aPhase;
    float cosA = cos(angle);
    float sinA = sin(angle);

    // Orbital swirl around Y and subtle vertical float
    vec3 rotated = vec3(
      pos.x * cosA - pos.z * sinA,
      pos.y + sin(uTime * 1.1 + aPhase * 3.0) * 0.14,
      pos.x * sinA + pos.z * cosA
    );

    vec4 mvPosition = modelViewMatrix * vec4(rotated, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * uPixelRatio * (135.0 / max(1.0, -mvPosition.z));

    vAlpha = 0.45 + 0.45 * sin(uTime * 1.8 + aPhase * 5.0);
    vColorMix = aColorMix;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorCyan;
  uniform vec3 uColorViolet;
  uniform float uStateMix;

  varying float vAlpha;
  varying float vColorMix;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float strength = smoothstep(0.5, 0.05, d);
    strength = pow(strength, 1.6);

    vec3 col = mix(uColorCyan, uColorViolet, clamp(vColorMix * 0.65 + uStateMix * 0.35, 0.0, 1.0));
    gl_FragColor = vec4(col, strength * vAlpha);
  }
`;

// Pre-allocated math helpers outside render loop (zero GC)
const _dummy = new THREE.Object3D();

export function OrbScene({
  orbState,
  reducedMotion,
  isSoftwareGl,
  interactive = true,
}: OrbSceneProps) {
  const rootGroupRef = useRef<THREE.Group>(null);
  const latticeRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const ring3Ref = useRef<THREE.Group>(null);
  const ticksMeshRef = useRef<THREE.InstancedMesh>(null);
  const nodesMeshRef = useRef<THREE.InstancedMesh>(null);

  const simRef = useRef({
    time: 0,
    speed: STATE_TARGETS.idle.speed,
    displacement: STATE_TARGETS.idle.displacement,
    colorMix: STATE_TARGETS.idle.colorMix,
    glowIntensity: STATE_TARGETS.idle.glowIntensity,
    ringSpeed: STATE_TARGETS.idle.ringSpeed,
    ringTilt: STATE_TARGETS.idle.ringTilt,
    particleSwirl: STATE_TARGETS.idle.particleSwirl,
    particleRadiusScale: STATE_TARGETS.idle.particleRadiusScale,
    pulseFreq: STATE_TARGETS.idle.pulseFreq,
    pulseAmp: STATE_TARGETS.idle.pulseAmp,
  });

  const coreMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDisplacement: { value: STATE_TARGETS.idle.displacement },
          uPulseFreq: { value: STATE_TARGETS.idle.pulseFreq },
          uPulseAmp: { value: STATE_TARGETS.idle.pulseAmp },
          uColorMix: { value: STATE_TARGETS.idle.colorMix },
          uGlowIntensity: { value: STATE_TARGETS.idle.glowIntensity },
          uColorBlue: { value: new THREE.Color('#2563eb') },
          uColorCyan: { value: new THREE.Color('#38bdf8') },
          uColorViolet: { value: new THREE.Color('#8b5cf6') },
        },
        vertexShader: CORE_VERTEX_SHADER,
        fragmentShader: CORE_FRAGMENT_SHADER,
        transparent: true,
      }),
    [],
  );

  const auraMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColorMix: { value: STATE_TARGETS.idle.colorMix },
          uGlowIntensity: { value: STATE_TARGETS.idle.glowIntensity },
          uColorCyan: { value: new THREE.Color('#38bdf8') },
          uColorViolet: { value: new THREE.Color('#9333ea') },
        },
        vertexShader: AURA_VERTEX_SHADER,
        fragmentShader: AURA_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      }),
    [],
  );

  const { particleGeometry, particleMaterial } = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const colorMixes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Fibonacci sphere distribution with radial jitter
      const u = (i + 0.5) / count;
      const phi = Math.acos(1 - 2 * u);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 1.78 + ((i * 73) % 100) / 100 * 1.45;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.88;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      scales[i] = 0.28 + ((i * 37) % 100) / 100 * 0.55;
      phases[i] = ((i * 19) % 100) / 100 * Math.PI * 2;
      colorMixes[i] = ((i * 53) % 100) / 100;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMixes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSwirl: { value: STATE_TARGETS.idle.particleSwirl },
        uRadiusScale: { value: 1.0 },
        uPixelRatio: { value: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2) },
        uColorCyan: { value: new THREE.Color('#38bdf8') },
        uColorViolet: { value: new THREE.Color('#a78bfa') },
        uStateMix: { value: STATE_TARGETS.idle.colorMix },
      },
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return { particleGeometry: geo, particleMaterial: mat };
  }, [isSoftwareGl]);

  // Populate instanced ring ticks and orbital nodes once
  useEffect(() => {
    if (ticksMeshRef.current) {
      const tickCount = 32;
      const radius = 1.62;
      for (let i = 0; i < tickCount; i++) {
        const angle = (i / tickCount) * Math.PI * 2;
        _dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        _dummy.rotation.set(0, 0, angle);
        const s = i % 4 === 0 ? 1.45 : 0.85;
        _dummy.scale.set(s, 0.7, 0.7);
        _dummy.updateMatrix();
        ticksMeshRef.current.setMatrixAt(i, _dummy.matrix);
      }
      ticksMeshRef.current.instanceMatrix.needsUpdate = true;
      ticksMeshRef.current.computeBoundingSphere();
    }

    if (nodesMeshRef.current) {
      const nodeCount = 6;
      const radius = 2.18;
      for (let i = 0; i < nodeCount; i++) {
        const angle = (i / nodeCount) * Math.PI * 2;
        _dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        nodesMeshRef.current.setMatrixAt(i, _dummy.matrix);
      }
      nodesMeshRef.current.instanceMatrix.needsUpdate = true;
      nodesMeshRef.current.computeBoundingSphere();
    }
  }, []);

  // Dispose GPU resources on unmount
  useEffect(() => {
    return () => {
      coreMaterial.dispose();
      auraMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [coreMaterial, auraMaterial, particleGeometry, particleMaterial]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const target = STATE_TARGETS[orbState];
    const sim = simRef.current;

    const dampRate = 3.2;
    sim.speed = THREE.MathUtils.damp(sim.speed, target.speed, dampRate, delta);
    sim.displacement = THREE.MathUtils.damp(sim.displacement, target.displacement, dampRate, delta);
    sim.colorMix = THREE.MathUtils.damp(sim.colorMix, target.colorMix, dampRate, delta);
    sim.glowIntensity = THREE.MathUtils.damp(sim.glowIntensity, target.glowIntensity, dampRate, delta);
    sim.ringSpeed = THREE.MathUtils.damp(sim.ringSpeed, target.ringSpeed, dampRate, delta);
    sim.ringTilt = THREE.MathUtils.damp(sim.ringTilt, target.ringTilt, dampRate, delta);
    sim.particleSwirl = THREE.MathUtils.damp(sim.particleSwirl, target.particleSwirl, dampRate, delta);
    sim.particleRadiusScale = THREE.MathUtils.damp(
      sim.particleRadiusScale,
      target.particleRadiusScale,
      dampRate,
      delta,
    );
    sim.pulseFreq = THREE.MathUtils.damp(sim.pulseFreq, target.pulseFreq, dampRate, delta);
    sim.pulseAmp = THREE.MathUtils.damp(sim.pulseAmp, target.pulseAmp, dampRate, delta);

    const motionScale = reducedMotion ? 0.08 : 1.0;
    sim.time += delta * sim.speed * motionScale;

    // Update shader uniforms
    coreMaterial.uniforms.uTime.value = sim.time;
    coreMaterial.uniforms.uDisplacement.value = reducedMotion ? 0.03 : sim.displacement;
    coreMaterial.uniforms.uPulseFreq.value = sim.pulseFreq;
    coreMaterial.uniforms.uPulseAmp.value = reducedMotion ? 0.006 : sim.pulseAmp;
    coreMaterial.uniforms.uColorMix.value = sim.colorMix;
    coreMaterial.uniforms.uGlowIntensity.value = sim.glowIntensity;

    auraMaterial.uniforms.uColorMix.value = sim.colorMix;
    auraMaterial.uniforms.uGlowIntensity.value = sim.glowIntensity;

    particleMaterial.uniforms.uTime.value = sim.time;
    particleMaterial.uniforms.uSwirl.value = sim.particleSwirl;
    particleMaterial.uniforms.uRadiusScale.value = sim.particleRadiusScale;
    particleMaterial.uniforms.uStateMix.value = sim.colorMix;

    // Smooth pointer parallax on root group
    if (rootGroupRef.current && interactive && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.24;
      const targetRotX = -state.pointer.y * 0.16;
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        targetRotY,
        4,
        delta,
      );
      rootGroupRef.current.rotation.x = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.x,
        targetRotX,
        4,
        delta,
      );
    }

    // Geodesic wireframe rotation
    if (latticeRef.current && !reducedMotion) {
      latticeRef.current.rotation.y -= delta * 0.22 * sim.ringSpeed;
      latticeRef.current.rotation.x += delta * 0.12 * sim.ringSpeed;
    }

    // Holographic ring assemblies
    if (ring1Ref.current && !reducedMotion) {
      ring1Ref.current.rotation.z += delta * 0.55 * sim.ringSpeed;
      ring1Ref.current.rotation.x = 1.15 + sim.ringTilt * 0.35;
      ring1Ref.current.rotation.y = Math.sin(sim.time * 0.4) * 0.18;
    }
    if (ring2Ref.current && !reducedMotion) {
      ring2Ref.current.rotation.z -= delta * 0.72 * sim.ringSpeed;
      ring2Ref.current.rotation.x = -0.78 - sim.ringTilt * 0.28;
      ring2Ref.current.rotation.y = 0.52 + Math.cos(sim.time * 0.35) * 0.22;
    }
    if (ring3Ref.current && !reducedMotion) {
      ring3Ref.current.rotation.z += delta * 0.44 * sim.ringSpeed;
      ring3Ref.current.rotation.x = 0.45 + sim.ringTilt * 0.42;
      ring3Ref.current.rotation.y = -0.68;
    }
  });

  return (
    <>
      <Environment resolution={128}>
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#38bdf8"
          position={[0, 4, 3]}
          scale={6}
        />
        <Lightformer
          form="circle"
          intensity={1.8}
          color="#8b5cf6"
          position={[-4, -2, 2]}
          scale={4}
        />
      </Environment>

      <hemisphereLight args={['#7dd3fc', '#1e1b4b', 0.55]} />
      <directionalLight position={[4, 5, 4]} intensity={1.6} color="#bae6fd" />
      <pointLight position={[-4, -3, 3]} intensity={2.2} color="#8b5cf6" distance={14} />
      <pointLight position={[3, 2, -3]} intensity={1.8} color="#38bdf8" distance={12} />

      <group ref={rootGroupRef}>
        {/* Primary Energy Core */}
        <mesh material={coreMaterial}>
          <sphereGeometry args={[1.02, 72, 72]} />
        </mesh>

        {/* Outer Fresnel Holographic Aura */}
        <mesh material={auraMaterial}>
          <sphereGeometry args={[1.34, 48, 48]} />
        </mesh>

        {/* Geodesic Lattice Cage */}
        <mesh ref={latticeRef}>
          <icosahedronGeometry args={[1.19, 2]} />
          <meshStandardMaterial
            color="#60a5fa"
            emissive="#3b82f6"
            emissiveIntensity={0.65}
            wireframe
            transparent
            opacity={0.22}
          />
        </mesh>

        {/* Holographic Ring 1 + Instanced Arc Ticks */}
        <group ref={ring1Ref} rotation={[1.15, 0.1, 0]}>
          <mesh>
            <torusGeometry args={[1.62, 0.015, 16, 128]} />
            <meshStandardMaterial
              color="#7dd3fc"
              emissive="#0ea5e9"
              emissiveIntensity={1.4}
              metalness={0.85}
              roughness={0.18}
              transparent
              opacity={0.88}
            />
          </mesh>
          <instancedMesh ref={ticksMeshRef} args={[undefined, undefined, 32]}>
            <boxGeometry args={[0.055, 0.014, 0.014]} />
            <meshStandardMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={1.8}
              metalness={0.9}
              roughness={0.15}
            />
          </instancedMesh>
        </group>

        {/* Holographic Ring 2 */}
        <group ref={ring2Ref} rotation={[-0.78, 0.52, 0]}>
          <mesh>
            <torusGeometry args={[1.92, 0.012, 16, 128]} />
            <meshStandardMaterial
              color="#c4b5fd"
              emissive="#8b5cf6"
              emissiveIntensity={1.35}
              metalness={0.88}
              roughness={0.2}
              transparent
              opacity={0.8}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[1.82, 0.004, 12, 96]} />
            <meshBasicMaterial color="#6366f1" transparent opacity={0.4} />
          </mesh>
        </group>

        {/* Holographic Ring 3 + Orbital Nodes */}
        <group ref={ring3Ref} rotation={[0.45, -0.68, 0.25]}>
          <mesh>
            <torusGeometry args={[2.18, 0.009, 16, 128]} />
            <meshStandardMaterial
              color="#93c5fd"
              emissive="#6366f1"
              emissiveIntensity={1.2}
              metalness={0.82}
              roughness={0.22}
              transparent
              opacity={0.62}
            />
          </mesh>
          <instancedMesh ref={nodesMeshRef} args={[undefined, undefined, 6]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial
              color="#e0f2fe"
              emissive="#38bdf8"
              emissiveIntensity={2.2}
              metalness={0.6}
              roughness={0.1}
            />
          </instancedMesh>
        </group>

        {/* Floating Holographic Particles */}
        <points geometry={particleGeometry} material={particleMaterial} />
      </group>

      {interactive && (
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          enableDamping={!isSoftwareGl}
          dampingFactor={0.05}
          rotateSpeed={0.55}
        />
      )}
    </>
  );
}
