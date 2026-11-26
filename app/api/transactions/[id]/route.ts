import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Transaction } from "@/models/Transaction";
import { getTransaction } from "@/lib/queries";
import { categorySchema } from "@/lib/schemas";

const patchSchema = z.object({
  category: categorySchema,
  applyToHistory: z.boolean().optional().default(false),
});

export async function GET(
  _request: Request,
  context: RouteContext<"/api/transactions/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();
    const transaction = await getTransaction(session.userId, id);
    if (!transaction) return fail("Transaction not found", 404);
    return ok({ transaction });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/transactions/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const body = patchSchema.parse(await readJson(request));
    await connectDB();

    const existing = await Transaction.findOne({
      _id: id,
      user: session.userId,
    })
      .select("merchant")
      .lean();
    if (!existing) return fail("Transaction not found", 404);

    const update = {
      $set: {
        category: body.category,
        categorySource: "user",
        recategorizedAt: new Date(),
      },
    };
    if (body.applyToHistory) {
      await Transaction.updateMany(
        { user: session.userId, merchant: existing.merchant },
        update,
      );
    } else {
      await Transaction.updateOne({ _id: id, user: session.userId }, update);
    }

    return ok({
      transaction: await getTransaction(session.userId, id),
      applyToHistory: body.applyToHistory,
    });
  } catch (error) {
    return handleError(error);
  }
}
