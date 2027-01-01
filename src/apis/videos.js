import http from "./http";

export const getVideos = async ({ page = 1, limit = 6, isActive = "true" } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (isActive !== "") params.append("isActive", isActive);
  const { data } = await http.get(`/videos?${params.toString()}`);
  return data;
};
