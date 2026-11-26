import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { CategoryRule } from "@/models/CategoryRule";
import { listRules } from "@/lib/queries";
import { categorySchema } from "@/lib/schemas";

const createSchema = z.object({
  keyword: z.string().trim().min(2, "Keyword must be at least 2 characters").max(60),
  category: categorySchema,
  priority: z.number().int().min(0).max(100).optional(),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    await connectDB();
    return ok({ rules: await listRules(session.userId) });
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
    const exists = await CategoryRule.exists({
      user: session.userId,
      keyword: body.keyword.toLowerCase(),
    });
    if (exists) return fail("That keyword already has a rule", 409);
    await CategoryRule.create({
      user: session.userId,
      keyword: body.keyword.toLowerCase(),
      category: body.category,
      priority: body.priority ?? 10,
      enabled: true,
    });
    return ok({ rules: await listRules(session.userId) }, 201);
  } catch (error) {
    return handleError(error);
  }
}
