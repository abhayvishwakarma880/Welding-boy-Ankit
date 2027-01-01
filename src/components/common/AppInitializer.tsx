"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import useCategoryStore from "@/store/useCategoryStore";
import useUserStore from "@/store/useUserStore";
import useWishlistStore from "@/store/useWishlistStore";
import useOrderStore from "@/store/useOrderStore";
import LoginModal from "@/components/common/LoginModal";
import EnquiryModal from "@/components/common/EnquiryModal";

type StoredUser = {
  name?: string;
  mobile?: string;
} | null;

export default function AppInitializer() {
  const pathname = usePathname();
  const fetchCategories = useCategoryStore((s) => s.fetchCategories);
  const initUser = useUserStore((s) => s.initUser);
  const isInitialized = useUserStore((s) => s.isInitialized);
  const isLoggedIn = useUserStore((s) => s.isLoggedIn);
  const token = useUserStore((s) => s.token) as string | null;
  const user = useUserStore((s) => s.user) as StoredUser;
  const fetchWishlist = useWishlistStore((s) => s.fetchWishlist);
  const fetchMyOrders = useOrderStore((s) => s.fetchMyOrders);
  const clearOrders = useOrderStore((s) => s.clearOrders);

  const hasShownLoginRef = useRef(false);
  const hasScheduledEnquiryRef = useRef(false);
  const [autoLoginOpen, setAutoLoginOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  useEffect(() => {
    fetchCategories();
    initUser();
  }, [fetchCategories, initUser]);

  useEffect(() => {
    if (token) {
      fetchWishlist(token);
      fetchMyOrders(token);
    } else {
      clearOrders();
    }
  }, [token, fetchWishlist, fetchMyOrders, clearOrders]);

  // Show LoginModal (for guests) + EnquiryModal (for everyone, 5s after login modal / page load)
  useEffect(() => {
    if (!isInitialized) return;
    if (pathname === "/login") {
      hasShownLoginRef.current = true;
      hasScheduledEnquiryRef.current = true;
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];

    if (!isLoggedIn && !hasShownLoginRef.current) {
      // Guest user: LoginModal at 150ms, then EnquiryModal 5s after LoginModal opens
      const loginTimer = setTimeout(() => {
        hasShownLoginRef.current = true;
        setAutoLoginOpen(true);
      }, 150);
      timers.push(loginTimer);

      if (!hasScheduledEnquiryRef.current) {
        const enquiryTimer = setTimeout(() => {
          hasScheduledEnquiryRef.current = true;
          setAutoLoginOpen(false);
          setEnquiryOpen(true);
        }, 5150);
        timers.push(enquiryTimer);
      }
    } else if (!hasScheduledEnquiryRef.current) {
      // Logged-in user: skip LoginModal, open EnquiryModal after 5s
      hasShownLoginRef.current = true;
      const enquiryTimer = setTimeout(() => {
        hasScheduledEnquiryRef.current = true;
        setEnquiryOpen(true);
      }, 5000);
      timers.push(enquiryTimer);
    }

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [isInitialized, isLoggedIn, pathname]);

  return (
    <>
      <LoginModal
        isOpen={autoLoginOpen}
        onClose={() => setAutoLoginOpen(false)}
      />
      <EnquiryModal
        key={enquiryOpen ? `open-${user?.mobile || "guest"}` : "closed"}
        isOpen={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        token={token}
        defaultName={user?.name || ""}
        defaultMobile={user?.mobile || ""}
      />
    </>
  );
}

