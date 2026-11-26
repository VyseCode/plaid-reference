import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/api";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    await connectDB();
    const user = await User.findById(session.userId)
      .select("name email createdAt")
      .lean();
    if (!user) return fail("Account no longer exists", 401);
    return ok({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        joinedAt: user.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
