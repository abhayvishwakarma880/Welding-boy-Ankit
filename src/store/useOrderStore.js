import { create } from "zustand";
import { getMyOrders, deleteMyOrder } from "@/apis/orderApi";

const extractProductIds = (orders) =>
  Array.from(
    new Set(
      orders
        .map((order) => order.productId?._id || order.productId)
        .filter(Boolean)
        .map(String)
    )
  );

const useOrderStore = create((set, get) => ({
  orders: [],
  /** @type {string[]} */
  orderedProductIds: [],
  loading: false,

  /** @param {string | null} token */
  fetchMyOrders: async (token) => {
    if (!token) return;
    try {
      set({ loading: true });
      const res = await getMyOrders(token);
      if (res?.success && Array.isArray(res.data)) {
        set({
          orders: res.data,
          orderedProductIds: extractProductIds(res.data),
        });
      }
    } catch {
      // silent
    } finally {
      set({ loading: false });
    }
  },

  /** @param {string} productId */
  markOrdered: (productId) => {
    const { orderedProductIds } = get();
    const id = String(productId);
    if (!orderedProductIds.includes(id)) {
      set({ orderedProductIds: [...orderedProductIds, id] });
    }
  },

  /**
   * @param {string} orderId
   * @param {string} token
   */
  removeOrder: async (orderId, token) => {
    const res = await deleteMyOrder(orderId, token);
    if (res?.success) {
      const nextOrders = get().orders.filter((o) => o._id !== orderId);
      set({
        orders: nextOrders,
        orderedProductIds: extractProductIds(nextOrders),
      });
    }
    return res;
  },

  clearOrders: () =>
    set({ orders: [], orderedProductIds: [], loading: false }),
}));

export default useOrderStore;
