import "highlight.js/styles/github-dark.css";

import { Check, Copy } from "lucide-react";
import {
  isValidElement,
  memo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";

function extractTextContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextContent).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return "";
}

function detectLanguage(className?: string): string {
  if (!className) return "text";
  const match = className.match(/language-([a-zA-Z0-9_+-]+)/);
  return match ? match[1] : "text";
}

function CodeBlock({
  language,
  rawCode,
  children,
}: {
  language: string;
  rawCode: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode.replace(/\n$/, ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write may fail in restricted contexts
    }
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-[2px] border border-[#2E2C28] bg-[#141413] text-[#FAF9F5]">
      <div className="flex items-center justify-between border-b border-[#2A2926] bg-[#1C1C1A] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8B3A8]">
        <span>{language}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1.5 rounded-[2px] px-2 py-0.5 text-[11px] font-medium text-[#FAF9F5] transition-colors duration-150 hover:bg-[#2A2926]"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#FAF9F5]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto bg-[#141413] p-3.5 font-mono text-xs leading-relaxed text-[#FAF9F5]">
        {children}
      </pre>
    </div>
  );
}

const markdownComponents: Components = {
  pre({ children }) {
    const childEl = Array.isArray(children) ? children[0] : children;
    if (
      isValidElement<{ className?: string; children?: ReactNode }>(childEl)
    ) {
      const codeEl = childEl as ReactElement<{
        className?: string;
        children?: ReactNode;
      }>;
      const language = detectLanguage(codeEl.props.className);
      const rawCode = extractTextContent(codeEl.props.children);
      return (
        <CodeBlock language={language} rawCode={rawCode}>
          {children}
        </CodeBlock>
      );
    }
    return (
      <pre className="my-3.5 overflow-x-auto rounded-[2px] border border-[#2E2C28] bg-[#141413] p-3.5 font-mono text-xs text-[#FAF9F5]">
        {children}
      </pre>
    );
  },
  code({ className, children, ...props }) {
    const isBlock =
      Boolean(className && className.includes("language-")) ||
      Boolean(className && className.includes("hljs"));
    if (isBlock) {
      return (
        <code className={`${className ?? ""} font-mono`} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-rail)] px-1.5 py-0.5 font-mono text-[0.85em] text-[var(--text-primary)]"
        {...props}
      >
        {children}
      </code>
    );
  },
  table({ children }) {
    return (
      <div className="my-3.5 overflow-x-auto rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full border-collapse text-left text-xs">
          {children}
        </table>
      </div>
    );
  },
  thead({ children }) {
    return (
      <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-rail)] font-mono text-[11px] uppercase tracking-[0.04em] text-[var(--text-primary)]">
        {children}
      </thead>
    );
  },
  th({ children }) {
    return <th className="px-3.5 py-2.5 font-semibold">{children}</th>;
  },
  td({ children }) {
    return (
      <td className="border-t border-[var(--border-hairline)] px-3.5 py-2.5 text-[var(--text-secondary)]">
        {children}
      </td>
    );
  },
  a({ href, children }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-[var(--text-primary)] underline decoration-[var(--bracket-mark)] underline-offset-2 transition-colors duration-150 hover:decoration-[var(--text-primary)]"
      >
        {children}
      </a>
    );
  },
  h1({ children }) {
    return (
      <h1 className="mt-5 mb-2 font-serif text-2xl leading-[1.12] tracking-[-0.02em] text-[var(--text-primary)] first:mt-0">
        {children}
      </h1>
    );
  },
  h2({ children }) {
    return (
      <h2 className="mt-4 mb-2 font-serif text-xl leading-[1.15] tracking-[-0.015em] text-[var(--text-primary)] first:mt-0">
        {children}
      </h2>
    );
  },
  h3({ children }) {
    return (
      <h3 className="mt-3.5 mb-1.5 text-[15px] font-semibold text-[var(--text-primary)] first:mt-0">
        {children}
      </h3>
    );
  },
  p({ children }) {
    return (
      <p className="my-2.5 leading-[1.65] first:mt-0 last:mb-0">{children}</p>
    );
  },
  ul({ children }) {
    return (
      <ul className="my-2.5 list-disc space-y-1.5 pl-5 text-[var(--text-primary)]">
        {children}
      </ul>
    );
  },
  ol({ children }) {
    return (
      <ol className="my-2.5 list-decimal space-y-1.5 pl-5 text-[var(--text-primary)]">
        {children}
      </ol>
    );
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-3.5 border-l-2 border-[var(--text-primary)] bg-[var(--bg-rail)]/70 py-1.5 pl-3.5 pr-2 text-[var(--text-secondary)] italic">
        {children}
      </blockquote>
    );
  },
};

export const MarkdownMessage = memo(function MarkdownMessage({
  content,
}: {
  content: string;
}) {
  return (
    <div className="break-words text-[15px] leading-[1.65] text-[var(--text-primary)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});
