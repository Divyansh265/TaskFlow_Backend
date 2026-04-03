import { prisma } from "../config/prisma";
import { AppError } from "../middlewares/error.middleware";
import { paginate } from "../utils/response";

type TaskStatus = "PENDING" | "COMPLETED";

interface GetTasksOptions {
  userId: string;
  page: number;
  limit: number;
  status?: TaskStatus;
  search?: string;
}

export const getTasks = async ({
  userId,
  page,
  limit,
  status,
  search,
}: GetTasksOptions) => {
  const where = {
    userId,
    ...(status && { status }),
    ...(search && { title: { contains: search, mode: "insensitive" as const } }),
  };

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.task.count({ where }),
  ]);

  return { tasks, pagination: paginate(page, limit, total) };
};

export const getTaskById = async (id: string, userId: string) => {
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw new AppError("Task not found", 404);
  return task;
};

export const createTask = async (
  userId: string,
  data: { title: string; description?: string }
) => {
  return prisma.task.create({ data: { ...data, userId } });
};

export const updateTask = async (
  id: string,
  userId: string,
  data: { title?: string; description?: string; status?: TaskStatus }
) => {
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw new AppError("Task not found", 404);

  return prisma.task.update({ where: { id }, data });
};

export const deleteTask = async (id: string, userId: string) => {
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw new AppError("Task not found", 404);

  await prisma.task.delete({ where: { id } });
};

export const toggleTaskStatus = async (id: string, userId: string) => {
  const task = await prisma.task.findFirst({ where: { id, userId } });
  if (!task) throw new AppError("Task not found", 404);

  const newStatus: TaskStatus =
    task.status === "PENDING" ? "COMPLETED" : "PENDING";

  return prisma.task.update({ where: { id }, data: { status: newStatus } });
};
