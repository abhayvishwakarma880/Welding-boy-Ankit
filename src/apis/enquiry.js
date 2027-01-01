import http from "./http";

/**
 * @param {{ name: string; mobile: string; message?: string }} enquiryData
 * @param {string | null} [token]
 */
export const createEnquiry = async (enquiryData, token = null) => {
  const config = token
    ? { headers: { Authorization: `Bearer ${token}` } }
    : undefined;
  const { data } = await http.post("/enquiries/create", enquiryData, config);
  return data;
};
