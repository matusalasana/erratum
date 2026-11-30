import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users, type UserRow } from "../../db/schema.js";

export type AuthUser = UserRow;

export const authRepository = {
  findByEmail(email: string): Promise<AuthUser | undefined> {
    return db.query.users.findFirst({ where: eq(users.email, email) });
  },

  findById(id: string): Promise<AuthUser | undefined> {
    return db.query.users.findFirst({ where: eq(users.id, id) });
  },

  async create(input: Pick<UserRow, "name" | "email" | "passwordHash">): Promise<AuthUser> {
    const [user] = await db.insert(users).values(input).returning();
    if (!user) throw new Error("User insert returned no row");
    return user;
  },

  async updateName(id: string, name: string): Promise<AuthUser> {
    const [user] = await db
      .update(users)
      .set({ name, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    if (!user) throw new Error("User update returned no row");
    return user;
  },

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    const [user] = await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning({ id: users.id });
    if (!user) throw new Error("User password update returned no row");
  },
};
