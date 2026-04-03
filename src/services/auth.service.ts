import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../config/prisma";
import { AppError } from "../middlewares/error.middleware";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} from "../utils/jwt";

export const registerUser = async (name: string, email: string, password: string) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError("Email already in use", 409);

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, password: hashed },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  return user;
};

export const loginUser = async (email: string, password: string) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError("Invalid credentials", 401);

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) throw new AppError("Invalid credentials", 401);

  const payload = { userId: user.id, email: user.email, jti: crypto.randomUUID() };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt: getRefreshTokenExpiry() },
  });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email },
  };
};

export const refreshAccessToken = async (token: string) => {
  const stored = await prisma.refreshToken.findUnique({ where: { token } });

  if (!stored || stored.expiresAt < new Date()) {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    await prisma.refreshToken.delete({ where: { token } });
    throw new AppError("Invalid refresh token", 401);
  }

  await prisma.refreshToken.delete({ where: { token } });

  const newAccessToken = signAccessToken({ userId: payload.userId, email: payload.email, jti: crypto.randomUUID() });
  const newRefreshToken = signRefreshToken({ userId: payload.userId, email: payload.email, jti: crypto.randomUUID() });

  await prisma.refreshToken.create({
    data: { token: newRefreshToken, userId: payload.userId, expiresAt: getRefreshTokenExpiry() },
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (token: string) => {
  await prisma.refreshToken.deleteMany({ where: { token } });
};
