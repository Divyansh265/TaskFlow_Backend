import { Request, Response } from "express";
import * as authService from "../services/auth.service";
import { sendSuccess } from "../utils/response";

export const register = async (req: Request, res: Response) => {
  const { name, email, password } = req.body;
  const user = await authService.registerUser(name, email, password);
  sendSuccess(res, user, "Account created successfully", 201);
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const result = await authService.loginUser(email, password);

  res.cookie("refreshToken", result.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, 
  });

  sendSuccess(res, { accessToken: result.accessToken, user: result.user }, "Login successful");
};

export const refresh = async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;
  if (!token) {
    res.status(401).json({ success: false, message: "Refresh token required" });
    return;
  }

  const tokens = await authService.refreshAccessToken(token);

  res.cookie("refreshToken", tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  sendSuccess(res, { accessToken: tokens.accessToken }, "Token refreshed");
};

export const logout = async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken || req.body.refreshToken;
  if (token) await authService.logoutUser(token);

  res.clearCookie("refreshToken");
  sendSuccess(res, null, "Logged out successfully");
};
