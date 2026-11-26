import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Link } from "@/models/Link";
import { Account } from "@/models/Account";
import { Budget } from "@/models/Budget";
import { getLinkDTO } from "@/lib/queries";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/links/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();
    const link = await getLinkDTO(session.userId, id);
    if (!link) return fail("Link not found", 404);
    return ok({ link });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext<"/api/links/[id]">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    await connectDB();

    const link = await Link.findOneAndUpdate(
      { _id: id, user: session.userId, status: { $ne: "unlinked" } },
      { $set: { status: "unlinked", lastSyncedAt: new Date() } },
      { returnDocument: "after" },
    )
      .select("status")
      .lean();
    if (!link) return fail("Link not found or already unlinked", 404);

    const accounts = await Account.updateMany(
      { user: session.userId, link: id, status: "active" },
      { $set: { status: "unlinked" } },
    );
    const budgetsRetained = await Budget.countDocuments({ user: session.userId });

    return ok({
      unlinked: true,
      accountsAffected: accounts.modifiedCount,
      budgetsRetained,
      note: "Historical transactions and category budgets are retained.",
    });
  } catch (error) {
    return handleError(error);
  }
}
