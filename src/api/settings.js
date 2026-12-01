import api from "./axios";

export const getSettings = () => api.get("/settings");

export const uploadLogo = (file) => {
  const fd = new FormData();
  fd.append("logo", file);
  return api.post("/settings/logo", fd, { headers: { "Content-Type": "multipart/form-data" } });
};

export const resetLogo = () => api.delete("/settings/logo");
