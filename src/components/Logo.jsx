import { useState } from "react";
import { useLogo, DEFAULT_LOGO } from "../hooks/useLogo";

/**
 * Logo from the DB with a pulse placeholder until the image has actually loaded,
 * so the default logo never flashes before the current one.
 * Size / rounding / shadow come from `className` (applied to the wrapper).
 */
export default function Logo({ className = "", alt = "Logo" }) {
  const { logo } = useLogo();
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);

  const src = logo && failedSrc === logo ? DEFAULT_LOGO : logo;
  const ready = !!src && loadedSrc === src;

  const handleError = () => {
    if (src !== DEFAULT_LOGO) setFailedSrc(logo);
    else setLoadedSrc(src); // default also failed — stop the loader
  };

  return (
    <div className={`relative overflow-hidden ${className}`} aria-busy={!ready}>
      {!ready && <div className="absolute inset-0 bg-slate-200 animate-pulse" aria-hidden="true" />}
      {src && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setLoadedSrc(src)}
          onError={handleError}
          className={`w-full h-full object-cover transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
