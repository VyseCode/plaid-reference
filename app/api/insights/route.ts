import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getInsights } from "@/lib/queries";
import { monthSchema } from "@/lib/schemas";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    const month = monthSchema.parse(
      searchParams.get("month") ?? new Date().toISOString().slice(0, 7),
    );
    await connectDB();
    return ok(await getInsights(session.userId, month));
  } catch (error) {
    return handleError(error);
  }
}
