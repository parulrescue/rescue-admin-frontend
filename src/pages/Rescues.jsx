import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { getRescues, getRescue, updateRescueStatus, updateRescueFull, deleteRescue } from "../api/rescue";
import { getAnimals } from "../api/animal";
import { getUsers } from "../api/user";
import { useAuthStore } from "../store/authStore";
import { ClipboardList, Eye, Pencil, Trash2, PawPrint, User, MapPin, Navigation, Users, Images, CloudUpload } from "lucide-react";
import {
  Alert, Card, CardToolbar, ConfirmDialog, DatePicker, Field, FieldGroup, FileDrop, IconButton, Input, MediaThumb, MediaViewer,
  Modal, PageHeader, Pagination, PeoplePicker, RowActions, SearchInput, Select, TBody, TD, TH, THead, TR, Table, TableEmpty,
  TableSkeleton, Textarea, Button, toast, useDebouncedValue,
} from "../components/ui";
import { RescueStatusSelect, rescueStatusOptions } from "../components/RescueStatus";
import { asArray, digitsOnly, formatDate, formatTime, getErrorMessage, toDatetimeLocal, yupErrors } from "../lib/format";

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/x-msvideo", "video/webm"];

const rescueEditSchema = Yup.object({
  info_provider_number: Yup.string()
    .matches(/^\d*$/, "Only digits allowed")
    .test("min-digits", "Minimum 10 digits", (v) => !v || v.length >= 10)
    .max(13, "Maximum 13 digits"),
  from_pincode: Yup.string().matches(/^\d*$/, "Only digits allowed").max(6, "Maximum 6 digits"),
  to_pincode: Yup.string().matches(/^\d*$/, "Only digits allowed").max(6, "Maximum 6 digits"),
});

const statusFilterOptions = [{ value: "", label: "All statuses" }, ...rescueStatusOptions];

const fetchUsers = (q) => getUsers({ page: 1, limit: 10, search: q }).then((r) => r.data?.data || []);

