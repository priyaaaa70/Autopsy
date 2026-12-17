import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// An element with fixed classes. react-markdown also passes its syntax-tree
// `node`, which is cleared so it does not reach the DOM.
const styled = (Tag, className) => (props) => (
    <Tag {...props} node={undefined} className={className} />
);

const heading = styled("h4", "font-semibold text-ink mt-4 first:mt-0 mb-1");

const components = {
    h1: heading,
    h2: heading,
    h3: heading,
    h4: heading,
    // pre-line keeps single line breaks, which Markdown would join
    p: styled("p", "mb-2 last:mb-0 whitespace-pre-line"),
    ul: styled("ul", "list-disc pl-5 mb-2 space-y-1"),
    ol: styled("ol", "list-decimal pl-5 mb-2 space-y-1"),
    strong: styled("strong", "font-semibold text-ink"),
    table: (props) => (
        <div className="overflow-x-auto mb-2">
            <table
                {...props}
                node={undefined}
                className="text-sm border-collapse"
            />
        </div>
    ),
    th: styled("th", "border border-line px-2 py-1 text-left"),
    td: styled("td", "border border-line px-2 py-1"),
};

// The model answers in Markdown (numbered sections, bullets, bold). Raw HTML
// in the answer is not rendered, so the text cannot inject markup.
const InsightText = ({ text }) => (
    <div className="text-ink-soft leading-relaxed">
        <Markdown remarkPlugins={[remarkGfm]} components={components}>
            {text}
        </Markdown>
    </div>
);

export default InsightText;
