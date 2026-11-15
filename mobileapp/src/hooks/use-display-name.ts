import { useEffect } from "react";
import { useGet } from "@/hooks/use-api";
import { useAuthStore } from "@/stores/auth-store";
import type { ProfileOut } from "@/types/api";

/**
 * The signed-in user's full name. The login response carries no name, so when
 * the session lacks one this fetches the profile once and saves the name to
 * the session — greeting, dock initials and the assistant then all have it.
 */
export function useDisplayName(): string | undefined {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const known = user?.full_name;
  const profile = useGet<ProfileOut>(user && !known ? "/auth/me/profile" : null);
  const fetched = profile.data?.full_name;

  useEffect(() => {
    if (user && !known && fetched) setUser({ ...user, full_name: fetched });
  }, [user, known, fetched, setUser]);

  return known ?? fetched ?? undefined;
}
