import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  MessageSquare,
  Mic,
  Palette,
  PenTool,
} from 'lucide-react';
import { AI_TOOLS } from '@/src/data/tools';
import type { LocalizedStrings, ToolId } from '@/src/types/nexa';

interface ToolsDashboardProps {
  activeTool: ToolId;
  onLaunchTool: (toolId: ToolId, starterPrompt?: string) => void;
  copy: LocalizedStrings;
}

const TOOL_ICONS: Record<ToolId, typeof MessageSquare> = {
  general: MessageSquare,
  coding: Code2,
  study: BookOpen,
  writing: PenTool,
  creative: Palette,
  voice: Mic,
};

export function ToolsDashboard({ activeTool, onLaunchTool, copy }: ToolsDashboardProps) {
  return (
    <div className="relative mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="max-w-2xl">
        <p className="text-xs sm:text-sm text-sky-400">{copy.previewBadge}</p>
        <h1
          className="font-display mt-2 text-2xl sm:text-4xl font-bold tracking-tight text-slate-50"
          style={{ textWrap: 'balance' }}
        >
          {copy.toolsPageTitle}
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-300/90">
          {copy.toolsPageSubtitle}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {AI_TOOLS.map((tool, index) => {
          const Icon = TOOL_ICONS[tool.id];
          const isCurrent = activeTool === tool.id;

          return (
            <motion.article
              key={tool.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className={`nexa-glass group flex flex-col justify-between rounded-2xl p-6 transition-all duration-200 hover:-translate-y-0.5 ${
                isCurrent ? 'border-sky-400/50 shadow-[0_0_36px_-14px_rgba(56,189,248,0.4)]' : 'hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10"
                    style={{
                      background: `linear-gradient(135deg, ${tool.accentFrom}28, ${tool.accentTo}28)`,
                    }}
                  >
                    <Icon className="h-5 w-5 text-sky-300" aria-hidden="true" />
                  </div>
                  <span className="text-xs text-slate-400">{tool.category}</span>
                </div>

                <h2 className="font-display mt-5 text-lg font-semibold text-slate-50">
                  {tool.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300/85">
                  {tool.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                  {tool.capabilities.map((cap, capIndex) => (
                    <span key={cap} className="inline-flex items-center gap-2">
                      {capIndex > 0 && <span aria-hidden="true">·</span>}
                      <span>{cap}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                <button
                  type="button"
                  onClick={() => onLaunchTool(tool.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600/90 to-violet-600/90 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <span>{copy.launchTool}</span>
                  <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onLaunchTool(tool.id, tool.starterPrompt)}
                  className="text-xs font-medium text-slate-300 hover:text-sky-300 transition-colors"
                >
                  Run sample prompt
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
