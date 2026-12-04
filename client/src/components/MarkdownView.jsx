import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
};

// compact: small text for side panels. Otherwise the comfortable reading size.
export default function MarkdownView({ children, className = '', compact = false }) {
  return (
    <div className={`prose prose-slate dark:prose-invert prose-pre:p-0 prose-code:before:content-none prose-code:after:content-none ${compact ? 'prose-sm max-w-none' : 'reading'} ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={components}>
        {children ?? ''}
      </ReactMarkdown>
    </div>
  );
}