export default function Rescues() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("rescue_update");
  const canDelete = hasPermission("rescue_delete");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);

  // Edit modal state
  const [editModal, setEditModal] = useState({ open: false, rescue: null });
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState("");
  const [existingMedia, setExistingMedia] = useState([]);
  const [deleteMediaIds, setDeleteMediaIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [editPersons, setEditPersons] = useState([]);
  const [editFieldErrors, setEditFieldErrors] = useState({});
  const [viewerIndex, setViewerIndex] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);

  // Delete modal state
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, rescue: null });
  const [deleteError, setDeleteError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["rescues", page, statusFilter, debouncedSearch],
    queryFn: () => getRescues({ page, limit: 10, status: statusFilter || undefined, search: debouncedSearch || undefined }),
  });

  const { data: animalsData } = useQuery({ queryKey: ["animals"], queryFn: () => getAnimals({ page: 1, limit: 100 }) });
  const animals = (animalsData?.data?.data || []).filter((a) => a.is_active !== false);

  const rescues = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};

  const statusMut = useMutation({
    mutationFn: ({ id, status }) => updateRescueStatus(id, { status }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rescues"] }); toast.success("Status updated"); },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });

  const deleteMut = useMutation({
    mutationFn: deleteRescue,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rescues"] }); closeDelete(); toast.success("Rescue deleted"); },
    onError: (err) => setDeleteError(getErrorMessage(err, "Failed to delete")),
  });

  const editMut = useMutation({
    mutationFn: ({ id, formData }) => updateRescueFull(id, formData),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["rescues"] }); closeEdit(); toast.success("Rescue updated"); },
    onError: (err) => setEditError(getErrorMessage(err, "Failed to update rescue")),
  });

  const closeEdit = () => setEditModal({ open: false, rescue: null });
  const closeDelete = () => { setDeleteConfirm({ open: false, rescue: null }); setDeleteError(""); };
  const setField = (k) => (v) => setEditForm((f) => ({ ...f, [k]: v }));

  const openEdit = async (r) => {
    setEditError("");
    setEditFieldErrors({});
    setDeleteMediaIds([]);
    setNewFiles([]);
    setLoadingEditId(r.id);
    try {
      const res = await getRescue(r.id);
      const rescue = res.data?.data;
      if (!rescue) return;
      setEditForm({
        animal_type: rescue.animal_type || "",
        animal_description: rescue.animal_description || "",
        info_provider_name: rescue.info_provider_name || "",
        info_provider_number: rescue.info_provider_number || "",
        from_address: rescue.from_address || "",
        from_pincode: rescue.from_pincode || "",
        from_area: rescue.from_area || "",
        to_address: rescue.to_address || "",
        to_pincode: rescue.to_pincode || "",
        to_area: rescue.to_area || "",
        status: rescue.status || "pending",
        rescue_date: rescue.rescue_date ? toDatetimeLocal(rescue.rescue_date) : "",
      });
      setExistingMedia(asArray(rescue.images));
      setEditPersons(asArray(rescue.rescue_persons).map((p) => ({ id: p.user_id, full_name: p.user?.full_name || p.full_name || `User #${p.user_id}` })));
      setEditModal({ open: true, rescue });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load rescue"));
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError("");
    setEditFieldErrors({});
    try {
      await rescueEditSchema.validate(editForm, { abortEarly: false });
    } catch (err) {
      setEditFieldErrors(yupErrors(err));
      return;
    }
    const fd = new FormData();
    Object.entries(editForm).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, v); });
    if (deleteMediaIds.length > 0) fd.append("delete_media_ids", JSON.stringify(deleteMediaIds));
    fd.append("rescue_person_ids", JSON.stringify(editPersons.map((p) => p.id)));
    newFiles.forEach((f) => fd.append("files", f));
    editMut.mutate({ id: editModal.rescue.id, formData: fd });
  };

  const toggleDeleteMedia = (id) => {
    setDeleteMediaIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Animal options incl. a fallback for a legacy/inactive value already on the rescue
  const animalOptions = animals.map((a) => ({ value: a.name, label: a.name }));
  if (editForm.animal_type && !animals.find((a) => a.name === editForm.animal_type)) {
    animalOptions.push({ value: editForm.animal_type, label: editForm.animal_type, description: "Not in active animal list" });
  }

  const filtered = !!(debouncedSearch || statusFilter);

  return (
    <div>
      <PageHeader title="Rescues" description="Monitor and manage every rescue operation." />

      <Card>
        <CardToolbar>
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by animal, address, provider…" className="sm:max-w-sm sm:flex-1" />
          <Select value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }} options={statusFilterOptions} className="sm:w-48" aria-label="Status filter" />
        </CardToolbar>

        <Table>
          <THead>
            <tr>
              <TH>Rescue</TH>
              <TH>Pickup</TH>
              <TH>Status</TH>
              <TH>Date</TH>
              <TH align="right">Actions</TH>
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={5} />
          ) : rescues.length === 0 ? (
            <TableEmpty
              colSpan={5}
              icon={ClipboardList}
              title={filtered ? "No matching rescues" : "No rescues yet"}
              description={filtered ? "Try a different search or status." : "Rescues reported from the rescue app will appear here."}
            />
          ) : (
            <TBody>
              {rescues.map((r) => (
                <TR key={r.id} onClick={() => navigate(`/rescues/${r.id}`)}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 min-w-[2.75rem] items-center justify-center rounded-lg bg-slate-100 px-2 text-xs font-bold tabular-nums text-slate-700">#{r.id}</span>
                      <span className="font-semibold text-slate-900">{r.animal_type}</span>
                    </div>
                  </TD>
                  <TD className="max-w-[260px]">
                    <span className="block truncate text-slate-700" title={r.from_address}>{r.from_address || "—"}</span>
                    {r.from_area && <span className="block truncate text-xs text-slate-500">{r.from_area}</span>}
                  </TD>
                  <TD>
                    <RescueStatusSelect
                      value={r.status}
                      onChange={(status) => statusMut.mutate({ id: r.id, status })}
                      disabled={!canUpdate}
                      loading={statusMut.isPending && statusMut.variables?.id === r.id}
                    />
                  </TD>
                  <TD className="whitespace-nowrap">
                    <span className="block text-slate-700">{formatDate(r.rescue_date)}</span>
                    <span className="block text-xs text-slate-500">{formatTime(r.rescue_date)}</span>
                  </TD>
                  <TD align="right">
                    <RowActions>
                      <IconButton as={Link} to={`/rescues/${r.id}`} icon={Eye} label="View" />
                      {canUpdate && (
                        <IconButton icon={Pencil} label="Edit" tone="brand" disabled={loadingEditId === r.id} onClick={() => openEdit(r)} />
                      )}
                      {canDelete && (
                        <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => { setDeleteError(""); setDeleteConfirm({ open: true, rescue: r }); }} />
                      )}
                    </RowActions>
                  </TD>
                </TR>
              ))}
            </TBody>
          )}
        </Table>
        <Pagination page={page} totalPages={pagination.total_pages || 1} total={pagination.total} pageSize={10} onPageChange={setPage} />
      </Card>

      {/* Edit Modal */}
      <Modal
        open={editModal.open}
        onClose={closeEdit}
        size="xl"
        icon={Pencil}
        title={`Edit rescue #${editModal.rescue?.id || ""}`}
        description="Changes are saved when you click Save changes."
        footer={
          <>
            <Button variant="secondary" onClick={closeEdit}>Cancel</Button>
            <Button type="submit" form="rescue-edit-form" loading={editMut.isPending}>Save changes</Button>
          </>
        }
      >
        <form id="rescue-edit-form" onSubmit={handleEditSubmit} className="space-y-8">
          {editError && <Alert tone="danger">{editError}</Alert>}

          <FieldGroup title="Animal & status" icon={PawPrint}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field label="Animal type">
                <Select value={editForm.animal_type || ""} onChange={setField("animal_type")} options={animalOptions} searchable placeholder="Select…" />
              </Field>
              <Field label="Status">
                <Select value={editForm.status || "pending"} onChange={setField("status")} options={rescueStatusOptions} searchable={false} />
              </Field>
              <Field label="Rescue date">
                <DatePicker withTime value={editForm.rescue_date || ""} onChange={setField("rescue_date")} />
              </Field>
            </div>
            <Field label="Description">
              <Textarea value={editForm.animal_description || ""} onChange={(e) => setField("animal_description")(e.target.value)} rows={2} placeholder="Condition, injuries, behaviour…" />
            </Field>
          </FieldGroup>

          <FieldGroup title="Info provider" icon={User}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Name">
                <Input value={editForm.info_provider_name || ""} onChange={(e) => setField("info_provider_name")(e.target.value)} />
              </Field>
              <Field label="Mobile number" error={editFieldErrors.info_provider_number}>
                <Input value={editForm.info_provider_number || ""} onChange={(e) => setField("info_provider_number")(digitsOnly(e.target.value))} maxLength={13} inputMode="numeric" />
              </Field>
            </div>
          </FieldGroup>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <FieldGroup title="Pickup location" icon={MapPin}>
              <Field label="Address">
                <Textarea value={editForm.from_address || ""} onChange={(e) => setField("from_address")(e.target.value)} rows={2} placeholder="Full address" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pincode" error={editFieldErrors.from_pincode}>
                  <Input value={editForm.from_pincode || ""} onChange={(e) => setField("from_pincode")(digitsOnly(e.target.value))} maxLength={6} inputMode="numeric" />
                </Field>
                <Field label="Area">
                  <Input value={editForm.from_area || ""} onChange={(e) => setField("from_area")(e.target.value)} />
                </Field>
              </div>
            </FieldGroup>

            <FieldGroup title="Drop-off location" icon={Navigation}>
              <Field label="Address">
                <Textarea value={editForm.to_address || ""} onChange={(e) => setField("to_address")(e.target.value)} rows={2} placeholder="Full address" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Pincode" error={editFieldErrors.to_pincode}>
                  <Input value={editForm.to_pincode || ""} onChange={(e) => setField("to_pincode")(digitsOnly(e.target.value))} maxLength={6} inputMode="numeric" />
                </Field>
                <Field label="Area">
                  <Input value={editForm.to_area || ""} onChange={(e) => setField("to_area")(e.target.value)} />
                </Field>
              </div>
            </FieldGroup>
          </div>

          <FieldGroup title="Rescue team" description="People who took part in this rescue" icon={Users}>
            <PeoplePicker value={editPersons} onChange={setEditPersons} fetchUsers={fetchUsers} placeholder="Search users…" />
          </FieldGroup>

          {existingMedia.length > 0 && (
            <FieldGroup
              title="Current media"
              description={deleteMediaIds.length ? `${deleteMediaIds.length} marked for removal — click × again to keep` : "Click to preview · × marks an item for removal"}
              icon={Images}
            >
              <div className="flex flex-wrap gap-3">
                {existingMedia.map((m, idx) => (
                  <MediaThumb
                    key={m.id}
                    src={m.image_url}
                    type={m.media_type === "video" ? "video" : "image"}
                    removed={deleteMediaIds.includes(m.id)}
                    onRemove={() => toggleDeleteMedia(m.id)}
                    onClick={() => setViewerIndex(idx)}
                  />
                ))}
              </div>
            </FieldGroup>
          )}

          <FieldGroup title="Add media" icon={CloudUpload}>
            <FileDrop files={newFiles} onChange={setNewFiles} accept={MEDIA_TYPES} maxFiles={50} maxImageMB={5} maxVideoMB={100} compact />
          </FieldGroup>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirm.open}
        onClose={closeDelete}
        onConfirm={() => deleteMut.mutate(deleteConfirm.rescue?.id)}
        title={`Delete rescue #${deleteConfirm.rescue?.id || ""}?`}
        description="This rescue will be permanently deleted. This will also remove:"
        details={["All uploaded images & videos", "Rescue person assignments"]}
        confirmLabel="Delete permanently"
        loading={deleteMut.isPending}
        error={deleteError}
      />

      {viewerIndex !== null && (
        <MediaViewer
          items={existingMedia.map((m) => ({ url: m.image_url, type: m.media_type === "video" ? "video" : "image" }))}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </div>
  );
}
