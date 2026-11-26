import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Account } from "@/models/Account";
import { getAccount } from "@/lib/queries";

const patchSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

export async function GET(
  _request: Request,
  context: RouteContext<"/api/accounts/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();
    const account = await getAccount(session.userId, id);
    if (!account) return fail("Account not found", 404);
    return ok({ account });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/accounts/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const body = patchSchema.parse(await readJson(request));
    await connectDB();
    const result = await Account.updateOne(
      { _id: id, user: session.userId },
      { $set: { name: body.name } },
    );
    if (result.matchedCount === 0) return fail("Account not found", 404);
    return ok({ account: await getAccount(session.userId, id) });
  } catch (error) {
    return handleError(error);
  }
}
