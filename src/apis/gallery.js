import http from "./http";

export const getGallery = async ({ page = 1, limit = 20, isActive = "true" } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (isActive !== "") params.append("isActive", isActive);
  const { data } = await http.get(`/gallery?${params.toString()}`);
  return data;
};
