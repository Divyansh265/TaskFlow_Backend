import { Response } from "express";
import { AuthenticatedRequest } from "../types";
import * as taskService from "../services/task.service";
import { sendSuccess } from "../utils/response";

type TaskStatus = "PENDING" | "COMPLETED";

export const getTasks = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const page = Math.max(1, parseInt((req.query.page as string) || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || "10", 10)));
  const status = (req.query.status as TaskStatus) || undefined;
  const search = (req.query.search as string) || undefined;

  const result = await taskService.getTasks({ userId, page, limit, status, search });
  sendSuccess(res, result);
};

export const getTask = async (req: AuthenticatedRequest, res: Response) => {
  const task = await taskService.getTaskById(req.params.id as string, req.user!.id);
  sendSuccess(res, task);
};

export const createTask = async (req: AuthenticatedRequest, res: Response) => {
  const task = await taskService.createTask(req.user!.id, req.body);
  sendSuccess(res, task, "Task created", 201);
};

export const updateTask = async (req: AuthenticatedRequest, res: Response) => {
  const task = await taskService.updateTask(req.params.id as string, req.user!.id, req.body);
  sendSuccess(res, task, "Task updated");
};

export const deleteTask = async (req: AuthenticatedRequest, res: Response) => {
  await taskService.deleteTask(req.params.id as string, req.user!.id);
  sendSuccess(res, null, "Task deleted");
};

export const toggleTask = async (req: AuthenticatedRequest, res: Response) => {
  const task = await taskService.toggleTaskStatus(req.params.id as string, req.user!.id);
  sendSuccess(res, task, "Task status updated");
};
