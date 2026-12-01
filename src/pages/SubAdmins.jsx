import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Yup from "yup";
import { Check, KeyRound, Minus, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { getSubAdmins, createSubAdmin, updateSubAdmin, deleteSubAdmin, toggleSubAdminStatus, getPermissions } from "../api/subAdmin";
import { useAuthStore } from "../store/authStore";
import {
  Alert, Avatar, Badge, Button, Card, CardToolbar, ConfirmDialog, Field, IconButton, Input, Modal, PageHeader, Pagination,
  PasswordInput, RowActions, SearchInput, Switch, Table, TableEmpty, TableSkeleton, TBody, TD, TH, THead, TR, cn, toast, useDebouncedValue,
} from "../components/ui";
import { digitsOnly, getErrorMessage, usernameOnly, yupErrors } from "../lib/format";
import { PasswordCell } from "./Users";

const createSubAdminSchema = Yup.object({
  full_name: Yup.string().required("Full name is required").max(150),
  username: Yup.string().required("Username is required").matches(/^[a-z_]+$/, "Only lowercase letters & underscore allowed").min(4, "Minimum 4 characters").max(20, "Maximum 20 characters"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  mobile_number: Yup.string()
    .matches(/^\d*$/, "Only digits allowed")
    .min(10, "Minimum 10 digits")
    .max(13, "Maximum 13 digits"),
  password: Yup.string().required("Password is required").min(6, "Minimum 6 characters"),
});

const updateSubAdminSchema = Yup.object({
  full_name: Yup.string().required("Full name is required").max(150),
  username: Yup.string().required("Username is required").matches(/^[a-z_]+$/, "Only lowercase letters & underscore allowed").min(4, "Minimum 4 characters").max(20, "Maximum 20 characters"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  mobile_number: Yup.string()
    .matches(/^\d*$/, "Only digits allowed")
    .test("min-digits", "Minimum 10 digits", (v) => !v || v.length >= 10)
    .max(13, "Maximum 13 digits"),
  password: Yup.string().test("min-len", "Minimum 6 characters", (v) => !v || v.length >= 6),
});

const PAGE_SIZE = 10;
const emptyForm = { full_name: "", email: "", username: "", mobile_number: "", password: "" };
const permLabel = (key) => key.replace(/_/g, " ");

/** Checkbox-looking indicator: checked / partial / empty. */
function Check3({ state }) {
  return (
    <span
      className={cn(
        "inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors",
        state === "none" ? "border-slate-300 bg-white" : "border-brand-600 bg-brand-600 text-white"
      )}
    >
      {state === "all" && <Check size={13} strokeWidth={3} />}
      {state === "some" && <Minus size={13} strokeWidth={3} />}
    </span>
  );
}

export default function SubAdmins() {
  const queryClient = useQueryClient();
  const { admin, hasPermission } = useAuthStore();
  const isAdmin = admin?.role === "admin";
  const canCreate = hasPermission("sub_admin_create");
  const canUpdate = hasPermission("sub_admin_update");
  const canDelete = hasPermission("sub_admin_delete");

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [modal, setModal] = useState({ open: false, mode: "create", item: null });
  const [form, setForm] = useState(emptyForm);
  const [selectedPerms, setSelectedPerms] = useState([]);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const { data, isLoading } = useQuery({ queryKey: ["sub-admins", page, search], queryFn: () => getSubAdmins({ page, limit: PAGE_SIZE, search: search || undefined }) });
  const { data: permsData } = useQuery({ queryKey: ["permissions"], queryFn: getPermissions });

  const subAdmins = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};
  const allPermissions = permsData?.data?.data || [];

  const permsByModule = allPermissions.reduce((acc, p) => {
    const mod = p.module || "General";
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(p);
    return acc;
  }, {});

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["sub-admins"] });

  const createMut = useMutation({
    mutationFn: createSubAdmin,
    onSuccess: () => { invalidate(); closeModal(); toast.success("Sub admin created"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, ...d }) => updateSubAdmin(id, d),
    onSuccess: () => { invalidate(); closeModal(); toast.success("Sub admin updated"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });
  const toggleMut = useMutation({
    mutationFn: toggleSubAdminStatus,
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });
  const deleteMut = useMutation({
    mutationFn: deleteSubAdmin,
    onSuccess: () => { invalidate(); setDeleteTarget(null); setDeleteError(""); toast.success("Sub admin deleted"); },
    onError: (err) => setDeleteError(getErrorMessage(err, "Failed to delete sub-admin")),
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const openCreate = () => {
    setForm(emptyForm);
    setSelectedPerms([]);
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "create", item: null });
  };

  const openEdit = (item) => {
    setForm({ full_name: item.full_name, email: item.email, username: item.username, mobile_number: item.mobile_number || "", password: "" });
    setSelectedPerms((item.permissions || []).map((p) => p.id));
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "edit", item });
  };

  const closeModal = () => setModal({ open: false, mode: "create", item: null });

  const togglePerm = (id) => setSelectedPerms((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

  const toggleModule = (modulePerms) => {
    const ids = modulePerms.map((p) => p.id);
    const allSelected = ids.every((id) => selectedPerms.includes(id));
    if (allSelected) setSelectedPerms((prev) => prev.filter((id) => !ids.includes(id)));
    else setSelectedPerms((prev) => [...new Set([...prev, ...ids])]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    const schema = modal.mode === "create" ? createSubAdminSchema : updateSubAdminSchema;
    try {
      await schema.validate(form, { abortEarly: false });
    } catch (err) {
      setFieldErrors(yupErrors(err));
      return;
    }
    if (modal.mode === "create") {
      const payload = { ...form };
      if (isAdmin) payload.permission_ids = selectedPerms;
      createMut.mutate(payload);
    } else {
      // eslint-disable-next-line no-unused-vars
      const { email, ...payload } = form;
      if (!payload.password) delete payload.password;
      if (isAdmin) payload.permission_ids = selectedPerms;
      updateMut.mutate({ id: modal.item.id, ...payload });
    }
  };

  const showActions = canUpdate || canDelete;
  const cols = showActions ? 6 : 5;
  const isEdit = modal.mode === "edit";

  return (
    <div>
      <PageHeader
        title="Sub admins"
        description="Admin-panel accounts and what each one is allowed to do."
        actions={canCreate && <Button leftIcon={ShieldCheck} onClick={openCreate}>Add sub admin</Button>}
      />

      <Card>
        <CardToolbar>
          <SearchInput value={searchInput} onChange={(v) => { setSearchInput(v); setPage(1); }} placeholder="Search sub admins…" className="sm:max-w-sm sm:flex-1" />
        </CardToolbar>
        <Table>
          <THead>
            <tr>
              <TH>Admin</TH>
              <TH>Password</TH>
              <TH>Permissions</TH>
              <TH>Contact</TH>
              <TH>Status</TH>
              {showActions && <TH align="right">Actions</TH>}
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={cols} />
          ) : subAdmins.length === 0 ? (
            <TableEmpty colSpan={cols} icon={ShieldCheck} title={search ? "No sub admins match your search" : "No sub admins yet"} />
          ) : (
            <TBody>
              {subAdmins.map((sa) => {
                const perms = sa.permissions || [];
                return (
                  <TR key={sa.id}>
                    <TD>
                      <div className="flex items-center gap-3">
                        <Avatar src={sa.profile_pic} name={sa.full_name} size="md" className="ring-0" />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-900">{sa.full_name}</div>
                          <div className="truncate text-xs text-slate-500">@{sa.username}</div>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <PasswordCell value={sa.plain_password} visible={!!visiblePasswords[sa.id]} onToggle={() => setVisiblePasswords((p) => ({ ...p, [sa.id]: !p[sa.id] }))} />
                    </TD>
                    <TD>
                      <div className="flex max-w-xs flex-wrap gap-1.5">
                        {perms.slice(0, 3).map((p) => (
                          <Badge key={p.id} tone="brand" size="sm" className="capitalize">{permLabel(p.key)}</Badge>
                        ))}
                        {perms.length > 3 && <Badge tone="neutral" size="sm">+{perms.length - 3} more</Badge>}
                        {perms.length === 0 && <span className="text-xs text-slate-400">No permissions</span>}
                      </div>
                    </TD>
                    <TD>
                      <div className="text-sm tabular-nums text-slate-700">{sa.mobile_number || "—"}</div>
                      <div className="text-xs text-slate-500">{sa.email}</div>
                    </TD>
                    <TD>
                      {canUpdate ? (
                        <div className="flex items-center gap-2.5">
                          <Switch size="sm" checked={!!sa.is_active} disabled={toggleMut.isPending} onChange={() => toggleMut.mutate(sa.id)} title={sa.is_active ? "Deactivate" : "Activate"} />
                          <span className={`text-xs font-medium ${sa.is_active ? "text-emerald-700" : "text-slate-500"}`}>{sa.is_active ? "Active" : "Inactive"}</span>
                        </div>
                      ) : (
                        <Badge tone={sa.is_active ? "success" : "neutral"} dot>{sa.is_active ? "Active" : "Inactive"}</Badge>
                      )}
                    </TD>
                    {showActions && (
                      <TD align="right">
                        <RowActions>
                          {canUpdate && <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(sa)} />}
                          {canDelete && <IconButton icon={Trash2} label="Delete permanently" tone="danger" onClick={() => { setDeleteError(""); setDeleteTarget(sa); }} />}
                        </RowActions>
                      </TD>
                    )}
                  </TR>
                );
              })}
            </TBody>
          )}
        </Table>
        <Pagination page={page} totalPages={pagination.total_pages || 1} total={pagination.total} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </Card>

      <Modal
        open={modal.open}
        onClose={closeModal}
        size="xl"
        title={isEdit ? "Edit sub admin" : "Add sub admin"}
        description={isEdit ? modal.item?.email : "Create an admin-panel account and choose what it can access."}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="sub-admin-form" loading={createMut.isPending || updateMut.isPending}>
              {isEdit ? "Save changes" : "Create sub admin"}
            </Button>
          </>
        }
      >
        <form id="sub-admin-form" onSubmit={handleSubmit}>
          {error && <Alert tone="danger" className="mb-5">{error}</Alert>}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Basic info */}
            <div className="space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Basic info</h4>
              <Field label="Full name" required error={fieldErrors.full_name}>
                <Input value={form.full_name} onChange={set("full_name")} placeholder="e.g. Umang Dhami" />
              </Field>
              <Field label="Username" required error={fieldErrors.username} hint="Lowercase letters and _ only">
                <Input value={form.username} onChange={(e) => setForm({ ...form, username: usernameOnly(e.target.value) })} maxLength={20} placeholder="e.g. umang_admin" />
              </Field>
              <Field label="Email" required={!isEdit} error={fieldErrors.email} hint={isEdit ? "Email can't be changed" : undefined}>
                <Input type="email" value={form.email} onChange={set("email")} disabled={isEdit} placeholder="admin@example.com" />
              </Field>
              <Field label="Mobile" error={fieldErrors.mobile_number}>
                <Input value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: digitsOnly(e.target.value) })} maxLength={13} inputMode="numeric" placeholder="9876543210" />
              </Field>
              <Field label="Password" required={!isEdit} error={fieldErrors.password} hint={isEdit ? "Leave blank to keep the current password" : undefined}>
                {isEdit && modal.item?.plain_password && (
                  <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                    <KeyRound size={13} className="text-slate-400" />
                    <span className="text-slate-500">Current:</span>
                    <code className="select-all font-mono text-slate-800">{modal.item.plain_password}</code>
                  </div>
                )}
                <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" placeholder={isEdit ? "Leave blank to keep current" : "Min. 6 characters"} />
              </Field>
            </div>

            {/* Permissions */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Permissions</h4>
                <Badge tone={selectedPerms.length ? "brand" : "neutral"} size="sm">
                  {selectedPerms.length} of {allPermissions.length} selected
                </Badge>
              </div>
              {!isAdmin ? (
                <div className="rounded-xl border border-slate-200 p-6 text-center">
                  <ShieldCheck size={28} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm text-slate-500">Only the main admin can manage permissions.</p>
                  {selectedPerms.length > 0 && (
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {allPermissions.filter((p) => selectedPerms.includes(p.id)).map((p) => (
                        <Badge key={p.id} tone="brand" size="sm" className="capitalize">{permLabel(p.key)}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="max-h-[26rem] overflow-y-auto rounded-xl border border-slate-200">
                  {Object.entries(permsByModule).map(([mod, perms]) => {
                    const count = perms.filter((p) => selectedPerms.includes(p.id)).length;
                    const state = count === 0 ? "none" : count === perms.length ? "all" : "some";
                    return (
                      <div key={mod} className="border-b border-slate-100 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => toggleModule(perms)}
                          className="sticky top-0 z-[1] flex w-full items-center gap-3 bg-slate-50 px-4 py-2.5 text-left text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                        >
                          <Check3 state={state} />
                          <span className="flex-1 capitalize">{mod.replace(/_/g, " ")}</span>
                          <span className="text-xs font-medium text-slate-400">{count}/{perms.length}</span>
                        </button>
                        <div>
                          {perms.map((p) => {
                            const checked = selectedPerms.includes(p.id);
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => togglePerm(p.id)}
                                className={cn(
                                  "flex w-full items-start gap-3 py-2.5 pl-11 pr-4 text-left text-sm transition-colors",
                                  checked ? "bg-brand-50/50 text-slate-900" : "text-slate-600 hover:bg-slate-50"
                                )}
                              >
                                <Check3 state={checked ? "all" : "none"} />
                                <span className="min-w-0">
                                  <span className="block font-medium capitalize">{permLabel(p.key)}</span>
                                  {p.description && <span className="block text-xs text-slate-500">{p.description}</span>}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {allPermissions.length === 0 && <div className="px-4 py-8 text-center text-sm text-slate-400">No permissions available</div>}
                </div>
              )}
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => { setDeleteTarget(null); setDeleteError(""); }}
        onConfirm={() => deleteMut.mutate(deleteTarget?.id)}
        title="Delete sub admin?"
        description={<>Are you sure you want to permanently delete <span className="font-semibold text-slate-900">{deleteTarget?.full_name}</span>? This will also remove:</>}
        details={["All assigned permissions", "Active sessions"]}
        confirmLabel="Delete permanently"
        loading={deleteMut.isPending}
        error={deleteError}
      />
    </div>
  );
}
