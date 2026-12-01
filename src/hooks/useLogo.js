import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSettings } from "../api/settings";

/** Bundled fallback logo (public/logo.jpg) — used when no custom logo is set or the API is unreachable. */
export const DEFAULT_LOGO = "/logo.jpg";

export const SETTINGS_QUERY_KEY = ["settings"];

/** Returns the current logo URL and keeps the browser-tab favicon in sync with it. */
export function useLogo() {
  const { data } = useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: async () => (await getSettings()).data.data,
    staleTime: 5 * 60 * 1000,
  });

  const logo = data?.logo_url || DEFAULT_LOGO;

  useEffect(() => {
    const link = document.querySelector("link[rel='icon']");
    if (link) link.href = logo;
  }, [logo]);

  return logo;
}

/** onError handler for <img> so a broken custom logo falls back to the default one. */
export const fallbackToDefaultLogo = (e) => {
  if (!e.currentTarget.src.endsWith(DEFAULT_LOGO)) e.currentTarget.src = DEFAULT_LOGO;
};
