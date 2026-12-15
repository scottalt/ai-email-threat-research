import { MenuSlot } from '@/components/NavBar';
import { Hardware, Workstation } from '@/components/Workstation';
import { readFileSync } from 'fs';
import { join } from 'path';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';

export const metadata = {
  title: 'Research Methodology',
  description: 'Full methodology for the State of Phishing in the GenAI Era research study.',
};

const components: Components = {
  strong: ({ children }) => <strong className="text-[var(--c-primary)] font-bold">{children}</strong>,
  em: ({ children }) => <em className="text-[var(--c-accent)] not-italic">{children}</em>,
  ul: ({ children }) => <ul className="mb-3 space-y-1 pl-3">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 space-y-1 pl-3 list-decimal list-inside">{children}</ol>,
  li: ({ children }) => (
    <li className="flex gap-2">
      <span className="text-[var(--c-dark)] shrink-0">▸</span>
      <span>{children}</span>
    </li>
  ),
  code: ({ children, className }) => {
    const isBlock = className?.startsWith('language-');
    if (isBlock) {
      return (
        <code className="block bg-[#020c02] border border-[color-mix(in_srgb,var(--c-primary)_15%,transparent)] px-3 py-2 text-[var(--c-primary)] text-sm font-mono leading-relaxed overflow-x-auto whitespace-pre mb-3">
          {children}
        </code>
      );
    }
    return <code className="text-[var(--c-primary)] bg-[#020c02] px-1 font-mono text-sm">{children}</code>;
  },
  pre: ({ children }) => <div className="mb-3">{children}</div>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-[color-mix(in_srgb,var(--c-primary)_30%,transparent)] pl-3 my-3">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-[color-mix(in_srgb,var(--c-primary)_15%,transparent)] my-4" />,
  table: ({ children }) => (
    <div className="overflow-x-auto mb-4">
      <table className="w-full text-sm font-mono border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead>{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => (
    <tr className="border-b border-[color-mix(in_srgb,var(--c-primary)_10%,transparent)]">{children}</tr>
  ),
  th: ({ children }) => (
    <th className="text-left text-[var(--c-dark)] tracking-widest py-1 pr-4 font-normal text-sm">
      {children}
    </th>
  ),
  td: ({ children }) => <td className="text-[var(--c-secondary)] py-1 pr-4 align-top">{children}</td>,
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-[var(--c-secondary)] underline hover:text-[var(--c-primary)] transition-colors"
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  ),
};

export default function MethodologyPage() {
  const content = readFileSync(join(process.cwd(), 'docs/research/methodology.md'), 'utf-8');

  const [introduction, ...sections] = content.split(/^---\s*$/m);

  return (
    <Workstation
      screen="methodology"
      title="Methodology"
      actions={<MenuSlot />}
      prompt="Reading study notes"
      info="Threat Terminal"
    >
      <main className="screen">
        <div className="intro">
          <Hardware part="tray" />
          <ReactMarkdown components={components}>{introduction}</ReactMarkdown>
        </div>
        {sections.map((section, index) => (
          <section key={index} className="paper">
            <ReactMarkdown components={components}>{section}</ReactMarkdown>
          </section>
        ))}
      </main>
    </Workstation>
  );
}
