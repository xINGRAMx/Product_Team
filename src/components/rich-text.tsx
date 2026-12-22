import Markdown from "react-markdown";

/** Text an agent wrote. Images are left out, so nothing loads by itself. */
export function RichText({ children }: { children: string }) {
  return (
    <div className="rich-text">
      <Markdown
        disallowedElements={["img"]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {children}
      </Markdown>
    </div>
  );
}
