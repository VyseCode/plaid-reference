import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { listAccounts } from "@/lib/queries";
import { registerQuerySchema } from "@/lib/schemas";
import { connectDB } from "@/lib/db";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { searchParams } = new URL(request.url);
    const query = registerQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });
    await connectDB();
    return ok(await listAccounts(session.userId, query));
  } catch (error) {
    return handleError(error);
  }
}
