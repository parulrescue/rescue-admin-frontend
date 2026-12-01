import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSettings } from "../api/settings";

/** Bundled fallback logo (public/logo.jpg) — used when no custom logo is set or the API is unreachable. */
export const DEFAULT_LOGO = "/logo.jpg";

export const SETTINGS_QUERY_KEY = ["settings"];

/**
 * Current logo URL from the DB (set in the admin panel).
 * `logo` is null while the URL is still being fetched, so callers can show a loader
 * instead of flashing the default logo first. Falls back to DEFAULT_LOGO if none is set or the API fails.
 */
export function useLogo() {
  const { data, isPending, isError } = useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: async () => (await getSettings()).data.data,
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = isPending && !isError;
  const logo = isLoading ? null : data?.logo_url || DEFAULT_LOGO;

  useEffect(() => {
    if (!logo) return;
    const link = document.querySelector("link[rel='icon']");
    if (link) link.href = logo;
  }, [logo]);

  return { logo, isLoading };
}

/** onError handler for <img> so a broken image falls back to the default logo. */
export const fallbackToDefaultLogo = (e) => {
  if (!e.currentTarget.src.endsWith(DEFAULT_LOGO)) e.currentTarget.src = DEFAULT_LOGO;
};
