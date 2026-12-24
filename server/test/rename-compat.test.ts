import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

// The app was called Newzlettr until v2.3.0. Existing installs must keep working untouched.

const saved = { ...process.env };
afterEach(() => {
  process.env = { ...saved };
});

let n = 0;
const freshPaths = () => import("../src/paths.js?fresh=" + (Date.now() + ++n));

describe("rename compatibility (Newzlettr → Newzlettarr)", () => {
  it("reads old NEWZLETTR_* variables, and the new name wins when both are set", async () => {
    delete process.env.NEWZLETTARR_REDIRECT_ALL_MAIL_TO;
    process.env.NEWZLETTR_REDIRECT_ALL_MAIL_TO = "old@example.com";
    const { env } = await freshPaths();
    expect(env("REDIRECT_ALL_MAIL_TO")).toBe("old@example.com");
    process.env.NEWZLETTARR_REDIRECT_ALL_MAIL_TO = "new@example.com";
    expect(env("REDIRECT_ALL_MAIL_TO")).toBe("new@example.com");
  });

  it("uses the old config dir variable when only it is set", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nz-compat-"));
    delete process.env.NEWZLETTARR_CONFIG_DIR;
    process.env.NEWZLETTR_CONFIG_DIR = dir;
    const { CONFIG_DIR } = await freshPaths();
    expect(CONFIG_DIR).toBe(path.resolve(dir));
  });

  it("keeps an existing newzlettr.db; new installs get newzlettarr.db", async () => {
    const fresh = fs.mkdtempSync(path.join(os.tmpdir(), "nz-compat-"));
    process.env.NEWZLETTARR_CONFIG_DIR = fresh;
    expect((await freshPaths()).DB_FILE).toBe(path.join(fresh, "newzlettarr.db"));

    const existing = fs.mkdtempSync(path.join(os.tmpdir(), "nz-compat-"));
    fs.writeFileSync(path.join(existing, "newzlettr.db"), "");
    process.env.NEWZLETTARR_CONFIG_DIR = existing;
    expect((await freshPaths()).DB_FILE).toBe(path.join(existing, "newzlettr.db"));
  });

  it("lists and resolves backups made before the rename", async () => {
    const { BACKUP_DIR, listBackups, backupPath } = await import("../src/backup.js");
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const old = "newzlettr_manual_2026-01-01T00-00-00.db";
    const neu = "newzlettarr_scheduled_2026-01-02T00-00-00.db";
    for (const n of [old, neu]) fs.writeFileSync(path.join(BACKUP_DIR, n), "x");
    try {
      const names = listBackups().map((b) => b.name);
      expect(names).toEqual(expect.arrayContaining([old, neu]));
      expect(backupPath(old)).toBe(path.join(BACKUP_DIR, old));
      expect(backupPath("newzlettrr_manual_2026-01-01T00-00-00.db")).toBeNull();
    } finally {
      for (const n of [old, neu]) fs.rmSync(path.join(BACKUP_DIR, n), { force: true });
    }
  });
});
