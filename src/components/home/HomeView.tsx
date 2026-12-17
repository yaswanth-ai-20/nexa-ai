import { motion } from 'framer-motion';
import { ArrowRight, Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { OrbCanvas } from '@/src/components/three/OrbCanvas';
import { LanguageSelector } from '@/src/components/ui/LanguageSelector';
import { AI_TOOLS } from '@/src/data/tools';
import type { LanguageCode, LocalizedStrings, OrbState, ToolId } from '@/src/types/nexa';

interface HomeViewProps {
  orbState: OrbState;
  onOrbStateChange: (state: OrbState) => void;
  language: LanguageCode;
  onLanguageChange: (code: LanguageCode) => void;
  speechLang: string;
  activeTool: ToolId;
  onSelectTool: (toolId: ToolId) => void;
  onOpenToolsDashboard: () => void;
  onSubmitPrompt: (prompt: string, toolId?: ToolId) => void;
  copy: LocalizedStrings;
}

const ORB_STATES: OrbState[] = ['idle', 'listening', 'thinking', 'responding'];

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function HomeView({
  orbState,
  onOrbStateChange,
  language,
  onLanguageChange,
  speechLang,
  activeTool,
  onSelectTool,
  onOpenToolsDashboard,
  onSubmitPrompt,
  copy,
}: HomeViewProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  const stopVoiceCapture = () => {
    recognitionRef.current?.stop();
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setIsListening(false);
    onOrbStateChange('idle');
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopVoiceCapture();
      return;
    }

    setIsListening(true);
    onOrbStateChange('listening');

    const SpeechRec =
      (window as unknown as Record<string, new () => SpeechRecognitionInstance>).SpeechRecognition ||
      (window as unknown as Record<string, new () => SpeechRecognitionInstance>).webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = speechLang;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
          const transcript = Array.from(event.results)
            .map((r) => r[0]?.transcript ?? '')
            .join(' ')
            .trim();
          if (transcript) setInput(transcript);
        };
        recognition.onerror = () => {
          setIsListening(false);
          onOrbStateChange('idle');
        };
        recognition.onend = () => {
          setIsListening(false);
          onOrbStateChange('idle');
        };
        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch {
        // Fall through to simulated acoustic preview
      }
    }

    // Preview fallback when Web Speech API is unavailable
    fallbackTimerRef.current = window.setTimeout(() => {
      setInput(copy.prompts[0].prompt);
      setIsListening(false);
      onOrbStateChange('idle');
    }, 2200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    if (isListening) stopVoiceCapture();
    onSubmitPrompt(trimmed, activeTool);
    setInput('');
  };

  const currentTool = AI_TOOLS.find((t) => t.id === activeTool) ?? AI_TOOLS[0];

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 nexa-grid-bg" aria-hidden="true" />

      <div className="relative mx-auto max-w-[1320px] px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-8">
        {/* Top Utility Strip: Active Tool + Language Selector */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400">
            <span>{copy.heroEyebrow}</span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSelector value={language} onChange={onLanguageChange} />
          </div>
        </div>

        {/* Hero Centerpiece: Welcome Copy + 3D AI Orb */}
        <section className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <h1
              className="font-display text-3xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-50 leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              {copy.heroTitleStart}{' '}
              <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                {copy.heroTitleAccent}
              </span>
            </h1>
            <p className="mx-auto mt-3.5 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300/90">
              {copy.heroSubtitle}
            </p>
          </motion.div>

          {/* Main 3D AI Orb Viewport */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-2 h-[300px] w-full max-w-[460px] sm:h-[360px] lg:h-[390px]"
          >
            <OrbCanvas orbState={orbState} size="hero" interactive />
          </motion.div>

          {/* Interactive Orb State Preview Control */}
          <div className="mt-1 flex flex-col items-center gap-2">
            <div
              role="group"
              aria-label="Preview 3D orb reactive states"
              className="inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-slate-800/90 bg-slate-950/80 p-1.5"
            >
              {ORB_STATES.map((stateKey) => {
                const isActive = orbState === stateKey;
                return (
                  <button
                    key={stateKey}
                    type="button"
                    onClick={() => onOrbStateChange(stateKey)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/80 to-violet-600/80 text-white shadow-[0_4px_16px_rgba(59,130,246,0.35)]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80'
                    }`}
                  >
                    {copy.states[stateKey]}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400">
              {copy.states[orbState]} <span aria-hidden="true">·</span> {copy.stateDescriptions[orbState]}
            </p>
          </div>

          {/* Large Modern Chat Input */}
          <motion.form
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSubmit}
            className="mt-6 w-full max-w-3xl"
          >
            <div className="nexa-glass-elevated rounded-2xl p-2.5 sm:p-3 transition-colors focus-within:border-sky-400/50">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-2 pt-0.5 text-xs text-slate-400">
                  <span>
                    {copy.activeToolLabel}:{' '}
                    <button
                      type="button"
                      onClick={onOpenToolsDashboard}
                      className="font-medium text-sky-300 hover:text-sky-200 underline-offset-4 hover:underline"
                    >
                      {currentTool.name}
                    </button>
                  </span>
                  {isListening && (
                    <span className="font-medium text-sky-300">
                      {copy.states.listening}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      isListening ? copy.voiceListeningPlaceholder : copy.inputPlaceholder
                    }
                    aria-label={copy.inputPlaceholder}
                    className="min-w-0 flex-1 bg-transparent px-2.5 py-2.5 text-sm sm:text-base text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={handleToggleMic}
                    aria-label={isListening ? copy.micStopLabel : copy.micLabel}
                    title={isListening ? copy.micStopLabel : copy.micLabel}
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-all duration-200 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      isListening
                        ? 'border-sky-400 bg-sky-500/20 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                        : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
                  </button>

                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 sm:px-5 text-sm font-medium text-white shadow-[0_8px_24px_-6px_rgba(59,130,246,0.55)] transition-all duration-200 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <span className="hidden sm:inline">{copy.sendLabel}</span>
                    <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        </section>

        {/* Suggested Prompt Cards */}
        <section className="mx-auto mt-12 max-w-5xl" aria-labelledby="suggested-prompts-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="suggested-prompts-heading"
              className="font-display text-sm sm:text-base font-semibold text-slate-200"
            >
              {copy.suggestedTitle}
            </h2>
            <span className="text-xs text-slate-400">{copy.previewBadge}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {copy.prompts.map((item, idx) => {
              const toolMeta = AI_TOOLS.find((t) => t.id === item.toolId);
              return (
                <motion.button
                  key={item.title}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.05 * idx, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => onSubmitPrompt(item.prompt, item.toolId)}
                  className="nexa-glass group flex flex-col justify-between rounded-2xl p-4 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-500/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{toolMeta?.name}</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 group-hover:text-sky-400"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="font-display mt-2 text-sm font-semibold text-slate-100">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400 line-clamp-3">
                      {item.prompt}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Specialized AI Tools Preview Strip */}
        <section className="mx-auto mt-12 max-w-5xl" aria-labelledby="tools-strip-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="tools-strip-heading"
              className="font-display text-sm sm:text-base font-semibold text-slate-200"
            >
              {copy.toolsPreviewTitle}
            </h2>
            <button
              type="button"
              onClick={onOpenToolsDashboard}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-sky-400 hover:text-sky-300 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.navTools}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {AI_TOOLS.map((tool) => {
              const isSelected = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className={`rounded-2xl border p-3.5 text-start transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isSelected
                      ? 'border-sky-400/50 bg-blue-950/40 shadow-[0_0_24px_-10px_rgba(56,189,248,0.45)]'
                      : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-900/60'
                  }`}
                >
                  <div
                    className="h-2 w-8 rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${tool.accentFrom}, ${tool.accentTo})`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="mt-2.5 text-xs font-semibold text-slate-100 truncate">
                    {tool.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                    {tool.category}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
