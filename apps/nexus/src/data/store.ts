/* Persistencia: IndexedDB en el navegador, memoria en pruebas o si IndexedDB no está disponible. */

export const TABLES = ["users", "categories", "cases", "activities", "notifications", "audit", "files", "kv"] as const;
export type Table = (typeof TABLES)[number];
export type Row = { id: string };

export interface Store {
  getAll<T extends Row>(table: Table): Promise<T[]>;
  put<T extends Row>(table: Table, rows: T | T[]): Promise<void>;
  remove(table: Table, id: string): Promise<void>;
  clear(): Promise<void>;
}

export class MemoryStore implements Store {
  private data = new Map<Table, Map<string, Row>>(TABLES.map((t) => [t, new Map()]));
  async getAll<T extends Row>(table: Table) {
    return [...this.data.get(table)!.values()].map((r) => structuredClone(r)) as T[];
  }
  async put<T extends Row>(table: Table, rows: T | T[]) {
    for (const r of Array.isArray(rows) ? rows : [rows]) this.data.get(table)!.set(r.id, structuredClone(r));
  }
  async remove(table: Table, id: string) {
    this.data.get(table)!.delete(id);
  }
  async clear() {
    for (const m of this.data.values()) m.clear();
  }
}

const DB_NAME = "nexus";
const DB_VERSION = 1;

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("Transacción abortada"));
  });

export class IdbStore implements Store {
  private db: Promise<IDBDatabase>;
  constructor() {
    this.db = new Promise((resolve, reject) => {
      const open = indexedDB.open(DB_NAME, DB_VERSION);
      open.onupgradeneeded = () => {
        for (const t of TABLES) if (!open.result.objectStoreNames.contains(t)) open.result.createObjectStore(t, { keyPath: "id" });
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
  }
  async getAll<T extends Row>(table: Table) {
    const db = await this.db;
    return (await req(db.transaction(table).objectStore(table).getAll())) as T[];
  }
  async put<T extends Row>(table: Table, rows: T | T[]) {
    const db = await this.db;
    const tx = db.transaction(table, "readwrite");
    const os = tx.objectStore(table);
    for (const r of Array.isArray(rows) ? rows : [rows]) os.put(r);
    await done(tx);
  }
  async remove(table: Table, id: string) {
    const db = await this.db;
    const tx = db.transaction(table, "readwrite");
    tx.objectStore(table).delete(id);
    await done(tx);
  }
  async clear() {
    const db = await this.db;
    const tx = db.transaction([...TABLES], "readwrite");
    for (const t of TABLES) tx.objectStore(t).clear();
    await done(tx);
  }
}

export function createStore(): Store {
  return typeof indexedDB === "undefined" ? new MemoryStore() : new IdbStore();
}
