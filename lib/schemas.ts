import { z } from "zod";
import { CATEGORIES } from "@/data/generator.mjs";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const registerQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(80).optional(),
  type: z.string().trim().max(40).optional(),
  status: z.string().trim().max(40).optional(),
  category: z.string().trim().max(40).optional(),
  accountId: z.string().trim().max(80).optional(),
  from: z.string().trim().max(30).optional(),
  to: z.string().trim().max(30).optional(),
  sort: z.enum(["date", "amount"]).optional(),
  month: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Month must be YYYY-MM")
    .optional(),
});

export const monthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "Month must be YYYY-MM")
  .refine((value) => Number(value.slice(5)) >= 1 && Number(value.slice(5)) <= 12, {
    message: "Month must be between 01 and 12",
  });

export const categorySchema = z.enum(
  CATEGORIES as [string, ...string[]],
  { message: "Choose a valid category" },
);

export const dollarsToCents = z.coerce
  .number()
  .positive("Amount must be greater than zero")
  .max(1000000, "Amount is too large")
  .transform((value) => Math.round(value * 100));
