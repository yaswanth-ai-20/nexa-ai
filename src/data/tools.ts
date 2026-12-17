import type { AITool } from '@/src/types/nexa';

export const AI_TOOLS: AITool[] = [
  {
    id: 'general',
    name: 'General AI Chat',
    category: 'Reasoning & Synthesis',
    description:
      'Open-ended multi-turn workspace for structured analysis, decision matrices, and cross-domain problem solving.',
    capabilities: ['Structured Markdown', 'Multilingual & RTL', 'Context Threading'],
    starterPrompt:
      'Compare edge inference vs centralized GPU clusters for a global real-time collaboration product.',
    accentFrom: '#38bdf8',
    accentTo: '#3b82f6',
  },
  {
    id: 'coding',
    name: 'Coding Assistant',
    category: 'Engineering & Architecture',
    description:
      'Code-first environment optimized for TypeScript patterns, API design, system refactoring, and syntax-highlighted snippets.',
    capabilities: ['TypeScript & Python', 'Architecture Diagrams', 'One-Click Code Copy'],
    starterPrompt:
      'Design a clean sliding-window rate limiter in TypeScript with Express middleware.',
    accentFrom: '#60a5fa',
    accentTo: '#6366f1',
  },
  {
    id: 'study',
    name: 'Study Assistant',
    category: 'Learning & Concept Clarity',
    description:
      'Transforms dense technical topics into progressive mental models, formula breakdowns, and self-check questions.',
    capabilities: ['First-Principles Guides', 'Comparison Tables', 'Recall Prompts'],
    starterPrompt:
      'Explain eigenvalues and eigenvectors geometrically, then show how PCA uses them.',
    accentFrom: '#818cf8',
    accentTo: '#8b5cf6',
  },
  {
    id: 'writing',
    name: 'Writing Assistant',
    category: 'Editorial & Strategy',
    description:
      'Crafts executive memos, product launch narratives, technical documentation, and tone-calibrated multilingual drafts.',
    capabilities: ['Tone Calibration', 'Executive Briefs', 'Multilingual Polish'],
    starterPrompt:
      'Draft a crisp launch announcement for a spatial computing workstation built for industrial designers.',
    accentFrom: '#38bdf8',
    accentTo: '#8b5cf6',
  },
  {
    id: 'creative',
    name: 'Creative Assistant',
    category: 'Concept & Visual Direction',
    description:
      'Explores speculative worldbuilding, lighting direction, interactive art concepts, and kinetic shader ideas.',
    capabilities: ['Art Direction', 'Narrative Systems', '3D Scene Concepts'],
    starterPrompt:
      'Brainstorm visual aesthetics and atmospheric lighting for an orbital research habitat above Europa.',
    accentFrom: '#a78bfa',
    accentTo: '#ec4899',
  },
  {
    id: 'voice',
    name: 'Voice Assistant',
    category: 'Acoustic & Live Orb Mode',
    description:
      'Hands-free conversational interface synced directly to the 3D holographic orb listening and responding waveforms.',
    capabilities: ['Speech Recognition', 'Reactive Orb Sync', '11 Language Locales'],
    starterPrompt:
      'Walk me through a 3-minute morning briefing template for engineering leadership.',
    accentFrom: '#22d3ee',
    accentTo: '#6366f1',
  },
];
