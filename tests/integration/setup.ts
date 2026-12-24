import { vi } from "vitest";
import { testEnv } from "../test-env";

Object.assign(process.env, testEnv());

// Cache hanya ada di dalam server Next.js.
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn(), io: vi.fn(), revalidateTag: vi.fn() }));
