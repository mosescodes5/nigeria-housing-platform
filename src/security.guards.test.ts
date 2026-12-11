// Regression test: every server action and API route must authenticate (or be on a short, reviewed allowlist).
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.join(process.cwd(), "src");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(SRC);
const read = (f: string) => readFileSync(f, "utf8");

/** Actions that are public by design: signing in and registering cannot require a session. */
const PUBLIC_ACTIONS = new Set(["registerAction", "loginAction"]);
const GUARD = /require(User|UserWithPermission)\(|getCurrentUser\(/;

describe("server actions are guarded", () => {
  const actionFiles = files.filter(
    (f) => /\.tsx?$/.test(f) && read(f).trimStart().startsWith('"use server"'),
  );

  it("finds the action files", () => {
    expect(actionFiles.length).toBeGreaterThanOrEqual(10);
  });

  for (const file of actionFiles) {
    it(`${path.relative(SRC, file)}: every exported action authenticates`, () => {
      const chunks = read(file)
        .split(/\nexport (?=async function)/)
        .slice(1);
      expect(chunks.length).toBeGreaterThan(0);
      for (const chunk of chunks) {
        const name = chunk.match(/^async function (\w+)/)![1]!;
        const ok = GUARD.test(chunk) || PUBLIC_ACTIONS.has(name);
        expect(
          ok,
          `${name} must call requireUser, requireUserWithPermission or getCurrentUser`,
        ).toBe(true);
      }
    });
  }
});

describe("API routes are guarded", () => {
  const routes = files.filter((f) => f.endsWith(`${path.sep}route.ts`));

  it("finds the routes", () => {
    expect(routes.length).toBeGreaterThanOrEqual(5);
  });

  for (const file of routes) {
    const rel = path.relative(SRC, file).split(path.sep).join("/");
    // Public by design: health check, and published legal documents (only PUBLISHED, non-internal versions).
    const publicRoute = rel.startsWith("app/api/health/") || rel.startsWith("app/api/legal/");
    it(`${rel} ${publicRoute ? "is a reviewed public route" : "authenticates or verifies a signature"}`, () => {
      expect(publicRoute || /getCurrentUser\(|verifySignature\(/.test(read(file))).toBe(true);
    });
  }
});
