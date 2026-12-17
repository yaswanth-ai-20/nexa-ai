import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Mic,
  MicOff,
  PanelLeft,
  RefreshCw,
  Send,
  Square,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { OrbCanvas } from '@/src/components/three/OrbCanvas';
import { LanguageSelector } from '@/src/components/ui/LanguageSelector';
import { MarkdownRenderer } from '@/src/components/ui/MarkdownRenderer';
import { AI_TOOLS } from '@/src/data/tools';
import type {
  Conversation,
  LanguageCode,
  LocalizedStrings,
  OrbState,
  ToolId,
} from '@/src/types/nexa';
import { ChatSidebar } from './ChatSidebar';

interface ChatViewProps {
  conversations: Conversation[];
  activeConversation: Conversation | null;
  activeTool: ToolId;
  onSelectTool: (toolId: ToolId) => void;
  orbState: OrbState;
  onOrbStateChange: (state: OrbState) => void;
  isGenerating: boolean;
  streamingMessageId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onSendMessage: (content: string, toolId?: ToolId) => void;
  onRegenerateMessage: (messageId: string) => void;
  onStopGeneration: () => void;
  language: LanguageCode;
  onLanguageChange: (code: LanguageCode) => void;
  speechLang: string;
  copy: LocalizedStrings;
}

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

