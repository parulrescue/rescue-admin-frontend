import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLedgerEntries, getLedgerSummary, createLedgerEntry, updateLedgerEntry, deleteLedgerEntry } from "../api/ledger";
import CategorySelect from "../components/CategorySelect";
import { Plus, Trash2, TrendingUp, TrendingDown, Wallet, Pencil, Filter, BookOpen, IndianRupee, Receipt } from "lucide-react";
import {
  Alert, Badge, Button, Card, CardToolbar, ConfirmDialog, DatePicker, Field, FileDrop, IconButton, Input, MediaThumb, MediaViewer,
  Modal, PageHeader, Pagination, RowActions, SearchInput, SegmentedControl, Select, StatCard, TBody, TD, TH, THead, TR, Table,
  TableEmpty, TableSkeleton, cn, toast, useDebouncedValue, useObjectUrls,
} from "../components/ui";
import { formatCurrency, formatDate, getErrorMessage } from "../lib/format";

const typeOptions = [
  { value: "", label: "All types" },
  { value: "credit", label: "Credit", icon: TrendingUp, iconClassName: "text-emerald-600" },
  { value: "debit", label: "Debit", icon: TrendingDown, iconClassName: "text-rose-600" },
];

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const emptyForm = { type: "credit", amount: "", entry_date: "", category: null, description: "", reference_id: "" };

