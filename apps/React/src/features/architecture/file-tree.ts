/** Construye un árbol ASCII a partir de rutas reales (claves de import.meta.glob). */
type Node = { name: string; children: Map<string, Node>; path?: string };

export const NOTES: Record<string, string> = {
  "App.tsx": "shell: barra superior, mapa, búsqueda y vista de la ruta",
  lab: "navegación: manifiesto, router por hash, búsqueda y vistas",
  "lab/onboarding": "recorridos: motor de @portfolio/onboarding, capa del recorrido, centro y editor",
  "lab/settings": "configuración propia: heredado del host + sobrescritura de React",
  "main.tsx": "punto de entrada (StrictMode + HostProvider)",
  host: "adaptador del host (@portfolio/contracts)",
  shared: "código sin dominio, reutilizable por cualquier feature",
  "shared/ui": "componentes de UI sobre design tokens",
  "shared/hooks": "hooks genéricos",
  "shared/lib": "utilidades puras",
  "shared/errors": "Error Boundary",
  features: "un directorio por área (cada demo es un chunk lazy)",
  styles: "tokens compartidos + Tailwind v4",
};

export function buildTree(paths: string[], root = "src") {
  const tree: Node = { name: root, children: new Map() };
  for (const full of [...paths].sort()) {
    const parts = full.replace(/^\/?src\//, "").split("/");
    let node = tree;
    parts.forEach((part, i) => {
      let child = node.children.get(part);
      if (!child) {
        child = { name: part, children: new Map(), path: i === parts.length - 1 ? full : undefined };
        node.children.set(part, child);
      }
      node = child;
    });
  }
  return tree;
}

/** Líneas del árbol con su ruta relativa (para anotar y para enlazar archivos). */
export function renderTree(tree: Node): { text: string; rel: string; file?: string }[] {
  const lines: { text: string; rel: string; file?: string }[] = [{ text: tree.name, rel: "" }];
  const walk = (node: Node, prefix: string, rel: string) => {
    // Carpetas primero, luego archivos; ambos en orden alfabético.
    const entries = [...node.children.values()].sort((a, b) => Number(!!a.path) - Number(!!b.path) || a.name.localeCompare(b.name));
    entries.forEach((child, i) => {
      const last = i === entries.length - 1;
      const childRel = rel ? `${rel}/${child.name}` : child.name;
      lines.push({ text: `${prefix}${last ? "└── " : "├── "}${child.name}${child.path ? "" : "/"}`, rel: childRel, file: child.path });
      if (!child.path) walk(child, `${prefix}${last ? "    " : "│   "}`, childRel);
    });
  };
  walk(tree, "", "");
  return lines;
}
