import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "./cn";

/**
 * Title row at the top of every page.
 *   <PageHeader title="Rescues" description="…" actions={<Button…/>} back={{ to: "/rescues", label: "All rescues" }} />
 * back.onClick may be used instead of back.to (e.g. navigate(-1)).
 */
export default function PageHeader({ title, description, actions, back, meta, className }) {
  return (
    <div className={cn("mb-6", className)}>
      {back &&
        (back.to ? (
          <Link to={back.to} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900">
            <ArrowLeft size={16} /> {back.label || "Back"}
          </Link>
        ) : (
          <button type="button" onClick={back.onClick} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900">
            <ArrowLeft size={16} /> {back.label || "Back"}
          </button>
        ))}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          {meta && <div className="mt-2 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
