import api from "./axios";

export const getLedgerCategories = (params) => api.get("/ledger-categories", { params });
export const createLedgerCategory = (data) => api.post("/ledger-categories", data);
export const updateLedgerCategory = (id, data) => api.put(`/ledger-categories/${id}`, data);
export const deleteLedgerCategory = (id) => api.delete(`/ledger-categories/${id}`);
