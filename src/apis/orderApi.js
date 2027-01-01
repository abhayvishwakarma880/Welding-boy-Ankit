import http from "./http";

/**
 * @param {string} token
 */
export const getMyOrders = async (token) => {
  const { data } = await http.get("/orders/my", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
};

/**
 * @param {string} orderId
 * @param {string} token
 */
export const deleteMyOrder = async (orderId, token) => {
  const { data } = await http.patch(
    `/orders/my/${orderId}/delete`,
    {},
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return data;
};

/**
 * @param {Record<string, unknown>} orderData
 * @param {string | null} [token]
 */
export const createOrder = async (orderData, token = null) => {
  try {
    const config = token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : undefined;
    const { data } = await http.post("/orders", orderData, config);
    return data;
  } catch (error) {
    throw error;
  }
};
