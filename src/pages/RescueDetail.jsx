import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRescue, updateRescueStatus } from "../api/rescue";
import { useAuthStore } from "../store/authStore";
import { CalendarDays, Images, MapPin, PawPrint, Phone, User, Users, Clock, FileText, SearchX } from "lucide-react";
import { Avatar, Card, CardBody, CardHeader, DetailItem, EmptyState, LoadingState, MediaThumb, MediaViewer, PageHeader, toast } from "../components/ui";
import { RescueStatusSelect } from "../components/RescueStatus";
import { asArray, formatDateTime, getErrorMessage } from "../lib/format";

function Stop({ label, dotClass, address, pincode, area, last }) {
  return (
    <div className="relative flex gap-4 pb-6 last:pb-0">
      {!last && <span className="absolute left-[7px] top-5 h-[calc(100%-12px)] w-px bg-slate-200" />}
      <span className={`relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full ring-4 ${dotClass}`} />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1 break-words text-sm font-medium text-slate-900">{address || <span className="text-slate-400">—</span>}</p>
        {(pincode || area) && (
          <p className="mt-1 text-xs text-slate-500">
            {[area, pincode && `PIN ${pincode}`].filter(Boolean).join(" · ")}
          </p>
        )}
      </div>
    </div>
  );
}

export default function RescueDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("rescue_update");
  const [viewerIndex, setViewerIndex] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["rescue", id],
    queryFn: () => getRescue(id),
  });

  const statusMut = useMutation({
    mutationFn: (status) => updateRescueStatus(id, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rescue", id] }); toast.success("Status updated"); },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });

  const rescue = data?.data?.data;
  const back = { onClick: () => navigate(-1), label: "Back to rescues" };

  if (isLoading) return <LoadingState label="Loading rescue…" />;
  if (!rescue) {
    return (
      <div>
        <PageHeader title="Rescue not found" back={back} />
        <Card><EmptyState icon={SearchX} title="Rescue not found" description="It may have been deleted." /></Card>
      </div>
    );
  }

  const images = asArray(rescue.images);
  const rescuePersons = asArray(rescue.rescue_persons);
  const mediaImages = images.filter((m) => m.media_type !== "video");
  const mediaVideos = images.filter((m) => m.media_type === "video");
  const allMedia = [...mediaImages, ...mediaVideos];
  const viewerItems = allMedia.map((m) => ({ url: m.image_url, type: m.media_type === "video" ? "video" : "image" }));

  return (
    <div>
      <PageHeader
        back={back}
        title={`Rescue #${rescue.id}`}
        meta={
          <>
            <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
              <CalendarDays size={15} className="text-slate-400" />
              {formatDateTime(rescue.rescue_date)}
            </span>
            <span className="text-slate-300">·</span>
            <RescueStatusSelect value={rescue.status} onChange={(s) => statusMut.mutate(s)} disabled={!canUpdate} loading={statusMut.isPending} />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Photos & videos" description={`${mediaImages.length} image${mediaImages.length === 1 ? "" : "s"} · ${mediaVideos.length} video${mediaVideos.length === 1 ? "" : "s"}`} icon={Images} />
            <CardBody>
              {allMedia.length === 0 ? (
                <p className="text-sm text-slate-400">No media uploaded.</p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {allMedia.map((m, i) => (
                    <MediaThumb key={m.id || i} size="lg" src={m.image_url} type={m.media_type === "video" ? "video" : "image"} onClick={() => setViewerIndex(i)} />
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Route" description="Where the animal was picked up and taken" icon={MapPin} />
            <CardBody>
              <Stop label="Pickup" dotClass="bg-emerald-500 ring-emerald-100" address={rescue.from_address} pincode={rescue.from_pincode} area={rescue.from_area} />
              <Stop label="Drop-off" dotClass="bg-brand-600 ring-brand-100" address={rescue.to_address} pincode={rescue.to_pincode} area={rescue.to_area} last />
            </CardBody>
          </Card>

          {rescue.animal_description && (
            <Card>
              <CardHeader title="Description" icon={FileText} />
              <CardBody>
                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{rescue.animal_description}</p>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Animal" icon={PawPrint} />
            <CardBody>
              <dl className="grid grid-cols-1 gap-4">
                <DetailItem label="Type">{rescue.animal_type}</DetailItem>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Info provider" icon={User} />
            <CardBody>
              <div className="flex items-center gap-3">
                <Avatar name={rescue.info_provider_name} size="md" className="ring-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">{rescue.info_provider_name || "—"}</p>
                  {rescue.info_provider_number && (
                    <a href={`tel:${rescue.info_provider_number}`} className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-brand-700 hover:underline">
                      <Phone size={13} /> {rescue.info_provider_number}
                    </a>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Rescue team" description={rescuePersons.length ? `${rescuePersons.length} member${rescuePersons.length === 1 ? "" : "s"}` : undefined} icon={Users} />
            <CardBody>
              {rescuePersons.length === 0 ? (
                <p className="text-sm text-slate-400">No team members assigned.</p>
              ) : (
                <ul className="space-y-3">
                  {rescuePersons.map((p) => {
                    const name = p.user?.full_name || p.full_name || `User #${p.user_id}`;
                    return (
                      <li key={p.id || p.user_id} className="flex items-center gap-3">
                        <Avatar name={name} src={p.user?.profile_pic} size="sm" className="ring-0" />
                        <span className="truncate text-sm font-medium text-slate-800">{name}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          {rescue.updatedAt && (
            <p className="flex items-center gap-1.5 px-1 text-xs text-slate-400">
              <Clock size={12} /> Last updated {formatDateTime(rescue.updatedAt)}
            </p>
          )}
        </div>
      </div>

      {viewerIndex !== null && <MediaViewer items={viewerItems} index={viewerIndex} onClose={() => setViewerIndex(null)} />}
    </div>
  );
}
