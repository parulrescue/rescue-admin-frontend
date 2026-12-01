import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Yup from "yup";
import { Eye, EyeOff, KeyRound, Pencil, Phone, Trash2, UserPlus, Users as UsersIcon } from "lucide-react";
import { getUsers, createUser, updateUser, deleteUser, toggleUserStatus } from "../api/user";
import { useAuthStore } from "../store/authStore";
import {
  Alert, Avatar, Badge, Button, Card, CardToolbar, ConfirmDialog, Field, IconButton, Input, Modal, PageHeader, Pagination,
  PasswordInput, RowActions, SearchInput, Switch, Table, TableEmpty, TableSkeleton, TBody, TD, TH, THead, TR, toast, useDebouncedValue,
} from "../components/ui";
import { digitsOnly, getErrorMessage, usernameOnly, yupErrors } from "../lib/format";

const createUserSchema = Yup.object({
  full_name: Yup.string().required("Full name is required").max(150),
  username: Yup.string().required("Username is required").matches(/^[a-z_]+$/, "Only lowercase letters & underscore allowed").min(4, "Minimum 4 characters").max(20, "Maximum 20 characters"),
  email: Yup.string().email("Invalid email").required("Email is required"),
  mobile_number: Yup.string()
    .matches(/^\d*$/, "Only digits allowed")
    .min(10, "Minimum 10 digits")
    .max(13, "Maximum 13 digits"),
  password: Yup.string().required("Password is required").min(6, "Minimum 6 characters"),
});

