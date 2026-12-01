import { useState } from "react";
import { cn } from "./cn";
import { initials } from "../../lib/format";

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

/** Profile picture with initials fallback (also used when the image fails to load). */
export default function Avatar({ src, name, size = "md", className }) {
  const [failed, setFailed] = useState(null);
  const showImg = src && failed !== src;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 font-semibold text-brand-700 ring-2 ring-white",
        sizes[size],
        className
      )}
    >
      {showImg ? (
        <img src={src} alt={name || ""} onError={() => setFailed(src)} className="h-full w-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}
