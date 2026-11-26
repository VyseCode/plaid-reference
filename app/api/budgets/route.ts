import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Budget } from "@/models/Budget";
import { listBudgets } from "@/lib/queries";
import { categorySchema, dollarsToCents, monthSchema } from "@/lib/schemas";

const createSchema = z.object({
  category: categorySchema,
  month: monthSchema,
  amount: dollarsToCents,
  alertThreshold: z.number().min(0.1).max(1).optional(),
});

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    const month = monthSchema.parse(
      searchParams.get("month") ?? new Date().toISOString().slice(0, 7),
    );
    await connectDB();
    return ok({ budgets: await listBudgets(session.userId, month) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = createSchema.parse(await readJson(request));
    await connectDB();
    const exists = await Budget.exists({
      user: session.userId,
      category: body.category,
      month: body.month,
    });
    if (exists) {
      return fail("A budget for this category and month already exists", 409);
    }
    const budget = await Budget.create({
      user: session.userId,
      category: body.category,
      month: body.month,
      limitCents: body.amount,
      alertThreshold: body.alertThreshold ?? 0.8,
    });
    const list = await listBudgets(session.userId, body.month);
    return ok({ budget: list.find((item) => item.id === budget._id.toString()) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
