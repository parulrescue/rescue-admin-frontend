import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLedgerCategories, createLedgerCategory, updateLedgerCategory } from "../api/ledgerCategory";
import { useAuthStore } from "../store/authStore";
import { Plus, Pencil, Tags } from "lucide-react";
import {
  Alert, Badge, Button, Card, CardToolbar, ConfirmDialog, Field, IconButton, Input, Modal, PageHeader, Pagination,
  RowActions, SearchInput, Select, Switch, TBody, TD, TH, THead, TR, Table, TableEmpty, TableSkeleton, cn, toast, useDebouncedValue,
} from "../components/ui";
import { getErrorMessage } from "../lib/format";

const statusOptions = [
  { value: "", label: "All (incl. deleted)" },
  { value: "active", label: "Active", dot: "bg-emerald-500" },
  { value: "inactive", label: "Inactive", dot: "bg-slate-400" },
  { value: "deleted", label: "Deleted", dot: "bg-rose-500" },
];

export default function LedgerCategories() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("ledger_create");
  const canUpdate = hasPermission("ledger_update");
  const canDelete = hasPermission("ledger_delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState({ open: false, mode: "create", category: null });
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["ledger-categories", "list", page, debouncedSearch, status],
    queryFn: () => getLedgerCategories({ page, limit: 10, search: debouncedSearch || undefined, status: status || undefined, include_deleted: status ? undefined : "true" }),
  });
  const categories = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["ledger-categories"] });
  const apiError = (err) => getErrorMessage(err, "Failed");

  const createMut = useMutation({
    mutationFn: createLedgerCategory,
    onSuccess: () => { invalidate(); closeModal(); toast.success("Category created"); },
    onError: (err) => setError(apiError(err)),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateLedgerCategory(id, data),
    onSuccess: () => { invalidate(); closeModal(); toast.success("Category updated"); },
    onError: (err) => setError(apiError(err)),
  });
  const toggleMut = useMutation({
    mutationFn: ({ id, is_active }) => updateLedgerCategory(id, { is_active }),
    onSuccess: () => { setListError(""); invalidate(); },
    onError: (err) => setListError(apiError(err)),
  });
  // Delete switch: one-way soft delete (deleted categories cannot be restored)
  const deleteToggleMut = useMutation({
    mutationFn: ({ id, is_delete }) => updateLedgerCategory(id, { is_delete }),
    onSuccess: () => { setListError(""); invalidate(); setDeleteTarget(null); toast.success("Category deleted"); },
    onError: (err) => { setListError(apiError(err)); setDeleteTarget(null); },
  });

  const onDeleteSwitch = (c) => {
    if (c.is_delete) return;
    setDeleteTarget(c);
  };

  const openCreate = () => { setName(""); setError(""); setModal({ open: true, mode: "create", category: null }); };
  const openEdit = (c) => { setName(c.name); setError(""); setModal({ open: true, mode: "edit", category: c }); };
  const closeModal = () => setModal({ open: false, mode: "create", category: null });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) return setError("Name is required");
    if (modal.mode === "create") createMut.mutate({ name });
    else updateMut.mutate({ id: modal.category.id, data: { name } });
  };

  const isPending = createMut.isPending || updateMut.isPending;
  const cols = canUpdate ? 5 : 4;
  const filtered = !!(debouncedSearch || status);

  return (
    <div>
      <PageHeader
        title="Ledger Categories"
        description="Categories used to classify ledger entries."
        actions={canCreate && <Button leftIcon={Plus} onClick={openCreate}>Add category</Button>}
      />

      {listError && <Alert tone="danger" className="mb-4" onDismiss={() => setListError("")}>{listError}</Alert>}

      <Card>
        <CardToolbar>
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search categories…" className="sm:max-w-sm sm:flex-1" />
          <Select value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={statusOptions} className="sm:w-52" aria-label="Status filter" />
        </CardToolbar>

        <Table>
          <THead>
            <tr>
              <TH>Name</TH>
              <TH>Slug</TH>
              <TH>Status</TH>
              <TH>Deleted</TH>
              {canUpdate && <TH align="right">Actions</TH>}
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={cols} />
          ) : categories.length === 0 ? (
            <TableEmpty
              colSpan={cols}
              icon={Tags}
              title={filtered ? "No matching categories" : "No categories yet"}
              description={filtered ? "Try a different search or status." : "Create a category to start classifying ledger entries."}
              action={canCreate && !filtered && <Button size="sm" leftIcon={Plus} onClick={openCreate}>Add category</Button>}
            />
          ) : (
            <TBody>
              {categories.map((c) => (
                <TR key={c.id} className={c.is_delete ? "bg-rose-50/30" : ""}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", c.is_delete ? "bg-slate-100 text-slate-400" : "bg-brand-50 text-brand-600")}>
                        <Tags size={16} />
                      </span>
                      <span className={cn("font-semibold", c.is_delete ? "text-slate-400 line-through" : "text-slate-900")}>{c.name}</span>
                    </div>
                  </TD>
                  <TD className="font-mono text-xs text-slate-500">{c.slug}</TD>
                  <TD>
                    {c.is_delete ? (
                      <Badge tone="danger" dot>Deleted</Badge>
                    ) : canUpdate ? (
                      <div className="flex items-center gap-2">
                        <Switch size="sm" checked={!!c.is_active} disabled={toggleMut.isPending} onChange={(next) => toggleMut.mutate({ id: c.id, is_active: next })} title={c.is_active ? "Deactivate" : "Activate"} />
                        <span className="text-xs font-medium text-slate-500">{c.is_active ? "Active" : "Inactive"}</span>
                      </div>
                    ) : (
                      <Badge tone={c.is_active ? "success" : "neutral"} dot>{c.is_active ? "Active" : "Inactive"}</Badge>
                    )}
                  </TD>
                  <TD>
                    <Switch
                      size="sm"
                      tone="danger"
                      checked={!!c.is_delete}
                      disabled={!canDelete || c.is_delete || deleteToggleMut.isPending}
                      onChange={() => onDeleteSwitch(c)}
                      title={c.is_delete ? "Deleted — cannot be restored" : "Switch on to delete"}
                    />
                  </TD>
                  {canUpdate && (
                    <TD align="right">
                      <RowActions>
                        {!c.is_delete && <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(c)} />}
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

      <Modal
        open={modal.open}
        onClose={closeModal}
        icon={Tags}
        title={modal.mode === "create" ? "Add category" : "Edit category"}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="category-form" loading={isPending}>{modal.mode === "create" ? "Create" : "Save changes"}</Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Category name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} placeholder="e.g. Donation, Medical supplies…" autoFocus />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteToggleMut.mutate({ id: deleteTarget.id, is_delete: true })}
        title={`Delete category "${deleteTarget?.name || ""}"?`}
        description="This cannot be undone — a deleted category can't be restored. You can create a new category with the same name later."
        irreversible={false}
        confirmLabel="Delete category"
        loading={deleteToggleMut.isPending}
      />
    </div>
  );
}
