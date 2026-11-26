import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Budget } from "@/models/Budget";
import { listBudgets } from "@/lib/queries";
import { dollarsToCents } from "@/lib/schemas";

const patchSchema = z.object({
  amount: dollarsToCents,
  alertThreshold: z.number().min(0.1).max(1).optional(),
});

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/budgets/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const body = patchSchema.parse(await readJson(request));
    await connectDB();
    const result = await Budget.findOneAndUpdate(
      { _id: id, user: session.userId },
      {
        $set: {
          limitCents: body.amount,
          ...(body.alertThreshold ? { alertThreshold: body.alertThreshold } : {}),
        },
      },
      { returnDocument: "after" },
    )
      .select("month")
      .lean();
    if (!result) return fail("Budget not found", 404);
    const list = await listBudgets(session.userId, result.month);
    return ok({ budget: list.find((item) => item.id === id) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/budgets/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();
    const result = await Budget.deleteOne({ _id: id, user: session.userId });
    if (result.deletedCount === 0) return fail("Budget not found", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
