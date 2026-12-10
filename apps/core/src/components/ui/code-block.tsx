import type { CodeSnippet } from "@portfolio/content";
import { CopyButton } from "./copy-button";
import { highlight } from "./highlight";

const LANG_LABEL: Record<CodeSnippet["language"], string> = {
  ts: "TypeScript",
  tsx: "TSX",
  js: "JavaScript",
  sql: "SQL",
  plsql: "PL/SQL",
  java: "Java",
  prisma: "Prisma",
};

/**
 * Bloque de código con origen declarado. `portfolio` enlaza el archivo real del
 * repositorio; `illustrative` se rotula como ejemplo, nunca como código de clientes.
 */
export function CodeBlock({ snippet, className = "" }: { snippet: CodeSnippet; className?: string }) {
  const titleId = `code-${snippet.id}`;
  return (
    <figure aria-labelledby={titleId} className={`min-w-0 overflow-hidden rounded-lg border border-border bg-surface ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border px-4 py-2.5">
        <div className="min-w-0">
          <p id={titleId} className="text-sm font-semibold text-foreground">{snippet.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[0.6875rem] text-muted-foreground">
            <span>{LANG_LABEL[snippet.language]}</span>
            <span aria-hidden="true">·</span>
            {snippet.origin === "portfolio" ? (
              <span className="text-ev-demo">Código real · {snippet.file}</span>
            ) : (
              <span>Ejemplo ilustrativo · no es código de clientes</span>
            )}
          </p>
        </div>
        <CopyButton text={snippet.code} label={`Copiar código: ${snippet.title}`} />
      </div>
      <pre tabIndex={0} aria-label={`Código: ${snippet.title}`} className="code-surface max-h-[32rem] overflow-auto p-4 text-[0.8125rem] leading-relaxed">
        <code>{highlight(snippet.code, snippet.language)}</code>
      </pre>
      {snippet.note ? <figcaption className="border-t border-border px-4 py-3 text-sm leading-relaxed text-muted-foreground">{snippet.note}</figcaption> : null}
    </figure>
  );
}
