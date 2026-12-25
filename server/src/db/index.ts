
import { neon } from "@neondatabase/serverless";
import { drizzle, NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";
import { env } from "../config/env.js";

export type Database = NeonHttpDatabase<typeof schema>;

const getDb = (): Database => {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  const sql = neon(env.DATABASE_URL);
  return drizzle(sql, { schema });
};

// Proxy lets all existing `db.select()`, `db.insert()`, `db.update()`, `db.delete()`,
// and `db.query.*` calls across your repositories work with zero changes.
export const db = new Proxy({} as Database, {
  get(_, prop) {
    const instance = getDb();
    const value = instance[prop as keyof Database];
    return typeof value === "function" ? value.bind(instance) : value;
  },
});