const updateUserSchema = Yup.object({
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

/** Masked plain password with a reveal toggle (existing feature). */
export function PasswordCell({ value, visible, onToggle }) {
  if (!value) return <span className="text-xs italic text-slate-400">Not available</span>;
  return (
    <div className="flex items-center gap-1">
      <code className="select-all rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700">
        {visible ? value : "••••••••"}
      </code>
      <IconButton icon={visible ? EyeOff : Eye} label={visible ? "Hide password" : "Show password"} size="xs" onClick={onToggle} />
    </div>
  );
}

export default function Users() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("user_create");
  const canUpdate = hasPermission("user_update");
  const canDelete = hasPermission("user_delete");
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [modal, setModal] = useState({ open: false, mode: "create", user: null });
  const [form, setForm] = useState(emptyForm);
  const [visiblePasswords, setVisiblePasswords] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ["users", page, search],
    queryFn: () => getUsers({ page, limit: PAGE_SIZE, search: search || undefined }),
  });

  const users = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["users"] });

  const createMutation = useMutation({
    mutationFn: (d) => createUser(d),
    onSuccess: () => { invalidate(); closeModal(); toast.success("User created"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...d }) => updateUser(id, d),
    onSuccess: () => { invalidate(); closeModal(); toast.success("User updated"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const toggleMutation = useMutation({
    mutationFn: toggleUserStatus,
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => { invalidate(); setDeleteTarget(null); setDeleteError(""); toast.success("User deleted"); },
    onError: (err) => setDeleteError(getErrorMessage(err, "Failed to delete user")),
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const openCreate = () => {
    setForm(emptyForm);
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "create", user: null });
  };

  const openEdit = (user) => {
    setForm({ full_name: user.full_name, email: user.email, username: user.username, mobile_number: user.mobile_number || "", password: "" });
    setError("");
    setFieldErrors({});
    setModal({ open: true, mode: "edit", user });
  };

  const closeModal = () => setModal({ open: false, mode: "create", user: null });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    const schema = modal.mode === "create" ? createUserSchema : updateUserSchema;
    try {
      await schema.validate(form, { abortEarly: false });
    } catch (err) {
      setFieldErrors(yupErrors(err));
      return;
    }
    if (modal.mode === "create") {
      createMutation.mutate(form);
    } else {
      // eslint-disable-next-line no-unused-vars
      const { email, ...payload } = form;
      if (!payload.password) delete payload.password;
      updateMutation.mutate({ id: modal.user.id, ...payload });
    }
  };

  const showActions = canUpdate || canDelete;
  const cols = showActions ? 6 : 5;
  const isEdit = modal.mode === "edit";

  return (
    <div>
      <PageHeader
        title="Users"
        description="Rescuers who use the Animal Rescue app."
        actions={canCreate && <Button leftIcon={UserPlus} onClick={openCreate}>Add user</Button>}
      />

      <Card>
        <CardToolbar>
          <SearchInput value={searchInput} onChange={(v) => { setSearchInput(v); setPage(1); }} placeholder="Search by name, email or mobile…" className="sm:max-w-sm sm:flex-1" />
        </CardToolbar>
        <Table>
          <THead>
            <tr>
              <TH>User</TH>
              <TH>Username</TH>
              <TH>Password</TH>
              <TH>Contact</TH>
              <TH>Status</TH>
              {showActions && <TH align="right">Actions</TH>}
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={cols} />
          ) : users.length === 0 ? (
            <TableEmpty
              colSpan={cols}
              icon={UsersIcon}
              title={search ? "No users match your search" : "No users yet"}
              description={search ? "Try a different name, email or number." : undefined}
            />
          ) : (
            <TBody>
              {users.map((u) => (
                <TR key={u.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <Avatar src={u.profile_pic} name={u.full_name} size="md" className="ring-0" />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-slate-900">{u.full_name}</div>
                        <div className="truncate text-xs text-slate-500">{u.email}</div>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <span className="text-sm text-slate-600">@{u.username}</span>
                  </TD>
                  <TD>
                    <PasswordCell value={u.plain_password} visible={!!visiblePasswords[u.id]} onToggle={() => setVisiblePasswords((p) => ({ ...p, [u.id]: !p[u.id] }))} />
                  </TD>
                  <TD>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm tabular-nums text-slate-600">
                      <Phone size={13} className="text-slate-400" />
                      {u.mobile_number || "—"}
                    </span>
                  </TD>
                  <TD>
                    {canUpdate ? (
                      <div className="flex items-center gap-2.5">
                        <Switch size="sm" checked={!!u.is_active} disabled={toggleMutation.isPending} onChange={() => toggleMutation.mutate(u.id)} title={u.is_active ? "Deactivate" : "Activate"} />
                        <span className={`text-xs font-medium ${u.is_active ? "text-emerald-700" : "text-slate-500"}`}>{u.is_active ? "Active" : "Inactive"}</span>
                      </div>
                    ) : (
                      <Badge tone={u.is_active ? "success" : "neutral"} dot>{u.is_active ? "Active" : "Inactive"}</Badge>
                    )}
                  </TD>
                  {showActions && (
                    <TD align="right">
                      <RowActions>
                        {canUpdate && <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(u)} />}
                        {canDelete && <IconButton icon={Trash2} label="Delete permanently" tone="danger" onClick={() => { setDeleteError(""); setDeleteTarget(u); }} />}
                      </RowActions>
                    </TD>
                  )}
                </TR>
              ))}
            </TBody>
          )}
        </Table>
        <Pagination page={page} totalPages={pagination.total_pages || 1} total={pagination.total} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </Card>

      <Modal
        open={modal.open}
        onClose={closeModal}
        title={isEdit ? "Edit user" : "Add new user"}
        description={isEdit ? modal.user?.email : "They can sign in to the rescue app with these details."}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="user-form" loading={createMutation.isPending || updateMutation.isPending}>
              {isEdit ? "Save changes" : "Create user"}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={fieldErrors.full_name}>
              <Input value={form.full_name} onChange={set("full_name")} placeholder="e.g. John Doe" />
            </Field>
            <Field label="Username" required error={fieldErrors.username} hint="Lowercase letters and _ only">
              <Input value={form.username} onChange={(e) => setForm({ ...form, username: usernameOnly(e.target.value) })} maxLength={20} placeholder="e.g. john_doe" />
            </Field>
          </div>
          <Field label="Email address" required={!isEdit} error={fieldErrors.email} hint={isEdit ? "Email can't be changed" : undefined}>
            <Input type="email" value={form.email} onChange={set("email")} disabled={isEdit} placeholder="john@example.com" />
          </Field>
          <Field label="Mobile number" error={fieldErrors.mobile_number}>
            <Input value={form.mobile_number} onChange={(e) => setForm({ ...form, mobile_number: digitsOnly(e.target.value) })} maxLength={13} inputMode="numeric" placeholder="9876543210" />
          </Field>
          <Field label="Password" required={!isEdit} error={fieldErrors.password} hint={isEdit ? "Leave blank to keep the current password" : undefined}>
            {isEdit && modal.user?.plain_password && (
              <div className="mb-2 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <KeyRound size={13} className="text-slate-400" />
                <span className="text-slate-500">Current:</span>
                <code className="select-all font-mono text-slate-800">{modal.user.plain_password}</code>
              </div>
            )}
            <PasswordInput value={form.password} onChange={set("password")} autoComplete="new-password" placeholder={isEdit ? "Enter a new password to change" : "Min. 6 characters"} />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => { setDeleteTarget(null); setDeleteError(""); }}
        onConfirm={() => deleteMutation.mutate(deleteTarget?.id)}
        title="Delete user?"
        description={<>This will permanently delete <span className="font-semibold text-slate-900">{deleteTarget?.full_name}</span>.</>}
        details={["Sessions and password reset tokens will be removed", "Rescue data will be preserved (user references set to null)"]}
        confirmLabel="Delete permanently"
        loading={deleteMutation.isPending}
        error={deleteError}
      />
    </div>
  );
}
