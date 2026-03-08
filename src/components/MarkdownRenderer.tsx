import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { cleanFormulaText } from '@/lib/helpers';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Pre-process content to handle common formula patterns
  const processed = preprocessContent(content);

  return (
    <div className="prose prose-sm max-w-none text-card-foreground [&_p]:mb-2 [&_ul]:mb-2 [&_ol]:mb-2 [&_li]:mb-1 [&_h1]:text-lg [&_h2]:text-base [&_h3]:text-sm [&_h1]:font-display [&_h2]:font-display [&_h3]:font-display [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-lg [&_blockquote]:border-l-primary [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground">
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          // Fallback for any raw LaTeX that wasn't caught
          code({ children, className }) {
            const text = String(children);
            if (text.includes('\\') || text.includes('^') || text.includes('_')) {
              return <span className="font-mono text-sm">{cleanFormulaText(text)}</span>;
            }
            return <code className={className}>{children}</code>;
          },
        }}
      >
        {processed}
      </ReactMarkdown>
    </div>
  );
}

function preprocessContent(content: string): string {
  let text = content;
  
  // Convert \[ ... \] block math to $$ ... $$
  text = text.replace(/\\\[(.+?)\\\]/gs, (_, math) => `$$${math.trim()}$$`);
  
  // Convert \( ... \) inline math to $ ... $
  text = text.replace(/\\\((.+?)\\\)/g, (_, math) => `$${math.trim()}$`);
  
  // Handle [ ... ] blocks that look like LaTeX (common AI output pattern)
  text = text.replace(/^\[\s*(\\[a-zA-Z].*?)\s*\]$/gm, (_, math) => `$$${math.trim()}$$`);
  
  return text;
}
