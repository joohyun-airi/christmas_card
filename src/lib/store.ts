import "server-only";
import { Redis } from "@upstash/redis";

/**
 * 앱이 쓰는 Redis 명령만 모은 최소 인터페이스.
 * 배포 환경에서는 Upstash Redis, 로컬 개발에서는 메모리 구현을 쓴다.
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  hget<T>(key: string, field: string): Promise<T | null>;
  hset<T>(key: string, field: string, value: T): Promise<void>;
  hdel(key: string, field: string): Promise<void>;
  hgetall<T>(key: string): Promise<Record<string, T>>;
  hlen(key: string): Promise<number>;
  incr(key: string): Promise<number>;
  /** 초 단위 TTL */
  expire(key: string, seconds: number): Promise<void>;
  /** 유닉스 초 단위 만료 시각 */
  expireAt(key: string, unixSeconds: number): Promise<void>;
}

class UpstashStore implements Store {
  constructor(private redis: Redis) {}

  async get<T>(key: string) {
    return (await this.redis.get<T>(key)) ?? null;
  }
  async set<T>(key: string, value: T) {
    await this.redis.set(key, value);
  }
  async hget<T>(key: string, field: string) {
    return (await this.redis.hget<T>(key, field)) ?? null;
  }
  async hset<T>(key: string, field: string, value: T) {
    await this.redis.hset(key, { [field]: value });
  }
  async hdel(key: string, field: string) {
    await this.redis.hdel(key, field);
  }
  async hgetall<T>(key: string) {
    return (await this.redis.hgetall<Record<string, T>>(key)) ?? {};
  }
  async hlen(key: string) {
    return this.redis.hlen(key);
  }
  async incr(key: string) {
    return this.redis.incr(key);
  }
  async expire(key: string, seconds: number) {
    await this.redis.expire(key, seconds);
  }
  async expireAt(key: string, unixSeconds: number) {
    await this.redis.expireat(key, unixSeconds);
  }
}

type Entry = { value: unknown; expiresAt?: number };

/** 로컬 개발용. 서버리스 인스턴스끼리 공유되지 않으므로 배포에 쓰면 안 된다. */
class MemoryStore implements Store {
  private data = new Map<string, Entry>();

  private read(key: string): Entry | undefined {
    const entry = this.data.get(key);
    if (entry?.expiresAt && entry.expiresAt <= Date.now()) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }
  private hash(key: string, create: boolean) {
    let entry = this.read(key);
    if (!entry && create) {
      entry = { value: new Map<string, unknown>() };
      this.data.set(key, entry);
    }
    return entry?.value as Map<string, unknown> | undefined;
  }
  // 저장 값은 Upstash와 똑같이 JSON 왕복을 거쳐, 호출자가 객체를 바꿔도 저장본이 바뀌지 않게 한다.
  private clone<T>(value: T): T {
    return value === undefined ? value : JSON.parse(JSON.stringify(value));
  }

  async get<T>(key: string) {
    const entry = this.read(key);
    return entry ? this.clone(entry.value as T) : null;
  }
  async set<T>(key: string, value: T) {
    this.data.set(key, { value: this.clone(value) });
  }
  async hget<T>(key: string, field: string) {
    const value = this.hash(key, false)?.get(field);
    return value === undefined ? null : this.clone(value as T);
  }
  async hset<T>(key: string, field: string, value: T) {
    this.hash(key, true)!.set(field, this.clone(value));
  }
  async hdel(key: string, field: string) {
    this.hash(key, false)?.delete(field);
  }
  async hgetall<T>(key: string) {
    const map = this.hash(key, false);
    return map ? this.clone(Object.fromEntries(map) as Record<string, T>) : {};
  }
  async hlen(key: string) {
    return this.hash(key, false)?.size ?? 0;
  }
  async incr(key: string) {
    const entry = this.read(key);
    const next = (typeof entry?.value === "number" ? entry.value : 0) + 1;
    this.data.set(key, { value: next, expiresAt: entry?.expiresAt });
    return next;
  }
  async expire(key: string, seconds: number) {
    const entry = this.read(key);
    if (entry) entry.expiresAt = Date.now() + seconds * 1000;
  }
  async expireAt(key: string, unixSeconds: number) {
    const entry = this.read(key);
    if (entry) entry.expiresAt = unixSeconds * 1000;
  }
}

function createStore(): Store {
  // Vercel Marketplace(Upstash) 연결 시 KV_REST_API_*, Upstash 직접 연결 시 UPSTASH_REDIS_REST_* 가 주입된다.
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashStore(new Redis({ url, token }));

  if (process.env.NODE_ENV === "production" && process.env.ALLOW_MEMORY_STORE !== "1") {
    throw new Error(
      "Redis 환경 변수가 없습니다. Vercel 프로젝트에 Upstash Redis를 연결하거나, 로컬 테스트라면 ALLOW_MEMORY_STORE=1 을 설정하세요.",
    );
  }
  return new MemoryStore();
}

// 개발 서버의 HMR에도 메모리 데이터가 유지되도록 전역에 보관한다.
const globalForStore = globalThis as unknown as { __xmasStore?: Store };

export function getStore(): Store {
  globalForStore.__xmasStore ??= createStore();
  return globalForStore.__xmasStore;
}
