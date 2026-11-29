// Server components for the book's building blocks inside an article.
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { SOURCE_URL } from "@/lib/paths";
import { CopyButton } from "./CopyButton";

export function BookLink({ href = "", children, ...rest }: ComponentProps<"a">) {
  if (href.startsWith("/")) {
    // Prose holds hundreds of links; prefetching them all would waste bandwidth.
    return (
      <Link href={href} prefetch={false} {...rest}>
        {children}
      </Link>
    );
  }
  if (href.startsWith("#")) return <a href={href} {...rest}>{children}</a>;
  return (
    <a href={href} className="external" rel="noreferrer" {...rest}>
      {children}
    </a>
  );
}

const CALLOUTS: Record<string, { label: string; icon: string }> = {
  tip: { label: "Tip", icon: "M8 1.5a4.5 4.5 0 0 0-2.5 8.2V12h5V9.7A4.5 4.5 0 0 0 8 1.5zM6 13.5h4" },
  warning: { label: "Warning", icon: "M8 1.8 15 14H1zM8 6v4M8 11.6v.4" },
  version: { label: "Version note", icon: "M2 3h12v10H2zM5 6.5h6M5 9.5h4" },
  interview: { label: "Interview", icon: "M2 3h12v8H7l-3 3v-3H2z" },
  exercise: { label: "Exercise", icon: "M3 2h10v12H3zM5.5 6l1.5 1.5L10.5 4M5.5 11h5" },
};

export function Callout({ children, ...props }: { children?: ReactNode; "data-callout"?: string }) {
  const type = props["data-callout"] ?? "tip";
  const meta = CALLOUTS[type] ?? CALLOUTS.tip!;
  return (
    <aside className={`callout callout-${type}`} aria-label={meta.label}>
      <p className="callout-label">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d={meta.icon} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
        {meta.label}
      </p>
      <div className="callout-body">{children}</div>
    </aside>
  );
}

type CodeBlockProps = {
  children?: ReactNode;
  "data-lang"?: string;
  "data-title"?: string;
  "data-title-kind"?: string;
  "data-variant"?: "code" | "terminal" | "diagram";
  "data-code"?: string;
};

const LANG_LABEL: Record<string, string> = {
  ts: "TypeScript", tsx: "TSX", js: "JavaScript", json: "JSON", bash: "Shell", css: "CSS",
  html: "HTML", sql: "SQL", yaml: "YAML", markdown: "Markdown", text: "Text", diagram: "Diagram",
};

export function CodeBlock(props: CodeBlockProps) {
  const variant = props["data-variant"] ?? "code";
  const code = props["data-code"] ?? "";
  const title = props["data-title"];
  const lang = props["data-lang"] ?? "text";
  // For terminal blocks, Copy takes the commands only, without "$ " and the output.
  const copyText =
    variant === "terminal"
      ? code.split("\n").filter((l) => l.startsWith("$ ")).map((l) => l.slice(2)).join("\n")
      : code;
  const path = title?.split(" ")[0];
  const label = variant === "terminal" ? "Terminal" : (LANG_LABEL[lang] ?? lang);
  return (
    <div className={`codeblock codeblock-${variant}`} data-pagefind-ignore="">
      <div className="codeblock-bar">
        {title ? (
          <span className="codeblock-title">
            {props["data-title-kind"] === "excerpt" && <span className="codeblock-kind">excerpt</span>}
            {SOURCE_URL && path ? (
              <a href={`${SOURCE_URL}/${path}`} rel="noreferrer">
                {title}
              </a>
            ) : (
              title
            )}
          </span>
        ) : (
          <span className="codeblock-title codeblock-title-muted">{label}</span>
        )}
        {title && <span className="codeblock-lang">{label}</span>}
        {variant !== "diagram" && <CopyButton text={copyText} label={variant === "terminal" ? "Copy command" : "Copy code"} />}
      </div>
      {props.children}
    </div>
  );
}

export function TableWrap(props: ComponentProps<"table">) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label="Table">
      <table {...props} />
    </div>
  );
}

export function Heading({ level, id, children, ...rest }: { level: 2 | 3; id?: string; children?: ReactNode }) {
  const Tag = level === 2 ? "h2" : "h3";
  return (
    <Tag id={id} {...rest}>
      {children}
      {id && (
        <a className="heading-anchor" href={`#${id}`} aria-label="Link to this heading">
          #
        </a>
      )}
    </Tag>
  );
}
