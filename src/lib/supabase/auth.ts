import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { GlobalUserRole, Profile } from "@/types/database";

export type StudioAccessResult =
  | { status: "unauthenticated"; profile: null }
  | { status: "unauthorized"; profile: Profile | null }
  | { status: "authorized"; profile: Profile; role: GlobalUserRole };

export async function checkStudioStaffAccess(): Promise<StudioAccessResult> {
  const supabase = getSupabaseBrowserClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;

  if (!user) {
    return { status: "unauthenticated", profile: null };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    error ||
    !profile ||
    !profile.is_active ||
    !["SUPER_ADMIN", "TEAM_MEMBER"].includes(profile.global_role)
  ) {
    return {
      status: "unauthorized",
      profile: (profile as Profile) ?? null,
    };
  }

  return {
    status: "authorized",
    profile: profile as Profile,
    role: profile.global_role as GlobalUserRole,
  };
}
