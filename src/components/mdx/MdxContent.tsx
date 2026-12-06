import { compileMDX } from "next-mdx-remote/rsc";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import type { ComponentProps, ReactElement } from "react";
import Callout from "./Callout";

const prettyCode: PrettyCodeOptions = {
  theme: "tokyo-night",
  keepBackground: false,
  defaultLang: { block: "plaintext" },
};

function A(props: ComponentProps<"a">) {
  const external = props.href?.startsWith("http");
  return <a {...props} {...(external && { target: "_blank", rel: "noopener noreferrer" })} />;
}

function Table(props: ComponentProps<"table">) {
  return (
    <div data-table-wrap tabIndex={0}>
      <table {...props} />
    </div>
  );
}

const components = { a: A, table: Table, Callout };

export type TocItem = { id: string; text: string; depth: 2 | 3 };

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function textOf(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textOf).join("");
}

function rehypeCollectToc(toc: TocItem[]) {
  return () => (tree: HastNode) => {
    const walk = (node: HastNode) => {
      if (node.type === "element" && (node.tagName === "h2" || node.tagName === "h3")) {
        const id = node.properties?.id;
        const text = textOf(node).trim();
        if (typeof id === "string" && id && text) toc.push({ id, text, depth: node.tagName === "h2" ? 2 : 3 });
        return;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

export async function renderMdx(source: string): Promise<{ content: ReactElement; toc: TocItem[] }> {
  const toc: TocItem[] = [];
  const { content } = await compileMDX({
    source,
    components,
    options: {
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [rehypeSlug, rehypeCollectToc(toc), [rehypePrettyCode, prettyCode]],
      },
    },
  });
  return { content, toc };
}
