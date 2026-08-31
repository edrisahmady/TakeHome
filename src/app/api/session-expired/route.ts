import { signOut } from "@workos-inc/authkit-nextjs";
import { cookies } from "next/headers";

// Terminates the WorkOS session and clears the login timestamp when the
// middleware detects an absolute session timeout. Uses the authkit-nextjs
// sign-out flow so the session is revoked server-side, not just locally.
export async function GET() {
  const cookieStore = await cookies();
  cookieStore.delete("session_started_at");
  await signOut({ returnTo: "/?expired=1" });
}