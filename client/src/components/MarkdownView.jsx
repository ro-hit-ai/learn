import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

const components = {
  a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
};

export default function MarkdownView({ children, className = '' }) {
  return (
    <div className={`prose prose-slate max-w-none dark:prose-invert prose-pre:p-0 prose-code:before:content-none prose-code:after:content-none ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]} components={components}>
        {children ?? ''}
      </ReactMarkdown>
    </div>
  );
}