export function ChatView({
  conversations,
  activeConversation,
  activeTool,
  onSelectTool,
  orbState,
  onOrbStateChange,
  isGenerating,
  streamingMessageId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onSendMessage,
  onRegenerateMessage,
  onStopGeneration,
  language,
  onLanguageChange,
  speechLang,
  copy,
}: ChatViewProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const voiceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Collapse sidebar by default on narrow viewports
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, streamingMessageId]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (voiceTimerRef.current) window.clearTimeout(voiceTimerRef.current);
    };
  }, []);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    if (voiceTimerRef.current) {
      window.clearTimeout(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    setIsListening(false);
    if (!isGenerating) onOrbStateChange('idle');
  };

  const toggleVoice = () => {
    if (isListening) {
      stopVoice();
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
        recognition.onerror = () => stopVoice();
        recognition.onend = () => stopVoice();
        recognitionRef.current = recognition;
        recognition.start();
        return;
      } catch {
        // Fallback below
      }
    }

    voiceTimerRef.current = window.setTimeout(() => {
      setInput(copy.prompts[1].prompt);
      setIsListening(false);
      if (!isGenerating) onOrbStateChange('idle');
    }, 2000);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isGenerating) return;
    if (isListening) stopVoice();
    onSendMessage(trimmed, activeTool);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const currentTool = AI_TOOLS.find((t) => t.id === activeTool) ?? AI_TOOLS[0];
  const messages = activeConversation?.messages ?? [];

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-[#04060d]">
      <ChatSidebar
        conversations={conversations}
        activeId={activeConversation?.id ?? null}
        isOpen={sidebarOpen}
        onCloseMobile={() => {
          if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setSidebarOpen(false);
          }
        }}
        onSelectConversation={onSelectConversation}
        onNewChat={onNewChat}
        onDeleteConversation={onDeleteConversation}
        copy={copy}
      />

      {/* Main Chat Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Workspace Toolbar */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 bg-[#050915]/80 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white transition-colors shrink-0"
            >
              <PanelLeft className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-10 w-10 shrink-0">
                <OrbCanvas orbState={orbState} size="compact" interactive={false} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm font-semibold text-slate-100">
                    {activeConversation?.title ?? copy.newChat}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span className="text-sky-400">{copy.states[orbState]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{currentTool.name}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <select
              aria-label={copy.activeToolLabel}
              value={activeTool}
              onChange={(e) => onSelectTool(e.target.value as ToolId)}
              className="hidden sm:block rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs text-slate-200 focus:border-blue-500/50 focus:outline-none"
            >
              {AI_TOOLS.map((tool) => (
                <option key={tool.id} value={tool.id} className="bg-[#080d1d] text-slate-100">
                  {tool.name}
                </option>
              ))}
            </select>

            <LanguageSelector value={language} onChange={onLanguageChange} compact />
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl space-y-6">
            {messages.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center py-8 text-center"
              >
                <div className="h-44 w-44">
                  <OrbCanvas orbState={orbState} size="hero" interactive />
                </div>
                <h2 className="font-display mt-3 text-xl sm:text-2xl font-semibold text-slate-100">
                  {currentTool.name}
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-400">
                  {currentTool.description}
                </p>

                <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                  {copy.prompts.slice(0, 2).map((p) => (
                    <button
                      key={p.title}
                      type="button"
                      onClick={() => onSendMessage(p.prompt, p.toolId)}
                      className="nexa-glass rounded-2xl p-4 text-start transition-colors hover:border-blue-500/40"
                    >
                      <div className="text-xs font-semibold text-slate-100">{p.title}</div>
                      <div className="mt-1 text-xs text-slate-400 line-clamp-2">{p.prompt}</div>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  const isStreamingThis = isGenerating && streamingMessageId === msg.id;

                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 ${
                          isUser
                            ? 'bg-gradient-to-br from-blue-600/25 to-violet-600/25 border border-blue-500/35 text-slate-100'
                            : 'nexa-glass text-slate-100 w-full'
                        }`}
                      >
                        {/* Message Header Metadata */}
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <span className="font-medium text-slate-300">
                            {isUser ? 'You' : 'NEXA AI'}
                          </span>
                          <div className="flex items-center gap-2 tabular-nums">
                            {!isUser && <span>{copy.previewBadge}</span>}
                            {!isUser && <span aria-hidden="true">·</span>}
                            <span>{msg.timestamp}</span>
                          </div>
                        </div>

                        {/* Message Body */}
                        {isUser ? (
                          <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        ) : (
                          <div>
                            {isStreamingThis && msg.content.length === 0 ? (
                              <div className="flex items-center gap-2 py-2 text-sm text-sky-300">
                                <span>{copy.states.thinking}</span>
                                <span className="inline-flex gap-1" aria-hidden="true">
                                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-bounce [animation-delay:-0.2s]" />
                                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-bounce [animation-delay:-0.1s]" />
                                  <span className="h-1.5 w-1.5 rounded-full bg-violet-400 animate-bounce" />
                                </span>
                              </div>
                            ) : (
                              <MarkdownRenderer content={msg.content} />
                            )}

                            {isStreamingThis && msg.content.length > 0 && (
                              <span
                                className="inline-block h-4 w-1.5 ms-1 align-middle bg-sky-400"
                                aria-hidden="true"
                              />
                            )}

                            {/* Assistant Message Actions */}
                            {!isStreamingThis && msg.content.length > 0 && (
                              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                                <button
                                  type="button"
                                  onClick={() => handleCopyMessage(msg.id, msg.content)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                                      <span>{copy.copied}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{copy.copyResponse}</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onRegenerateMessage(msg.id)}
                                  disabled={isGenerating}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-700 hover:text-white transition-colors disabled:opacity-40"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{copy.regenerate}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="border-t border-slate-800/80 bg-[#050814]/90 px-4 py-3.5 sm:px-6">
          <div className="mx-auto max-w-3xl">
            {isGenerating && (
              <div className="mb-2.5 flex justify-center">
                <button
                  type="button"
                  onClick={onStopGeneration}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/50 transition-colors"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{copy.stopGeneration}</span>
                </button>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="nexa-glass-elevated flex items-end gap-2 rounded-2xl p-2 sm:p-2.5 focus-within:border-sky-400/50"
            >
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isListening ? copy.voiceListeningPlaceholder : copy.inputPlaceholder
                }
                aria-label={copy.inputPlaceholder}
                className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />

              <button
                type="button"
                onClick={toggleVoice}
                aria-label={isListening ? copy.micStopLabel : copy.micLabel}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-all shrink-0 ${
                  isListening
                    ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                    : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {isListening ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
              </button>

              <button
                type="submit"
                disabled={!input.trim() || isGenerating}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(59,130,246,0.5)] transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <span className="hidden sm:inline">{copy.sendLabel}</span>
                <Send className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