export default function Ledger() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(null); // { id, name } | null
  const [modal, setModal] = useState({ open: false, mode: "create", entry: null });
  const [form, setForm] = useState(emptyForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [viewPhoto, setViewPhoto] = useState("");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Same filters drive both the list and the summary cards
  const filters = {
    type: typeFilter || undefined,
    search: debouncedSearch.trim() || undefined,
    category_id: categoryFilter?.id || undefined,
  };
  const isFiltered = !!(filters.type || filters.search || filters.category_id);
  const clearFilters = () => { setSearch(""); setTypeFilter(""); setCategoryFilter(null); setPage(1); };

  const { data, isLoading } = useQuery({
    queryKey: ["ledger", page, filters],
    queryFn: () => getLedgerEntries({ page, limit: 10, ...filters }),
  });

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ["ledger-summary", filters],
    queryFn: () => getLedgerSummary(filters),
  });

  const entries = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};
  const summary = summaryData?.data?.data || {};

  const filterLabel = [
    filters.type && (filters.type === "credit" ? "Credit" : "Debit"),
    categoryFilter?.name,
    filters.search && `"${filters.search}"`,
  ].filter(Boolean).join(" · ");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["ledger"] });
    queryClient.invalidateQueries({ queryKey: ["ledger-summary"] });
  };

  const createMut = useMutation({
    mutationFn: createLedgerEntry,
    onSuccess: () => { invalidate(); closeModal(); toast.success("Entry added"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, ...d }) => updateLedgerEntry(id, d),
    onSuccess: () => { invalidate(); closeModal(); toast.success("Entry updated"); },
    onError: (err) => setError(getErrorMessage(err, "Failed")),
  });

  const deleteMut = useMutation({
    mutationFn: deleteLedgerEntry,
    onSuccess: () => { invalidate(); setDeleteTarget(null); toast.success("Entry deleted"); },
    onError: (err) => toast.error(getErrorMessage(err, "Failed to delete entry")),
  });

  const resetPhoto = () => { setPhotoFile(null); setRemovePhoto(false); };

  const openCreate = () => {
    setForm(emptyForm);
    resetPhoto();
    setError("");
    setModal({ open: true, mode: "create", entry: null });
  };
  const openEdit = (entry) => {
    setForm({
      type: entry.type,
      amount: String(entry.amount),
      entry_date: entry.entry_date || "",
      category: entry.category?.id ? { id: entry.category.id, name: entry.category.name } : null,
      description: entry.description || "",
      reference_id: entry.reference_id || "",
    });
    resetPhoto();
    setError("");
    setModal({ open: true, mode: "edit", entry });
  };
  const closeModal = () => { setModal({ open: false, mode: "create", entry: null }); resetPhoto(); };

  // Existing photo (edit mode) shown until removed or replaced by a new file
  const existingPhoto = modal.mode === "edit" && modal.entry?.photo_url && !removePhoto ? modal.entry.photo_url : "";
  const newPhotoFiles = useMemo(() => (photoFile ? [photoFile] : []), [photoFile]);
  const [newPhotoUrl] = useObjectUrls(newPhotoFiles);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!form.entry_date) return setError("Date is required");
    if (!form.category?.id) return setError("Category is required");
    const { category, ...rest } = form;
    const payload = { ...rest, category_id: category.id };
    if (!payload.reference_id) delete payload.reference_id;
    if (photoFile) payload.photo = photoFile;
    if (modal.mode === "edit" && removePhoto && !photoFile) payload.remove_photo = "true";
    if (modal.mode === "create") createMut.mutate(payload);
    else updateMut.mutate({ id: modal.entry.id, ...payload });
  };

  const filteredBadge = isFiltered ? <Badge tone="brand" size="sm" icon={Filter}>Filtered</Badge> : null;

  return (
    <div>
      <PageHeader
        title="Admin Ledger"
        description="Track donations, expenses and the running balance."
        actions={<Button leftIcon={Plus} onClick={openCreate}>Add entry</Button>}
      />

      {isFiltered && (
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
            <Filter size={14} /> Showing filtered totals
          </span>
          <span className="text-slate-500">({filterLabel}{summary.total_entries !== undefined ? ` · ${summary.total_entries} entries` : ""})</span>
          <Button variant="link" size="sm" onClick={clearFilters}>Clear filters</Button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total credit" value={formatCurrency(summary.total_credit)} icon={TrendingUp} tone="success" badge={filteredBadge} loading={summaryLoading} />
        <StatCard label="Total debit" value={formatCurrency(summary.total_debit)} icon={TrendingDown} tone="danger" badge={filteredBadge} loading={summaryLoading} />
        <StatCard label="Net balance" value={formatCurrency(summary.net_balance)} icon={Wallet} variant="highlight" badge={filteredBadge} loading={summaryLoading} />
      </div>

      <Card>
        <CardToolbar>
          <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search entries…" className="sm:max-w-xs sm:flex-1" />
          <div className="flex flex-col gap-3 sm:ml-auto sm:flex-row">
            <CategorySelect
              value={categoryFilter}
              onChange={(c) => { setCategoryFilter(c); setPage(1); }}
              activeOnly={false}
              includeDeleted
              allowCreate={false}
              placeholder="All categories"
              className="sm:w-56"
            />
            <Select value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1); }} options={typeOptions} className="sm:w-40" aria-label="Type filter" />
          </div>
        </CardToolbar>

        <Table>
          <THead>
            <tr>
              <TH>Date</TH>
              <TH>Description</TH>
              <TH>Category</TH>
              <TH>Reference</TH>
              <TH>Photo</TH>
              <TH align="right">Amount</TH>
              <TH align="right">Actions</TH>
            </tr>
          </THead>
          {isLoading ? (
            <TableSkeleton cols={7} />
          ) : entries.length === 0 ? (
            <TableEmpty
              colSpan={7}
              icon={BookOpen}
              title={isFiltered ? "No matching entries" : "No entries yet"}
              description={isFiltered ? "Try changing or clearing the filters." : "Record your first donation or expense."}
              action={isFiltered ? <Button size="sm" variant="secondary" onClick={clearFilters}>Clear filters</Button> : <Button size="sm" leftIcon={Plus} onClick={openCreate}>Add entry</Button>}
            />
          ) : (
            <TBody>
              {entries.map((e) => {
                const credit = e.type === "credit";
                return (
                  <TR key={e.id}>
                    <TD className="whitespace-nowrap font-medium text-slate-600">{formatDate(e.entry_date)}</TD>
                    <TD className="max-w-[260px]">
                      <span className="block truncate font-medium text-slate-900" title={e.description || ""}>{e.description || "—"}</span>
                    </TD>
                    <TD>
                      {e.category?.is_delete ? (
                        <Badge tone="danger">
                          <span className="line-through">{e.category.name}</span>
                          <span className="text-[10px] font-bold uppercase">Deleted</span>
                        </Badge>
                      ) : e.category?.name ? (
                        <Badge tone="neutral">{e.category.name}</Badge>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TD>
                    <TD className="text-slate-500">{e.reference_id || "—"}</TD>
                    <TD>
                      {e.photo_url ? (
                        <button
                          type="button"
                          onClick={() => setViewPhoto(e.photo_url)}
                          title="View photo"
                          className="block h-10 w-10 overflow-hidden rounded-md border border-slate-200 transition hover:border-brand-400 hover:shadow"
                        >
                          <img src={e.photo_url} alt="Receipt" className="h-full w-full object-cover" />
                        </button>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </TD>
                    <TD align="right" className={cn("whitespace-nowrap font-semibold tabular-nums", credit ? "text-emerald-600" : "text-rose-600")}>
                      {credit ? "+" : "−"}{formatCurrency(e.amount)}
                    </TD>
                    <TD align="right">
                      <RowActions>
                        <IconButton icon={Pencil} label="Edit" tone="brand" onClick={() => openEdit(e)} />
                        <IconButton icon={Trash2} label="Delete" tone="danger" onClick={() => setDeleteTarget(e)} />
                      </RowActions>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          )}
        </Table>
        <Pagination page={page} totalPages={pagination.total_pages || 1} total={pagination.total} pageSize={10} onPageChange={setPage} />
      </Card>

      <Modal
        open={modal.open}
        onClose={closeModal}
        icon={Receipt}
        title={modal.mode === "create" ? "Add ledger entry" : "Edit ledger entry"}
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" form="ledger-form" loading={createMut.isPending || updateMut.isPending}>
              {modal.mode === "create" ? "Add entry" : "Save changes"}
            </Button>
          </>
        }
      >
        <form id="ledger-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Type">
            <SegmentedControl
              fullWidth
              value={form.type}
              onChange={(type) => setForm({ ...form, type })}
              options={[
                { value: "credit", label: "Credit (money in)", icon: TrendingUp, activeClassName: "text-emerald-700" },
                { value: "debit", label: "Debit (money out)", icon: TrendingDown, activeClassName: "text-rose-700" },
              ]}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Amount" required>
              <Input type="number" step="0.01" min="0" leftIcon={IndianRupee} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder="0.00" inputMode="decimal" />
            </Field>
            <Field label="Date" required>
              <DatePicker value={form.entry_date} onChange={(entry_date) => setForm((f) => ({ ...f, entry_date }))} clearable={false} />
            </Field>
          </div>
          <Field label="Description">
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Monthly donation" />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Category" required hint="Type to search, or create a new one">
              <CategorySelect value={form.category} onChange={(category) => setForm((f) => ({ ...f, category }))} onError={setError} />
            </Field>
            <Field label="Reference" optional>
              <Input value={form.reference_id} onChange={(e) => setForm({ ...form, reference_id: e.target.value })} placeholder="Receipt / UPI ref" />
            </Field>
          </div>
          <Field label="Photo" optional>
            {photoFile ? (
              <MediaThumb src={newPhotoUrl} size="lg" onClick={() => setViewPhoto(newPhotoUrl)} onRemove={() => setPhotoFile(null)} />
            ) : existingPhoto ? (
              <MediaThumb src={existingPhoto} size="lg" onClick={() => setViewPhoto(existingPhoto)} onRemove={() => setRemovePhoto(true)} />
            ) : (
              <FileDrop
                compact
                multiple={false}
                maxFiles={1}
                accept={PHOTO_TYPES}
                files={newPhotoFiles}
                onChange={(files) => setPhotoFile(files[0] || null)}
                hint="JPG, PNG or WEBP · up to 5 MB"
              />
            )}
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        title="Delete this entry?"
        description={
          deleteTarget && (
            <>
              {deleteTarget.type === "credit" ? "Credit" : "Debit"} of <span className="font-semibold text-slate-900">{formatCurrency(deleteTarget.amount)}</span> on {formatDate(deleteTarget.entry_date)}
              {deleteTarget.description ? ` — ${deleteTarget.description}` : ""} will be removed from the ledger.
            </>
          )
        }
        confirmLabel="Delete entry"
        loading={deleteMut.isPending}
      />

      {viewPhoto && <MediaViewer items={[{ url: viewPhoto, type: "image" }]} onClose={() => setViewPhoto("")} />}
    </div>
  );
}
