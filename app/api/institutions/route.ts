import { listInstitutions } from "@/lib/queries";
import { fail, handleError, ok } from "@/lib/api";
import { registerQuerySchema } from "@/lib/schemas";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const limit = rateLimit(clientKey(request, "institutions"), 60, 60000);
  if (!limit.allowed) return fail("Too many requests. Try again shortly.", 429);
  try {
    const { searchParams } = new URL(request.url);
    const query = registerQuerySchema.parse({
      page: searchParams.get("page") ?? undefined,
      limit: searchParams.get("limit") ?? undefined,
      q: searchParams.get("q") ?? undefined,
      type: searchParams.get("type") ?? undefined,
    });
    return ok(await listInstitutions(query));
  } catch (error) {
    return handleError(error);
  }
}
