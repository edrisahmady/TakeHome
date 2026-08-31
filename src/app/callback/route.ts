import { handleAuth } from "@workos-inc/authkit-nextjs";
import { cookies } from "next/headers";

export const GET = handleAuth({
  // Record login time for per-org absolute session timeout enforcement.
  // Contains only a timestamp — no user data, no org id.
  onSuccess: async () => {
    const cookieStore = await cookies();
    cookieStore.set("session_started_at", String(Date.now()), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  },
});