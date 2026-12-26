export interface IRenderToStaticHTMLOptions {
    footnote?: boolean;
    texMathDollars?: boolean;
    texMathGfm?: boolean;
    texMathSingleBackslash?: boolean;
    texMathDoubleBackslash?: boolean;
    cjkEmphasis?: boolean;
    superSubScript?: boolean;
    frontMatter?: boolean;
    highlightSyntax?: boolean;
    inlineDiff?: boolean;
    multilineBlockquote?: boolean;
    githubAlerts?: boolean;
    fancyLists?: boolean;
    sanitize?: boolean;
}
/**
 * Synchronous markdown → HTML renderer used by the CommonMark / GFM spec
 * conformance runners and by any consumer that wants a Promise-free render.
 *
 * Differences from `MarkdownToHtml`:
 *  - Synchronous: no mermaid / vega-lite / plantuml diagram rendering. Diagram
 *    code blocks remain inert `<pre><code class="language-*">…</code></pre>`
 *    placeholders. Consumers that want live diagrams should keep using the
 *    async `MarkdownToHtml`.
 *  - Returns the bare body HTML — no `<article class="markdown-body">` wrapper,
 *    no `<!DOCTYPE>` / `<head>` / styles. The spec runner compares raw block
 *    HTML against CommonMark / GFM expected output.
 *  - Sanitizes via the same `EXPORT_DOMPURIFY_CONFIG` as `MarkdownToHtml`, so
 *    XSS payloads (script tags, event-handler attributes, `javascript:` URLs)
 *    are stripped consistently with the live editor's export path.
 *
 * Empty input fast-paths to an empty string so callers don't have to special
 * case it.
 */
export declare function renderToStaticHTML(markdown: string, options?: IRenderToStaticHTMLOptions): string;
