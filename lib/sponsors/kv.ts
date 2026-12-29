// data/rank.db is read-only on Vercel, so sponsors and promotions, written at request time, live here.

export type SetOptions = { nx?: boolean; ex?: number };

export interface Kv {
  get(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  /** False when `nx` is set and the key already exists. */
  set(key: string, value: string, opts?: SetOptions): Promise<boolean>;
  del(...keys: string[]): Promise<void>;
  expire(key: string, seconds: number): Promise<void>;
  /** Adds one and returns the count; the key expires `seconds` after its first count. */
  incr(key: string, seconds: number): Promise<number>;
  decr(key: string): Promise<void>;
  sadd(key: string, member: string): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
}

type Command = (string | number)[];

class RestKv implements Kv {
  constructor(
    private readonly url: string,
    private readonly token: string,
  ) {}

  // A preview or local server sharing production's store must not show a test-card booking
  // there. With no key set, paid slots must still show.
  private key(key: string): string {
    const apiKey = process.env.DODO_PAYMENTS_API_KEY;
    return apiKey && !apiKey.startsWith("dodo_live_") ? `test:${key}` : key;
  }

  private async run<T>(command: Command): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    // A gateway error page isn't JSON; the status is the useful part then.
    const body = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
    if (!res.ok || body.error) throw new Error(`kv ${command[0]} failed: ${body.error ?? res.status}`);
    return body.result as T;
  }

  get(key: string) {
    return this.run<string | null>(["GET", this.key(key)]);
  }

  mget(keys: string[]) {
    return this.run<(string | null)[]>(["MGET", ...keys.map((k) => this.key(k))]);
  }

  async set(key: string, value: string, opts: SetOptions = {}) {
    const cmd: Command = ["SET", this.key(key), value];
    if (opts.nx) cmd.push("NX");
    if (opts.ex) cmd.push("EX", opts.ex);
    return (await this.run<string | null>(cmd)) === "OK";
  }

  async del(...keys: string[]) {
    if (keys.length) await this.run(["DEL", ...keys.map((k) => this.key(k))]);
  }

  async expire(key: string, seconds: number) {
    await this.run(["EXPIRE", this.key(key), seconds]);
  }

  async incr(key: string, seconds: number) {
    // Created with its expiry first, so a failure between the calls can't leave a counter that never resets.
    await this.run(["SET", this.key(key), "0", "EX", seconds, "NX"]);
    const count = await this.run<number>(["INCR", this.key(key)]);
    // A key that expired between the two calls is recreated without an expiry.
    if (count === 1) await this.expire(key, seconds);
    return count;
  }

  async decr(key: string) {
    await this.run(["DECR", this.key(key)]);
  }

  async sadd(key: string, member: string) {
    await this.run(["SADD", this.key(key), member]);
  }

  async srem(key: string, member: string) {
    await this.run(["SREM", this.key(key), member]);
  }

  smembers(key: string) {
    return this.run<string[]>(["SMEMBERS", this.key(key)]);
  }
}

/** For `next dev`: on globalThis so hot reloads keep what a test checkout wrote. */
class MemoryKv implements Kv {
  private readonly data: Map<string, { value: string; expires: number | null }>;

  constructor() {
    const g = globalThis as { __sponsorKv?: Map<string, { value: string; expires: number | null }> };
    g.__sponsorKv ??= new Map();
    this.data = g.__sponsorKv;
  }

  private live(key: string) {
    const entry = this.data.get(key);
    if (entry?.expires && entry.expires <= Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }

  async get(key: string) {
    return this.live(key)?.value ?? null;
  }

  async mget(keys: string[]) {
    return keys.map((k) => this.live(k)?.value ?? null);
  }

  async set(key: string, value: string, opts: SetOptions = {}) {
    if (opts.nx && this.live(key)) return false;
    this.data.set(key, { value, expires: opts.ex ? Date.now() + opts.ex * 1000 : null });
    return true;
  }

  async del(...keys: string[]) {
    for (const k of keys) this.data.delete(k);
  }

  async expire(key: string, seconds: number) {
    const entry = this.live(key);
    if (entry) entry.expires = Date.now() + seconds * 1000;
  }

  async incr(key: string, seconds: number) {
    const entry = this.live(key);
    const n = Number(entry?.value ?? 0) + 1;
    this.data.set(key, { value: String(n), expires: entry?.expires ?? Date.now() + seconds * 1000 });
    return n;
  }

  async decr(key: string) {
    const entry = this.live(key);
    if (entry) entry.value = String(Number(entry.value) - 1);
  }

  // A set is stored as a JSON array, so it shares the string map.
  async smembers(key: string) {
    return JSON.parse(this.live(key)?.value ?? "[]") as string[];
  }

  async sadd(key: string, member: string) {
    const members = new Set(await this.smembers(key)).add(member);
    this.data.set(key, { value: JSON.stringify([...members]), expires: null });
  }

  async srem(key: string, member: string) {
    const members = (await this.smembers(key)).filter((m) => m !== member);
    this.data.set(key, { value: JSON.stringify(members), expires: null });
  }
}

let kv: Kv | null = null;

function storeEnv() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

/** False only on Vercel without a store, where nothing can have been sold. */
export function sponsorStoreReady(): boolean {
  return kv !== null || storeEnv() !== null || !process.env.VERCEL;
}

/** Production without a store throws: a memory store there would sell a slot and then lose it. */
export function sponsorKv(): Kv {
  if (kv) return kv;
  const env = storeEnv();
  if (env) kv = new RestKv(env.url, env.token);
  else if (process.env.VERCEL)
    throw new Error("Sponsor store not configured: set KV_REST_API_URL and KV_REST_API_TOKEN");
  else kv = new MemoryKv();
  return kv;
}

/** Tests swap in a fresh memory store. */
export function resetMemoryKv(): Kv {
  (globalThis as { __sponsorKv?: unknown }).__sponsorKv = undefined;
  kv = new MemoryKv();
  return kv;
}
