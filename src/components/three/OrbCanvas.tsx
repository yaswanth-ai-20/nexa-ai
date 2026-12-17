import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbScene } from './OrbScene';
import type { OrbState } from '@/src/types/nexa';

interface OrbCanvasProps {
  orbState: OrbState;
  size?: 'hero' | 'compact';
  interactive?: boolean;
  className?: string;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Graceful fallback handled by state
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: false };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: false };
  }
}

function OrbFallback({ orbState, size }: { orbState: OrbState; size: 'hero' | 'compact' }) {
  const isCompact = size === 'compact';
  const stateColors: Record<OrbState, string> = {
    idle: 'from-blue-500/40 via-indigo-500/30 to-violet-600/40',
    listening: 'from-cyan-400/55 via-blue-500/40 to-indigo-500/40',
    thinking: 'from-violet-500/55 via-indigo-500/45 to-fuchsia-500/40',
    responding: 'from-sky-400/60 via-blue-500/45 to-violet-500/50',
  };

  return (
    <div
      className="relative flex items-center justify-center w-full h-full select-none"
      aria-label={`NEXA AI orb in ${orbState} state`}
    >
      <div
        className={`relative rounded-full bg-gradient-to-br ${stateColors[orbState]} border border-sky-400/30 shadow-[0_0_65px_rgba(56,189,248,0.28)] flex items-center justify-center ${
          isCompact ? 'w-11 h-11' : 'w-52 h-52 sm:w-64 sm:h-64'
        }`}
      >
        <div
          className={`rounded-full border border-violet-400/40 ${
            isCompact ? 'w-7 h-7' : 'w-36 h-36 sm:w-44 sm:h-44'
          }`}
        />
        <div
          className={`absolute rounded-full border border-sky-300/30 rotate-45 ${
            isCompact ? 'w-9 h-9' : 'w-44 h-44 sm:w-56 sm:h-56'
          }`}
        />
      </div>
    </div>
  );
}

export function OrbCanvas({
  orbState,
  size = 'hero',
  interactive = true,
  className = '',
}: OrbCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const glCapabilities = useMemo(() => detectSoftwareWebGL(), []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (!glCapabilities.supported || contextLost) {
    return (
      <div className={className}>
        <OrbFallback orbState={orbState} size={size} />
      </div>
    );
  }

  const cameraZ = size === 'compact' ? 5.9 : 5.4;

  return (
    <div
      className={`relative w-full h-full ${className}`}
      role="img"
      aria-label={`Interactive 3D holographic NEXA AI orb currently ${orbState}`}
    >
      {/* Subtle ambient glow backdrop behind canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-45 blur-3xl transition-colors duration-500"
        style={{
          background:
            orbState === 'thinking'
              ? 'radial-gradient(circle, rgba(139,92,246,0.42) 0%, rgba(37,99,235,0.16) 55%, transparent 75%)'
              : orbState === 'listening'
                ? 'radial-gradient(circle, rgba(56,189,248,0.44) 0%, rgba(59,130,246,0.16) 55%, transparent 75%)'
                : orbState === 'responding'
                  ? 'radial-gradient(circle, rgba(96,165,250,0.48) 0%, rgba(168,85,247,0.22) 55%, transparent 75%)'
                  : 'radial-gradient(circle, rgba(59,130,246,0.34) 0%, rgba(124,58,237,0.15) 55%, transparent 75%)',
        }}
      />

      <CanvasErrorBoundary fallback={<OrbFallback orbState={orbState} size={size} />}>
        <Canvas
          dpr={glCapabilities.isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: [0, 0, cameraZ], fov: 44 }}
          gl={{
            antialias: !glCapabilities.isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl }) => {
            const dom = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            dom.addEventListener('webglcontextlost', handleLost, false);
            dom.addEventListener('webglcontextrestored', handleRestored, false);
          }}
        >
          <OrbScene
            orbState={orbState}
            reducedMotion={reducedMotion}
            isSoftwareGl={glCapabilities.isSoftwareGl}
            interactive={interactive}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
