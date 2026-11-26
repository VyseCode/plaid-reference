import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";
import { registerSchema } from "@/lib/schemas";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { DEFAULT_RULES } from "@/data/generator.mjs";
import { CategoryRule } from "@/models/CategoryRule";

export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "register"), 10, 60000);
  if (!limit.allowed) {
    return fail("Too many attempts. Try again shortly.", 429);
  }
  try {
    const body = registerSchema.parse(await readJson(request));
    await connectDB();
    if (await User.exists({ email: body.email })) {
      return fail("An account with that email already exists", 409);
    }
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await User.create({
      name: body.name,
      email: body.email,
      password: passwordHash,
    });
    await CategoryRule.insertMany(
      DEFAULT_RULES.map((rule) => ({
        user: user._id,
        keyword: rule.keyword,
        category: rule.category,
        priority: rule.priority,
        enabled: true,
      })),
    );
    const token = await signSession({
      userId: user._id.toString(),
      email: user.email,
    });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
    return ok(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      },
      201,
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return fail("An account with that email already exists", 409);
    }
    return handleError(error);
  }
}
