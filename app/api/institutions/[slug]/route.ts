import { getInstitution } from "@/lib/queries";
import { fail, handleError, ok } from "@/lib/api";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/institutions/[slug]">,
) {
  try {
    const { slug } = await context.params;
    const institution = await getInstitution(slug);
    if (!institution) return fail("Institution not found", 404);
    return ok({ institution });
  } catch (error) {
    return handleError(error);
  }
}
