import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { db } from "../../db/index.js";
import { memberships, organizations } from "../../db/schema.js";
import { HttpError } from "../../shared/http-error.js";
import { authRepository } from "./auth.repository.js";
import type { LoginInput, RegisterInput } from "./auth.validation.js";

const BCRYPT_ROUNDS = 12;

const getRandomBytes = () => randomBytes(32);
const DUMMY_PASSWORD_HASH = () => bcrypt.hashSync(getRandomBytes().toString("hex"), BCRYPT_ROUNDS);

function publicUser(user: Awaited<ReturnType<typeof authRepository.create>>) {
  return { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt };
}

function signAccessToken(userId: string): string {
  return jwt.sign({}, env.AUTH_JWT_SECRET, {
    subject: userId,
    issuer: env.AUTH_JWT_ISSUER,
    audience: env.AUTH_JWT_AUDIENCE,
    expiresIn: Number(env.AUTH_TOKEN_TTL_SECONDS),
    algorithm: "HS256",
  });
}

function mapDatabaseError(error: unknown): never {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  ) {
    throw new HttpError(409, "An account with this email already exists", "EMAIL_IN_USE");
  }
  throw error;
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw new HttpError(409, "An account with this email already exists", "EMAIL_IN_USE");
    }

    try {
      const user = await authRepository.create({
        name: input.name,
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      });
      return { user: publicUser(user), accessToken: signAccessToken(user.id) };
    } catch (error) {
      mapDatabaseError(error);
    }
  },

  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    const valid = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH(),
    );
    if (!user || !valid) {
      throw new HttpError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }
    return {
      user: await this.getCurrentUser(user.id),
      accessToken: signAccessToken(user.id),
    };
  },

  async getCurrentUser(userId: string) {
    const user = await authRepository.findById(userId);
    if (!user) throw new HttpError(401, "Authentication required", "UNAUTHENTICATED");

    const membershipsForUser = await db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        role: memberships.role,
      })
      .from(memberships)
      .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
      .where(eq(memberships.userId, userId));

    return {
      ...publicUser(user),
      organizations: membershipsForUser,
    };
  },

  async updateName(userId: string, name: string) {
    return publicUser(await authRepository.updateName(userId, name));
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await authRepository.findById(userId);
    if (!user) throw new HttpError(401, "Authentication required", "UNAUTHENTICATED");
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new HttpError(400, "Current password is incorrect", "INVALID_CURRENT_PASSWORD");
    }
    await authRepository.updatePassword(userId, await bcrypt.hash(newPassword, BCRYPT_ROUNDS));
  },

  verifyAccessToken(token: string): string {
    try {
      const payload = jwt.verify(token, env.AUTH_JWT_SECRET, {
        issuer: env.AUTH_JWT_ISSUER,
        audience: env.AUTH_JWT_AUDIENCE,
        algorithms: ["HS256"],
      });
      if (typeof payload === "string" || !payload.sub) throw new Error("Invalid token subject");
      return payload.sub;
    } catch {
      throw new HttpError(401, "Authentication required", "UNAUTHENTICATED");
    }
  },
};
