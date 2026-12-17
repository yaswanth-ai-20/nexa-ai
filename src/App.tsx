import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatView } from '@/src/components/chat/ChatView';
import { HomeView } from '@/src/components/home/HomeView';
import { ToolsDashboard } from '@/src/components/tools/ToolsDashboard';
import { Navbar } from '@/src/components/ui/Navbar';
import { getLanguageConfig, LOCALIZED_COPY } from '@/src/data/languages';
import {
  buildPreviewSampleResponse,
  INITIAL_SAMPLE_CONVERSATIONS,
} from '@/src/data/sampleConversations';
import type {
  AppView,
  ChatMessage,
  Conversation,
  LanguageCode,
  OrbState,
  ToolId,
} from '@/src/types/nexa';

const STORAGE_KEY_CONVERSATIONS = 'nexa_ai_preview_conversations_v1';
const STORAGE_KEY_LANGUAGE = 'nexa_ai_language_v1';

function formatNowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [activeTool, setActiveTool] = useState<ToolId>('general');
  const [language, setLanguage] = useState<LanguageCode>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(STORAGE_KEY_LANGUAGE) as LanguageCode | null;
    return saved && saved in LOCALIZED_COPY ? saved : 'en';
  });

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    if (typeof window === 'undefined') return INITIAL_SAMPLE_CONVERSATIONS;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_CONVERSATIONS);
      if (raw) {
        const parsed = JSON.parse(raw) as Conversation[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to defaults
    }
    return INITIAL_SAMPLE_CONVERSATIONS;
  });

  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    () => INITIAL_SAMPLE_CONVERSATIONS[0]?.id ?? null,
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);

  const thinkingTimerRef = useRef<number | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const regenCountRef = useRef<Record<string, number>>({});

  const langConfig = getLanguageConfig(language);
  const copy = LOCALIZED_COPY[language];

  // Sync RTL/LTR direction and lang attribute on documentElement
  useEffect(() => {
    document.documentElement.dir = langConfig.dir;
    document.documentElement.lang = langConfig.code;
    window.localStorage.setItem(STORAGE_KEY_LANGUAGE, language);
  }, [language, langConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CONVERSATIONS, JSON.stringify(conversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations]);

  const clearTimers = useCallback(() => {
    if (thinkingTimerRef.current) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    if (typingTimerRef.current) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const streamAssistantPreview = useCallback(
    (conversationId: string, assistantMessageId: string, fullText: string) => {
      clearTimers();
      setIsGenerating(true);
      setStreamingMessageId(assistantMessageId);
      setOrbState('thinking');

      // Thinking phase -> Responding phase with smooth typing animation
      thinkingTimerRef.current = window.setTimeout(() => {
        setOrbState('responding');
        const words = fullText.split(/(\s+)/);
        let cursor = 0;

        typingTimerRef.current = window.setInterval(() => {
          cursor = Math.min(words.length, cursor + 3);
          const partial = words.slice(0, cursor).join('');

          setConversations((prev) =>
            prev.map((c) =>
              c.id === conversationId
                ? {
                    ...c,
                    messages: c.messages.map((m) =>
                      m.id === assistantMessageId ? { ...m, content: partial } : m,
                    ),
                  }
                : c,
            ),
          );

          if (cursor >= words.length) {
            clearTimers();
            setIsGenerating(false);
            setStreamingMessageId(null);
            setOrbState('idle');
          }
        }, 32);
      }, 850);
    },
    [clearTimers],
  );

  const handleStopGeneration = useCallback(() => {
    clearTimers();
    if (streamingMessageId) {
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === streamingMessageId && !m.content.trim()
              ? { ...m, content: '*Generation stopped.*' }
              : m,
          ),
        })),
      );
    }
    setIsGenerating(false);
    setStreamingMessageId(null);
    setOrbState('idle');
  }, [clearTimers, streamingMessageId]);

  const handleNewChat = useCallback(() => {
    clearTimers();
    setIsGenerating(false);
    setStreamingMessageId(null);
    setOrbState('idle');
    setActiveConversationId(null);
    setActiveView('chat');
  }, [clearTimers]);

  const handleSendMessage = useCallback(
    (prompt: string, overrideToolId?: ToolId) => {
      const toolUsed = overrideToolId ?? activeTool;
      const now = formatNowTime();
      const userMsgId = `u-${Date.now()}`;
      const assistantMsgId = `a-${Date.now() + 1}`;

      const userMsg: ChatMessage = {
        id: userMsgId,
        role: 'user',
        content: prompt,
        timestamp: now,
        toolId: toolUsed,
      };
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: now,
        toolId: toolUsed,
        isPreviewSample: true,
      };

      let targetId = activeConversationId;

      if (!targetId) {
        targetId = `conv-${Date.now()}`;
        const newConv: Conversation = {
          id: targetId,
          title: prompt.length > 42 ? `${prompt.slice(0, 42)}…` : prompt,
          toolId: toolUsed,
          language,
          updatedAt: now,
          group: 'today',
          messages: [userMsg, assistantPlaceholder],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetId);
      } else {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetId
              ? {
                  ...c,
                  updatedAt: now,
                  messages: [...c.messages, userMsg, assistantPlaceholder],
                }
              : c,
          ),
        );
      }

      setActiveView('chat');
      const fullPreview = buildPreviewSampleResponse(prompt, toolUsed, language, 0);
      streamAssistantPreview(targetId, assistantMsgId, fullPreview);
    },
    [activeConversationId, activeTool, language, streamAssistantPreview],
  );

  const handleSubmitFromHome = useCallback(
    (prompt: string, toolId?: ToolId) => {
      if (toolId) setActiveTool(toolId);
      // Create a fresh thread when starting from Home
      const toolUsed = toolId ?? activeTool;
      const now = formatNowTime();
      const newConvId = `conv-${Date.now()}`;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: prompt,
        timestamp: now,
        toolId: toolUsed,
      };
      const assistantMsgId = `a-${Date.now() + 1}`;
      const assistantMsg: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: now,
        toolId: toolUsed,
        isPreviewSample: true,
      };

      const newConv: Conversation = {
        id: newConvId,
        title: prompt.length > 42 ? `${prompt.slice(0, 42)}…` : prompt,
        toolId: toolUsed,
        language,
        updatedAt: now,
        group: 'today',
        messages: [userMsg, assistantMsg],
      };

      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConvId);
      setActiveView('chat');

      const fullPreview = buildPreviewSampleResponse(prompt, toolUsed, language, 0);
      streamAssistantPreview(newConvId, assistantMsgId, fullPreview);
    },
    [activeTool, language, streamAssistantPreview],
  );

  const handleRegenerateMessage = useCallback(
    (assistantMessageId: string) => {
      if (!activeConversationId || isGenerating) return;
      const conv = conversations.find((c) => c.id === activeConversationId);
      if (!conv) return;

      const idx = conv.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx === -1) return;

      // Find preceding user message
      let prompt = conv.title;
      for (let i = idx - 1; i >= 0; i--) {
        if (conv.messages[i].role === 'user') {
          prompt = conv.messages[i].content;
          break;
        }
      }

      const nextVariant = (regenCountRef.current[assistantMessageId] ?? 0) + 1;
      regenCountRef.current[assistantMessageId] = nextVariant;

      // Clear content before streaming regenerated preview
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, content: '' } : m,
                ),
              }
            : c,
        ),
      );

      const newResponse = buildPreviewSampleResponse(
        prompt,
        conv.toolId,
        language,
        nextVariant,
      );
      streamAssistantPreview(activeConversationId, assistantMessageId, newResponse);
    },
    [activeConversationId, conversations, isGenerating, language, streamAssistantPreview],
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConversationId === id) {
          setActiveConversationId(next[0]?.id ?? null);
        }
        return next;
      });
    },
    [activeConversationId],
  );

  const handleLaunchTool = useCallback(
    (toolId: ToolId, starterPrompt?: string) => {
      setActiveTool(toolId);
      if (starterPrompt) {
        handleSubmitFromHome(starterPrompt, toolId);
      } else {
        setActiveConversationId(null);
        setOrbState(toolId === 'voice' ? 'listening' : 'idle');
        setActiveView('chat');
      }
    },
    [handleSubmitFromHome],
  );

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  return (
    <div dir={langConfig.dir} className="min-h-screen flex flex-col text-slate-100">
      <Navbar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          if (view === 'home' && !isGenerating) setOrbState('idle');
        }}
        onNewChat={handleNewChat}
        copy={copy}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activeView === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <HomeView
                orbState={orbState}
                onOrbStateChange={setOrbState}
                language={language}
                onLanguageChange={setLanguage}
                speechLang={langConfig.speechLang}
                activeTool={activeTool}
                onSelectTool={(id) => {
                  setActiveTool(id);
                  if (id === 'voice') setOrbState('listening');
                }}
                onOpenToolsDashboard={() => setActiveView('tools')}
                onSubmitPrompt={handleSubmitFromHome}
                copy={copy}
              />
            </motion.div>
          )}

          {activeView === 'chat' && (
            <motion.div
              key="view-chat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChatView
                conversations={conversations}
                activeConversation={activeConversation}
                activeTool={activeTool}
                onSelectTool={setActiveTool}
                orbState={orbState}
                onOrbStateChange={setOrbState}
                isGenerating={isGenerating}
                streamingMessageId={streamingMessageId}
                onSelectConversation={(id) => {
                  clearTimers();
                  setIsGenerating(false);
                  setStreamingMessageId(null);
                  setOrbState('idle');
                  setActiveConversationId(id);
                }}
                onNewChat={handleNewChat}
                onDeleteConversation={handleDeleteConversation}
                onSendMessage={handleSendMessage}
                onRegenerateMessage={handleRegenerateMessage}
                onStopGeneration={handleStopGeneration}
                language={language}
                onLanguageChange={setLanguage}
                speechLang={langConfig.speechLang}
                copy={copy}
              />
            </motion.div>
          )}

          {activeView === 'tools' && (
            <motion.div
              key="view-tools"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <ToolsDashboard
                activeTool={activeTool}
                onLaunchTool={handleLaunchTool}
                copy={copy}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
