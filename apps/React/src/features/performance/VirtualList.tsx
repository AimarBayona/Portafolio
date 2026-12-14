import { useState, type Key, type ReactNode } from "react";
import { visibleRange } from "./virtual-range";

type Props<T> = {
  items: readonly T[];
  rowHeight: number;
  height: number;
  overscan?: number;
  getKey: (item: T) => Key;
  renderRow: (item: T, index: number) => ReactNode;
  label: string;
};

/**
 * Virtualización por ventana con altura de fila fija, sin dependencias: sólo se montan las
 * filas visibles más un margen (overscan). Un espaciador mantiene la altura total del scroll.
 */
export function VirtualList<T>({ items, rowHeight, height, overscan = 6, getKey, renderRow, label }: Props<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  const { first, last } = visibleRange(scrollTop, height, rowHeight, items.length, overscan);
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      className="overflow-y-auto rounded-md border border-border"
      style={{ height }}
    >
      <ul className="relative m-0 list-none p-0" style={{ height: items.length * rowHeight }}>
        {items.slice(first, last).map((item, i) => (
          <li key={getKey(item)} className="absolute inset-x-0" style={{ top: (first + i) * rowHeight, height: rowHeight }}>
            {renderRow(item, first + i)}
          </li>
        ))}
      </ul>
    </div>
  );
}
