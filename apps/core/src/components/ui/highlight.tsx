import type { ReactNode } from "react";
import type { CodeSnippet } from "@portfolio/content";

/**
 * Resaltado de sintaxis mínimo, ejecutado en el servidor: cero JavaScript en cliente y
 * sin dependencias (shiki/prism añadirían cientos de kB para seis fragmentos). Reconoce
 * comentarios, cadenas, números y palabras clave; suficiente para leer, no un parser.
 */
type Lang = CodeSnippet["language"];

const SQL_KEYWORDS =
  "select|from|where|and|or|not|in|is|null|as|on|join|left|inner|group|by|order|having|insert|into|values|update|set|delete|merge|using|when|matched|then|create|replace|package|body|procedure|function|return|begin|end|exception|others|if|elsif|else|loop|for|forall|bulk|collect|save|exceptions|commit|rollback|raise|raise_application_error|pragma|exception_init|autonomous_transaction|constant|type|table|of|index|explain|plan|nowait|over|partition|desc|asc|interval|day|count|row_number|lag|systimestamp|dual|limit|is";
const TS_KEYWORDS =
  "const|let|var|function|return|if|else|for|of|in|new|class|interface|type|extends|implements|import|from|export|default|async|await|try|catch|throw|this|null|undefined|true|false|private|public|final|void|static|enum|model";
const JAVA_KEYWORDS = TS_KEYWORDS + "|long|int|boolean|package";

const KEYWORDS: Record<Lang, RegExp> = {
  sql: new RegExp(`^(?:${SQL_KEYWORDS})$`, "i"),
  plsql: new RegExp(`^(?:${SQL_KEYWORDS})$`, "i"),
  ts: new RegExp(`^(?:${TS_KEYWORDS})$`),
  tsx: new RegExp(`^(?:${TS_KEYWORDS})$`),
  js: new RegExp(`^(?:${TS_KEYWORDS})$`),
  java: new RegExp(`^(?:${JAVA_KEYWORDS})$`),
  prisma: /^(?:model|enum|datasource|generator)$/,
};

const SQL_LIKE = (lang: Lang) => lang === "sql" || lang === "plsql";

function tokenizer(lang: Lang) {
  const comment = SQL_LIKE(lang) ? String.raw`--[^\n]*` : String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`;
  const string = SQL_LIKE(lang) ? String.raw`'(?:[^']|'')*'` : String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\`(?:[^\`\\]|\\.)*\``;
  const annotation = lang === "java" || lang === "prisma" ? String.raw`|(?<annotation>@{1,2}[A-Za-z]+)` : "";
  return new RegExp(String.raw`(?<comment>${comment})|(?<string>${string})|(?<number>\b\d+(?:\.\d+)?\b)${annotation}|(?<word>[A-Za-z_][\w$]*)`, "g");
}

export function highlight(code: string, lang: Lang): ReactNode[] {
  const out: ReactNode[] = [];
  const keywords = KEYWORDS[lang];
  let last = 0;
  let key = 0;
  for (const m of code.matchAll(tokenizer(lang))) {
    const g = m.groups ?? {};
    const index = m.index ?? 0;
    if (index > last) out.push(code.slice(last, index));
    const text = m[0];
    let cls: string | null = null;
    if (g["comment"]) cls = "tok-comment";
    else if (g["string"]) cls = "tok-string";
    else if (g["number"]) cls = "tok-number";
    else if (g["annotation"]) cls = "tok-annotation";
    else if (g["word"] && keywords.test(text)) cls = "tok-keyword";
    else if (g["word"] && /^[A-Z][a-zA-Z0-9]+$/.test(text) && !SQL_LIKE(lang)) cls = "tok-type";
    out.push(cls ? <span key={key++} className={cls}>{text}</span> : text);
    last = index + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
