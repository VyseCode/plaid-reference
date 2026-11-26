import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Link } from "@/models/Link";
import { getBankAdapter } from "@/lib/bank-adapter";
import { handleAdapterError } from "@/lib/adapter-response";
import { getLinkDTO } from "@/lib/queries";

const schema = z.object({
  credentials: z.object({
    username: z.string().min(1, "Enter the simulated username"),
    password: z.string().min(1, "Enter the simulated password"),
  }),
});

export async function POST(
  request: Request,
  context: RouteContext<"/api/links/[id]/reconnect">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    const body = schema.parse(await readJson(request));
    await connectDB();

    const link = await Link.findOne({ _id: id, user: session.userId })
      .select("institutionSlug status")
      .lean();
    if (!link) return fail("Link not found", 404);
    if (link.status === "unlinked") {
      return fail("Unlinked institutions cannot be reconnected; link it again instead", 409);
    }

    const authenticated = await getBankAdapter().authenticate({
      institutionSlug: link.institutionSlug,
      userId: session.userId,
      credentials: body.credentials,
    });

    await Link.updateOne(
      { _id: id, user: session.userId },
      {
        $set: {
          accessToken: authenticated.accessToken,
          status: "active",
          lastSyncedAt: null,
        },
      },
    );

    return ok({ link: await getLinkDTO(session.userId, id) });
  } catch (error) {
    return handleAdapterError(error);
  }
}
