import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Plus, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { AI_TOOLS } from '@/src/data/tools';
import type { Conversation, LocalizedStrings } from '@/src/types/nexa';

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onCloseMobile: () => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  copy: LocalizedStrings;
}

export function ChatSidebar({
  conversations,
  activeId,
  isOpen,
  onCloseMobile,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  copy,
}: ChatSidebarProps) {
  const [query, setQuery] = useState('');

  const filtered = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const todayList = filtered.filter((c) => c.group === 'today');
  const earlierList = filtered.filter((c) => c.group === 'earlier');

  const renderGroup = (title: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1">
        <div className="px-2.5 py-1 text-xs font-medium text-slate-400">{title}</div>
        {items.map((conv) => {
          const isActive = conv.id === activeId;
          const toolName = AI_TOOLS.find((t) => t.id === conv.toolId)?.name ?? 'General AI Chat';
          return (
            <div
              key={conv.id}
              className={`group relative flex items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 transition-colors ${
                isActive
                  ? 'bg-blue-600/15 border border-blue-500/30 text-white'
                  : 'border border-transparent text-slate-300 hover:bg-slate-900/80 hover:text-white'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectConversation(conv.id);
                  onCloseMobile();
                }}
                className="flex min-w-0 flex-1 items-start gap-2.5 text-start focus:outline-none"
              >
                <MessageSquare
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{conv.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 tabular-nums">
                    <span className="truncate">{toolName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{conv.updatedAt}</span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteConversation(conv.id);
                }}
                aria-label={`Delete ${conv.title}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300 transition-all"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex h-full w-[280px] flex-col border-e border-slate-800/80 bg-[#050814]/95">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3.5">
        <span className="font-display text-sm font-semibold text-slate-100">
          {copy.sidebarTitle}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-blue-500/25 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.newChat}</span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* History Search */}
      <div className="p-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchHistory}
            aria-label={copy.searchHistory}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/70 py-2 ps-8 pe-3 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500/50 focus:outline-none"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {filtered.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-500">
            {copy.noConversations}
          </p>
        ) : (
          <>
            {renderGroup(copy.todayLabel, todayList)}
            {renderGroup(copy.earlierLabel, earlierList)}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="hidden lg:block shrink-0 overflow-hidden"
          >
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Mobile / Tablet Slide-over Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-start lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? '100%' : '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-[280px]"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
