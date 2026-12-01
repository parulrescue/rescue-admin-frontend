import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getLedgerCategories, createLedgerCategory, updateLedgerCategory } from "../api/ledgerCategory";
import { useAuthStore } from "../store/authStore";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import { Plus, Search, Edit2, Tag, ToggleLeft, ToggleRight } from "lucide-react";

function Switch({ checked, onChange, disabled, title }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={title}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-red-500" : "bg-slate-200"}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

const inputClass = "w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-sm";
const selectClass = "px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-sm bg-white cursor-pointer";

export default function LedgerCategories() {
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("ledger_create");
  const canUpdate = hasPermission("ledger_update");
  const canDelete = hasPermission("ledger_delete");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [modal, setModal] = useState({ open: false, mode: "create", category: null });
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["ledger-categories", "list", page, search, status],
    queryFn: () => getLedgerCategories({ page, limit: 10, search: search || undefined, status: status || undefined, include_deleted: status ? undefined : "true" }),
  });
  const categories = data?.data?.data || [];
  const pagination = data?.data?.pagination || {};

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["ledger-categories"] });
  const apiError = (err) => err.response?.data?.error?.message || "Failed";

  const createMut = useMutation({
    mutationFn: createLedgerCategory,
    onSuccess: () => { invalidate(); closeModal(); },
    onError: (err) => setError(apiError(err)),
  });
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => updateLedgerCategory(id, data),
    onSuccess: () => { invalidate(); closeModal(); },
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
    onSuccess: () => { setListError(""); invalidate(); },
    onError: (err) => setListError(apiError(err)),
  });

  const onDeleteSwitch = (c) => {
    if (c.is_delete) return;
    if (confirm(`Delete category "${c.name}"?

This cannot be undone — a deleted category can't be restored. You can create a new category with the same name later.`)) {
      deleteToggleMut.mutate({ id: c.id, is_delete: true });
    }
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Ledger Categories</h2>
          <p className="text-slate-500">Manage the categories used for ledger entries.</p>
        </div>
        {canCreate && (
          <button onClick={openCreate} className="inline-flex items-center gap-2 bg-amber-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-amber-700 transition-all shadow-lg shadow-amber-200">
            <Plus size={18} /> Add Category
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search categories..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none transition-all text-sm"
          />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={selectClass}>
          <option value="">All (incl. deleted)</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="deleted">Deleted</option>
        </select>
      </div>

      {listError && <div className="p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm">{listError}</div>}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">Loading...</div>
        ) : categories.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
              <Tag size={24} className="text-slate-400" />
            </div>
            <p className="text-slate-500 text-sm">No categories found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                    <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Slug</th>
                    <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="text-left px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Deleted</th>
                    {canUpdate && (
                      <th className="text-right px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {categories.map((c) => (
                    <tr key={c.id} className={`hover:bg-slate-50 transition-colors ${c.is_delete ? "bg-red-50/30" : ""}`}>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0">
                            <Tag size={16} />
                          </div>
                          <span className={`text-sm font-semibold ${c.is_delete ? "text-slate-400 line-through" : "text-slate-900"}`}>{c.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 font-mono">{c.slug}</td>
                      <td className="px-6 py-4">
                        {c.is_delete ? (
                          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-red-50 text-red-600">Deleted</span>
                        ) : canUpdate ? (
                          <button
                            onClick={() => toggleMut.mutate({ id: c.id, is_active: !c.is_active })}
                            className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${c.is_active ? "bg-amber-50 text-amber-700 hover:bg-amber-100" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}
                          >
                            {c.is_active ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                            {c.is_active ? "Active" : "Inactive"}
                          </button>
                        ) : (
                          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${c.is_active ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                            {c.is_active ? "Active" : "Inactive"}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Switch
                          checked={!!c.is_delete}
                          disabled={!canDelete || c.is_delete || deleteToggleMut.isPending}
                          onChange={() => onDeleteSwitch(c)}
                          title={c.is_delete ? "Deleted — cannot be restored" : "Switch on to delete"}
                        />
                      </td>
                      {canUpdate && (
                        <td className="px-6 py-4 text-right">
                          {!c.is_delete && (
                            <button onClick={() => openEdit(c)} className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all">
                              <Edit2 size={16} />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={pagination.total_pages || 1} onPageChange={setPage} />
          </>
        )}
      </div>

      <Modal open={modal.open} onClose={closeModal} title={modal.mode === "create" ? "Add Category" : "Edit Category"}>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Category Name *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className={inputClass} placeholder="e.g. Donation, Medical Supplies..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-all">Cancel</button>
            <button type="submit" disabled={isPending} className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 transition-all shadow-lg shadow-amber-200">
              {isPending ? "Saving..." : modal.mode === "create" ? "Create" : "Update"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
