import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Yup from "yup";
import { getToAddresses, createToAddress, updateToAddress, toggleToAddressStatus, deleteToAddress } from "../api/toAddress";
import { useAuthStore } from "../store/authStore";
import { MapPin, Pencil, Trash2, Plus } from "lucide-react";
import {
  Alert, Badge, Button, Card, CardToolbar, ConfirmDialog, Field, IconButton, Input, Modal, PageHeader, Pagination,
  RowActions, SearchInput, Switch, TBody, TD, TH, THead, TR, Table, TableEmpty, TableSkeleton, Textarea, toast, useDebouncedValue,
} from "../components/ui";
import { digitsOnly, getErrorMessage, yupErrors } from "../lib/format";

const toAddressSchema = Yup.object({
  title: Yup.string().required("Title is required").max(200),
  address: Yup.string().required("Address is required"),
  pincode: Yup.string().matches(/^\d*$/, "Only digits allowed").max(6, "Maximum 6 digits"),
  area: Yup.string().max(200),
});

const emptyForm = { title: "", address: "", pincode: "", area: "" };

export default function ToAddresses() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("rescue_create");
  const canUpdate = hasPermission("rescue_update");
  const canDelete = hasPermission("rescue_delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [modal, setModal] = useState({ open: false, mode: "create", item: null });
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, item: null });
  const [deleteError, setDeleteError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["to-addresses", page, debouncedSearch],
    queryFn: () => getToAddresses({ page, limit: 10, search: debouncedSearch || undefined }),
  });

  const addresses = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["to-addresses"] });

  const createMut = useMutation({
    mutationFn: createToAddress,
    onSuccess: () => { invalidate(); closeModal(); toast.success("Address added"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, ...d }) => updateToAddress(id, d),
    onSuccess: () => { invalidate(); closeModal(); toast.success("Address updated"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const toggleMut = useMutation({
    mutationFn: toggleToAddressStatus,
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });

  const deleteMut = useMutation({
    mutationFn: deleteToAddress,
    onSuccess: () => { invalidate(); closeDelete(); toast.success("Address deleted"); },
    onError: (err) => setDeleteError(getErrorMessage(err, "Failed to delete")),
  });

  const openCreate = () => {
    setForm(emptyForm);
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "create", item: null });
  };

  const openEdit = (item) => {
    setForm({ title: item.title, address: item.address, pincode: item.pincode || "", area: item.area || "" });
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "edit", item });
  };

  const closeModal = () => setModal({ open: false, mode: "create", item: null });
  const closeDelete = () => { setDeleteConfirm({ open: false, item: null }); setDeleteError(""); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    try {
      await toAddressSchema.validate(form, { abortEarly: false });
    } catch (err) {
      setFieldErrors(yupErrors(err));
      return;
    }
    if (modal.mode === "create") createMut.mutate(form);
    else updateMut.mutate({ id: modal.item.id, ...form });
  };

  const showActions = canUpdate || canDelete;
  const cols = showActions ? 6 : 5;

  return (
    <div>
      <PageHeader
        title="To Addresses"
        description="Saved destination addresses that rescuers can pick quickly."
        actions={canCreate && <Button leftIcon={Plus} onClick={openCreate}>Add address</Button>}
      />

      <Card>
        <CardToolbar>
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search addresses…" className="sm:max-w-sm sm:flex-1" />
        </CardToolbar>

        <Table>
          <THead>
            <tr>
              <TH>Title</TH>
              <TH>Address</TH>
              <TH>Pincode</TH>
              <TH>Area</TH>
              <TH>Status</TH>
              {showActions && <TH align="right">Actions</TH>}
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={cols} />
          ) : addresses.length === 0 ? (
            <TableEmpty
              colSpan={cols}
              icon={MapPin}
              title={debouncedSearch ? "No matching addresses" : "No addresses yet"}
              description={debouncedSearch ? "Try a different search." : "Add a destination so rescuers can select it quickly."}
              action={canCreate && !debouncedSearch && <Button size="sm" leftIcon={Plus} onClick={openCreate}>Add address</Button>}
            />
          ) : (
            <TBody>
              {addresses.map((addr) => (
                <TR key={addr.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <MapPin size={16} />
                      </span>
                      <span className="font-semibold text-slate-900">{addr.title}</span>
                    </div>
                  </TD>
                  <TD className="max-w-[280px]">
                    <span className="block truncate" title={addr.address}>{addr.address}</span>
                  </TD>
                  <TD className="tabular-nums text-slate-500">{addr.pincode || "—"}</TD>
                  <TD className="text-slate-500">{addr.area || "—"}</TD>
                  <TD>
                    {canUpdate ? (
                      <div className="flex items-center gap-2">
                        <Switch size="sm" checked={!!addr.is_active} disabled={toggleMut.isPending} onChange={() => toggleMut.mutate(addr.id)} title={addr.is_active ? "Deactivate" : "Activate"} />
                        <span className="text-xs font-medium text-slate-500">{addr.is_active ? "Active" : "Inactive"}</span>
                      </div>
                    ) : (
                      <Badge tone={addr.is_active ? "success" : "neutral"} dot>{addr.is_active ? "Active" : "Inactive"}</Badge>
                    )}
                  </TD>
                  {showActions && (
                    <TD align="right">
                      <RowActions>
                        {canUpdate && <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(addr)} />}
                        {canDelete && (
                          <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => { setDeleteError(""); setDeleteConfirm({ open: true, item: addr }); }} />
                        )}
                      </RowActions>
                    </TD>
                  )}
                </TR>
              ))}
            </TBody>
          )}
        </Table>
        <Pagination page={page} totalPages={pagination.total_pages || 1} total={pagination.total} pageSize={10} onPageChange={setPage} />
      </Card>

      {/* Create / edit */}
      <Modal
        open={modal.open}
        onClose={closeModal}
        icon={MapPin}
        title={modal.mode === "create" ? "Add address" : "Edit address"}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="to-address-form" loading={createMut.isPending || updateMut.isPending}>
              {modal.mode === "create" ? "Add address" : "Save changes"}
            </Button>
          </>
        }
      >
        <form id="to-address-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Title" required error={fieldErrors.title}>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. City Animal Hospital" autoFocus />
          </Field>
          <Field label="Full address" required error={fieldErrors.address}>
            <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={3} placeholder="Building, street, landmark…" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Pincode" error={fieldErrors.pincode}>
              <Input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: digitsOnly(e.target.value) })} maxLength={6} inputMode="numeric" placeholder="380001" />
            </Field>
            <Field label="Area" error={fieldErrors.area}>
              <Input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="e.g. Navrangpura" />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteConfirm.open}
        onClose={closeDelete}
        onConfirm={() => deleteMut.mutate(deleteConfirm.item?.id)}
        title="Delete address?"
        description={<>Are you sure you want to delete <span className="font-semibold text-slate-900">“{deleteConfirm.item?.title}”</span>?</>}
        confirmLabel="Delete"
        loading={deleteMut.isPending}
        error={deleteError}
      />
    </div>
  );
}
