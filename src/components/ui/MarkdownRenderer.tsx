import { Check, Copy, Terminal } from 'lucide-react';
import { Fragment, useState } from 'react';

interface MarkdownRendererProps {
  content: string;
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div
      dir="ltr"
      className="my-3.5 overflow-hidden rounded-xl border border-slate-800/90 bg-[#050814]"
    >
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/70 px-3.5 py-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span className="font-mono lowercase">{language || 'code'}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-slate-200 font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  // Split inline code, bold, italic
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          dir="ltr"
          className="rounded-md border border-slate-700/70 bg-slate-900/90 px-1.5 py-0.5 text-[0.86em] font-mono text-sky-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 2) {
      return (
        <em key={idx} className="italic text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

function renderTextSegment(segment: string) {
  const lines = segment.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="font-display mt-3 mb-1.5 text-base font-semibold text-slate-50">
          {renderInline(trimmed.slice(4))}
        </h3>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h4 key={i} className="font-display mt-3 mb-1 text-sm font-semibold text-sky-200">
          {renderInline(trimmed.slice(5))}
        </h4>,
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="font-display mt-3.5 mb-2 text-lg font-semibold text-slate-50">
          {renderInline(trimmed.slice(3))}
        </h2>,
      );
      i++;
      continue;
    }

    // Table detection
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const parseRow = (row: string) =>
          row
            .split('|')
            .slice(1, -1)
            .map((cell) => cell.trim());
        const headers = parseRow(tableLines[0]);
        const bodyRows = tableLines.slice(2).map(parseRow);
        elements.push(
          <div key={`tbl-${i}`} className="my-3.5 overflow-x-auto rounded-xl border border-slate-800/80">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-900/80 text-slate-300">
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-3.5 py-2.5 font-semibold text-start border-b border-slate-800">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-900/40">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2.5 text-slate-300">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
      }
      continue;
    }

    // Blockquote (clean rounded surface, no thick left border)
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <blockquote
          key={`q-${i}`}
          className="my-3 rounded-xl border border-blue-500/20 bg-blue-950/25 px-4 py-3 text-sm text-slate-200"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const items: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* '))
      ) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-2.5 space-y-1.5 ps-5 list-disc marker:text-sky-400">
          {items.map((item, idx) => (
            <li key={idx} className="text-sm leading-relaxed text-slate-200">
              {renderInline(item)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-2.5 space-y-1.5 ps-5 list-decimal marker:text-violet-400">
          {items.map((item, idx) => (
            <li key={idx} className="text-sm leading-relaxed text-slate-200">
              {renderInline(item)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph
    elements.push(
      <p key={`p-${i}`} className="my-2 text-sm sm:text-[15px] leading-relaxed text-slate-200">
        {renderInline(trimmed)}
      </p>,
    );
    i++;
  }

  return elements;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Split fenced code blocks cleanly, including partial open blocks during typing animation
  const parts = content.split(/(```[\s\S]*?(?:```|$))/g);

  return (
    <div className="space-y-1">
      {parts.map((part, index) => {
        if (part.startsWith('```')) {
          const lines = part.slice(3).split('\n');
          const lang = (lines[0] ?? '').trim();
          const bodyRaw = lines.slice(1).join('\n');
          const cleanCode = bodyRaw.endsWith('```') ? bodyRaw.slice(0, -3).trimEnd() : bodyRaw;
          return <CodeBlock key={index} language={lang} code={cleanCode} />;
        }
        return <Fragment key={index}>{renderTextSegment(part)}</Fragment>;
      })}
    </div>
  );
}
