import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * Reads a NEWZLETTARR_* environment variable, falling back to its pre-2.3 NEWZLETTR_* name
 * (the app was called Newzlettr until v2.3.0) so existing setups keep working.
 */
export function env(name: string): string | undefined {
  return process.env[`NEWZLETTARR_${name}`] ?? process.env[`NEWZLETTR_${name}`];
}

/** Everything persistent lives here (*arr-style single volume). */
export const CONFIG_DIR = path.resolve(env("CONFIG_DIR") || "/config");
export const LOG_DIR = path.join(CONFIG_DIR, "logs");
/** Installs from before the rename keep their newzlettr.db; new installs get newzlettarr.db. */
export const LEGACY_DB_FILE = path.join(CONFIG_DIR, "newzlettr.db");
export const DB_FILE = fs.existsSync(LEGACY_DB_FILE) ? LEGACY_DB_FILE : path.join(CONFIG_DIR, "newzlettarr.db");
export const LOG_FILE = path.join(LOG_DIR, "newzlettarr.txt");

/** Built web UI. dist/index.js -> ../../web/dist ; src/index.ts (dev) -> ../../web/dist */
export const WEB_DIST = path.resolve(here, "../../web/dist");
/** Static email assets (platform icons). */
export const ASSETS_DIR = path.resolve(here, "../assets");

export function ensureDirs(): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.mkdirSync(LOG_DIR, { recursive: true });
}
