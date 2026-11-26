import "dotenv/config";

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import * as schema from "./schema";

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }

  if (process.env.VERCEL) {
    const tmpDbPath = "/tmp/ourquiz.db";
    if (!fs.existsSync(tmpDbPath)) {
      const bundledPath = path.join(process.cwd(), "data", "ourquiz.db");
      if (fs.existsSync(bundledPath)) {
        fs.copyFileSync(bundledPath, tmpDbPath);
      }
    }
    return `file:${tmpDbPath}`;
  }

  return "file:./local.db";
}

const client = createClient({
  url: resolveDatabaseUrl(),
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });
export * from "./schema";
