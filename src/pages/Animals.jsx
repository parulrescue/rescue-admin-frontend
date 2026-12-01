import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PawPrint, Pencil, Plus, Trash2 } from "lucide-react";
import { getAnimals, createAnimal, updateAnimal, deleteAnimal } from "../api/animal";
import { useAuthStore } from "../store/authStore";
import {
  Alert, Badge, Button, Card, CardToolbar, ConfirmDialog, Field, IconButton, Input, Modal, PageHeader, Pagination,
  RowActions, SearchInput, Switch, Table, TableEmpty, TableSkeleton, TBody, TD, TH, THead, TR, toast, useDebouncedValue,
} from "../components/ui";
import { getErrorMessage } from "../lib/format";

const PAGE_SIZE = 10;

export default function Animals() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("animal_create");
  const canUpdate = hasPermission("animal_update");
  const canDelete = hasPermission("animal_delete");

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput);
  const [modal, setModal] = useState({ open: false, mode: "create", animal: null });
  const [form, setForm] = useState({ name: "" });
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["animals", page, search],
    queryFn: () => getAnimals({ page, limit: PAGE_SIZE, search: search || undefined }),
  });

  const animals = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["animals"] });

  const createMut = useMutation({
    mutationFn: createAnimal,
    onSuccess: () => { invalidate(); closeModal(); toast.success("Animal added"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateAnimal(id, data),
    onSuccess: () => { invalidate(); closeModal(); toast.success("Animal updated"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const deleteMut = useMutation({
    mutationFn: deleteAnimal,
    onSuccess: () => { invalidate(); setDeleteTarget(null); toast.success("Animal deleted"); },
    onError: (err) => setDeleteError(getErrorMessage(err, "Failed to delete")),
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, is_active }) => updateAnimal(id, { is_active }),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(getErrorMessage(err, "Failed to update status")),
  });

  const openCreate = () => {
    setForm({ name: "" });
    setError("");
    setModal({ open: true, mode: "create", animal: null });
  };

  const openEdit = (animal) => {
    setForm({ name: animal.name });
    setError("");
    setModal({ open: true, mode: "edit", animal });
  };

  const closeModal = () => setModal({ open: false, mode: "create", animal: null });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (modal.mode === "create") createMut.mutate({ name: form.name });
    else updateMut.mutate({ id: modal.animal.id, data: { name: form.name } });
  };

  const isPending = createMut.isPending || updateMut.isPending;
  const showActions = canUpdate || canDelete;
  const cols = showActions ? 3 : 2;

  return (
    <div>
      <PageHeader
        title="Animals"
        description="Animal types that rescuers can choose when reporting a rescue."
        actions={canCreate && <Button leftIcon={Plus} onClick={openCreate}>Add animal</Button>}
      />

      <Card>
        <CardToolbar>
          <SearchInput value={searchInput} onChange={(v) => { setSearchInput(v); setPage(1); }} placeholder="Search animals…" className="sm:max-w-xs sm:flex-1" />
        </CardToolbar>
        <Table>
          <THead>
            <tr>
              <TH>Name</TH>
              <TH>Status</TH>
              {showActions && <TH align="right">Actions</TH>}
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={cols} />
          ) : animals.length === 0 ? (
            <TableEmpty
              colSpan={cols}
              icon={PawPrint}
              title={search ? "No matching animals" : "No animals yet"}
              description={search ? "Try a different search term." : "Add the first animal type to get started."}
              action={!search && canCreate && <Button size="sm" leftIcon={Plus} onClick={openCreate}>Add animal</Button>}
            />
          ) : (
            <TBody>
              {animals.map((a) => (
                <TR key={a.id}>
                  <TD>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        <PawPrint size={16} />
                      </span>
                      <span className="font-medium text-slate-900">{a.name}</span>
                    </div>
                  </TD>
                  <TD>
                    {canUpdate ? (
                      <div className="flex items-center gap-2.5">
                        <Switch
                          size="sm"
                          checked={!!a.is_active}
                          disabled={toggleMut.isPending}
                          onChange={(next) => toggleMut.mutate({ id: a.id, is_active: next })}
                          title={a.is_active ? "Deactivate" : "Activate"}
                        />
                        <span className={`text-xs font-medium ${a.is_active ? "text-emerald-700" : "text-slate-500"}`}>{a.is_active ? "Active" : "Inactive"}</span>
                      </div>
                    ) : (
                      <Badge tone={a.is_active ? "success" : "neutral"} dot>{a.is_active ? "Active" : "Inactive"}</Badge>
                    )}
                  </TD>
                  {showActions && (
                    <TD align="right">
                      <RowActions>
                        {canUpdate && <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(a)} />}
                        {canDelete && <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => { setDeleteError(""); setDeleteTarget(a); }} />}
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
        title={modal.mode === "create" ? "Add animal" : "Edit animal"}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="animal-form" loading={isPending}>{modal.mode === "create" ? "Create" : "Save changes"}</Button>
          </>
        }
      >
        <form id="animal-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Animal name" required>
            <Input value={form.name} onChange={(e) => setForm({ name: e.target.value })} required autoFocus placeholder="e.g. Dog, Cat, Cow…" />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        title="Delete animal?"
        description={<>Are you sure you want to delete <span className="font-semibold text-slate-900">{deleteTarget?.name}</span>?</>}
        confirmLabel="Delete"
        loading={deleteMut.isPending}
        error={deleteError}
      />
    </div>
  );
}
