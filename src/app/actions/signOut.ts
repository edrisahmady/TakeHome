"use server";

import { signOut } from "@workos-inc/authkit-nextjs";
import { cookies } from "next/headers";

export const handleSignOutAction = async () => {
  // Clear the login timestamp so no stale value lingers across sessions
  const cookieStore = await cookies();
  cookieStore.delete("session_started_at");
  await signOut();
};