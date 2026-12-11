// Integration test: needs a migrated PostgreSQL (DATABASE_URL). Run with `npm run test:integration`.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { buildUserDataExport, toJsonSafe } from "./export";

describe("buildUserDataExport", () => {
  it("contains the person's own data but never password hashes or other people's data", async () => {
    const tag = randomUUID().slice(0, 8);
    const me = await db.user.create({
      data: {
        email: `me-${tag}@example.test`,
        fullName: "Export Me",
        passwordHash: `HASH-${tag}`,
        role: "TENANT",
      },
    });
    const other = await db.user.create({
      data: {
        email: `other-${tag}@example.test`,
        fullName: "Someone Else",
        passwordHash: "x",
        role: "TENANT",
      },
    });
    await db.complaint.create({
      data: { userId: me.id, subject: "Mine", message: "My own complaint text for the export." },
    });
    await db.complaint.create({
      data: { userId: other.id, subject: "Theirs", message: "Another person's complaint text." },
    });

    const out = await buildUserDataExport(me.id);
    expect(out).not.toBeNull();
    const json = toJsonSafe(out);
    expect(json).toContain("My own complaint text");
    expect(json).not.toContain("Another person's complaint text");
    expect(json).not.toContain(`other-${tag}@example.test`);
    expect(json).not.toContain("passwordHash");
    expect(json).not.toContain(`HASH-${tag}`);
  });

  it("returns null for an unknown user", async () => {
    expect(await buildUserDataExport("does-not-exist")).toBeNull();
  });
});
