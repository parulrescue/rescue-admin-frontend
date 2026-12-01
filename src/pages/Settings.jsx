import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageUp, RotateCcw, Save, X } from "lucide-react";
import { uploadLogo, resetLogo } from "../api/settings";
import { useLogo, DEFAULT_LOGO, SETTINGS_QUERY_KEY, fallbackToDefaultLogo } from "../hooks/useLogo";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function Settings() {
  const queryClient = useQueryClient();
  const currentLogo = useLogo();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const clearSelection = () => {
    setFile(null);
    setPreview("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const onSuccess = (res) => {
    queryClient.setQueryData(SETTINGS_QUERY_KEY, res.data.data);
    clearSelection();
    setMessage({ type: "success", text: res.data.success?.message || "Saved" });
  };
  const onError = (err) =>
    setMessage({ type: "error", text: err.response?.data?.error?.message || "Something went wrong" });

  const uploadMutation = useMutation({ mutationFn: uploadLogo, onSuccess, onError });
  const resetMutation = useMutation({ mutationFn: resetLogo, onSuccess, onError });
  const busy = uploadMutation.isPending || resetMutation.isPending;

  const handleFileChange = (e) => {
    setMessage(null);
    const f = e.target.files?.[0];
    if (!f) return;
    if (!ALLOWED.includes(f.type)) {
      setMessage({ type: "error", text: "Please choose a JPG, PNG or WebP image." });
      e.target.value = "";
      return;
    }
    if (f.size > MAX_SIZE) {
      setMessage({ type: "error", text: "Image must be 5MB or smaller." });
      e.target.value = "";
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleReset = () => {
    if (!window.confirm("Reset the logo to the default image?")) return;
    setMessage(null);
    resetMutation.mutate();
  };

  const isDefault = currentLogo === DEFAULT_LOGO;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
        <p className="text-slate-500 mt-1">Manage application branding.</p>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Logo</h3>
          <p className="text-sm text-slate-500">
            Used on both the admin panel and the rescue website (sidebar, login pages, profile icon and browser tab). JPG, PNG or WebP, up to 5MB. A square image works best.
          </p>
        </div>

        {message && (
          <div
            className={`p-3.5 rounded-xl text-sm border ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-100 text-emerald-700"
                : "bg-red-50 border-red-100 text-red-600"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
          <div className="flex gap-6">
            <div className="text-center">
              <img
                src={currentLogo}
                onError={fallbackToDefaultLogo}
                alt="Current logo"
                className="w-28 h-28 rounded-2xl object-cover border border-slate-200"
              />
              <p className="text-xs text-slate-500 mt-2">Current{isDefault ? " (default)" : ""}</p>
            </div>
            {preview && (
              <div className="text-center">
                <img src={preview} alt="New logo preview" className="w-28 h-28 rounded-2xl object-cover border-2 border-amber-400" />
                <p className="text-xs text-amber-700 mt-2">New</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <input ref={inputRef} type="file" accept={ALLOWED.join(",")} onChange={handleFileChange} className="hidden" />
            {!file ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 disabled:opacity-50 transition-all"
              >
                <ImageUp size={18} /> Change logo
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => uploadMutation.mutate(file)}
                  disabled={busy}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 text-white font-medium hover:bg-amber-600 disabled:opacity-50 transition-all"
                >
                  <Save size={18} /> {uploadMutation.isPending ? "Saving..." : "Save logo"}
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={busy}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-all"
                >
                  <X size={18} /> Cancel
                </button>
              </>
            )}
            {!isDefault && !file && (
              <button
                type="button"
                onClick={handleReset}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-50 transition-all"
              >
                <RotateCcw size={18} /> {resetMutation.isPending ? "Resetting..." : "Reset to default"}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
