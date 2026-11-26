import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { CategoryRule } from "@/models/CategoryRule";
import { listRules } from "@/lib/queries";

const patchSchema = z.object({
  enabled: z.boolean().optional(),
  priority: z.number().int().min(0).max(100).optional(),
});

export async function PATCH(
  request: Request,
  context: RouteContext<"/api/rules/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const body = patchSchema.parse(await readJson(request));
    await connectDB();
    const result = await CategoryRule.updateOne(
      { _id: id, user: session.userId },
      {
        $set: {
          ...(body.enabled === undefined ? {} : { enabled: body.enabled }),
          ...(body.priority === undefined ? {} : { priority: body.priority }),
        },
      },
    );
    if (result.matchedCount === 0) return fail("Rule not found", 404);
    return ok({ rules: await listRules(session.userId) });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/rules/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();
    const result = await CategoryRule.deleteOne({ _id: id, user: session.userId });
    if (result.deletedCount === 0) return fail("Rule not found", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleError(error);
  }
}
