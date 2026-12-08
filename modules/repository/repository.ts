// Repository 層（ADR 0001）。保存先（localStorage など）を隠し、すべてのレコードを組織IDで分離する。
// 画面は直接 localStorage を触らず、必ずここを通す。他組織のレコードは書き込めず、読み出しにも出てこない。
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export class MemoryStore implements KeyValueStore {
  private map = new Map<string, string>();
  get(key: string): string | null { return this.map.get(key) ?? null; }
  set(key: string, value: string): void { this.map.set(key, value); }
  remove(key: string): void { this.map.delete(key); }
}

export const STORE_EVENT = "gsip:store";

// ブラウザの localStorage。使えない環境ではメモリに退避する（画面は動かし続ける）。
export function browserStore(): KeyValueStore {
  const fallback = new MemoryStore();
  return {
    get(key) {
      try { return window.localStorage.getItem(key); } catch { return fallback.get(key); }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); } catch { fallback.set(key, value); }
      try { window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } })); } catch { /* SSR */ }
    },
    remove(key) {
      try { window.localStorage.removeItem(key); } catch { fallback.remove(key); }
      try { window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } })); } catch { /* SSR */ }
    },
  };
}

export interface OrgRecord { id: string; organizationId: string }

export class TenantViolation extends Error {}

export class Repository {
  private store: KeyValueStore;
  readonly organizationId: string;

  constructor(store: KeyValueStore, organizationId: string) {
    this.store = store;
    this.organizationId = organizationId;
  }

  private key(collection: string): string {
    return `gsip.v1.${this.organizationId}.${collection}`;
  }

  list<T extends OrgRecord>(collection: string): T[] {
    const raw = this.store.get(this.key(collection));
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // 念のため、保存データに紛れた他組織のレコードは返さない。
      return (parsed as T[]).filter((x) => x && x.organizationId === this.organizationId);
    } catch {
      return [];
    }
  }

  get<T extends OrgRecord>(collection: string, id: string): T | undefined {
    return this.list<T>(collection).find((x) => x.id === id);
  }

  put<T extends OrgRecord>(collection: string, item: T): T {
    if (item.organizationId !== this.organizationId) {
      throw new TenantViolation(`Record belongs to ${item.organizationId}, not ${this.organizationId}`);
    }
    const all = this.list<T>(collection);
    const i = all.findIndex((x) => x.id === item.id);
    if (i >= 0) all[i] = item; else all.push(item);
    this.store.set(this.key(collection), JSON.stringify(all));
    return item;
  }

  remove(collection: string, id: string): void {
    const rest = this.list<OrgRecord>(collection).filter((x) => x.id !== id);
    this.store.set(this.key(collection), JSON.stringify(rest));
  }

  clear(collection: string): void {
    this.store.remove(this.key(collection));
  }

  // 組織ごとの設定値（ダッシュボードのレイアウトなど）。
  getValue<T>(name: string, fallback: T): T {
    const raw = this.store.get(this.key(`value.${name}`));
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  }

  setValue<T>(name: string, value: T): void {
    this.store.set(this.key(`value.${name}`), JSON.stringify(value));
  }
}

let counter = 0;
export function newId(prefix: string, now: Date = new Date()): string {
  counter += 1;
  return `${prefix}-${now.getTime().toString(36)}-${counter}`;
}
