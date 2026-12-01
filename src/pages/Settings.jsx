import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImageUp, Save, X, Image as ImageIcon } from "lucide-react";
import { uploadLogo } from "../api/settings";
import { useLogo, DEFAULT_LOGO, SETTINGS_QUERY_KEY } from "../hooks/useLogo";
import Logo from "../components/Logo";
import { Alert, Badge, Button, Card, CardBody, CardHeader, PageHeader, toast } from "../components/ui";
import { getErrorMessage } from "../lib/format";

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function Settings() {
  const queryClient = useQueryClient();
  const { logo: currentLogo } = useLogo();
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

  const uploadMutation = useMutation({
    mutationFn: uploadLogo,
    onSuccess: (res) => {
      queryClient.setQueryData(SETTINGS_QUERY_KEY, res.data.data);
      clearSelection();
      setMessage(null);
      toast.success(res.data.success?.message || "Logo updated");
    },
    onError: (err) => setMessage({ type: "error", text: getErrorMessage(err) }),
  });
  const busy = uploadMutation.isPending;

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

  const isDefault = currentLogo === DEFAULT_LOGO;

  return (
    <div>
      <PageHeader title="Settings" description="Manage application branding." />
      <Card className="max-w-3xl">
        <CardHeader
          icon={ImageIcon}
          title="Logo"
          description="Used on both the admin panel and the rescue website (sidebar, sign-in pages and browser tab). JPG, PNG or WebP, up to 5MB. A square image works best."
        />
        <CardBody className="space-y-5">
          {message && <Alert tone={message.type === "success" ? "success" : "danger"} onDismiss={() => setMessage(null)}>{message.text}</Alert>}

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex gap-6">
              <div className="text-center">
                <Logo alt="Current logo" className="h-28 w-28 rounded-2xl border border-slate-200" />
                <div className="mt-2 flex justify-center">
                  <Badge tone="neutral" size="sm">{isDefault ? "Current (default)" : "Current"}</Badge>
                </div>
              </div>
              {preview && (
                <div className="text-center">
                  <img src={preview} alt="New logo preview" className="h-28 w-28 rounded-2xl border-2 border-brand-400 object-cover" />
                  <div className="mt-2 flex justify-center">
                    <Badge tone="brand" size="sm">New</Badge>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <input ref={inputRef} type="file" accept={ALLOWED.join(",")} onChange={handleFileChange} className="hidden" />
              {!file ? (
                <Button leftIcon={ImageUp} onClick={() => inputRef.current?.click()} disabled={busy}>
                  Change logo
                </Button>
              ) : (
                <>
                  <Button variant="secondary" leftIcon={X} onClick={clearSelection} disabled={busy}>
                    Cancel
                  </Button>
                  <Button leftIcon={Save} onClick={() => uploadMutation.mutate(file)} loading={busy}>
                    {busy ? "Saving…" : "Save logo"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
