import { TriangleAlert } from "lucide-react";
import Modal from "./Modal";
import Button from "./Button";
import Alert from "./Alert";

/**
 * Confirmation for destructive / important actions (replaces window.confirm).
 *
 *   <ConfirmDialog open={!!target} onClose={() => setTarget(null)} onConfirm={() => del.mutate(target.id)}
 *     title="Delete user?" description={<>…</>} details={["Sessions will be removed"]}
 *     confirmLabel="Delete" loading={del.isPending} error={err} />
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description,
  details,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
  loading = false,
  error,
  irreversible = tone === "danger",
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      size="sm"
      hideClose
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span
          className={
            "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full " +
            (tone === "danger" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600")
          }
        >
          <TriangleAlert size={20} />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {description && <div className="mt-1.5 text-sm text-slate-600">{description}</div>}
          {details?.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              {details.map((d) => (
                <li key={d} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                  {d}
                </li>
              ))}
            </ul>
          )}
          {irreversible && <p className="mt-3 text-xs font-medium text-rose-600">This action cannot be undone.</p>}
          {error && (
            <Alert tone="danger" className="mt-4">
              {error}
            </Alert>
          )}
        </div>
      </div>
    </Modal>
  );
}
