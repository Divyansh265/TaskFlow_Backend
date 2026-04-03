import { Request } from "express";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export interface JwtPayload {
  userId: string;
  email: string;
  jti?: string;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
}

export interface TaskQuery extends PaginationQuery {
  status?: "PENDING" | "COMPLETED";
  search?: string;
}
