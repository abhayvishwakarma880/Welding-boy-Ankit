"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, PhoneCall, X } from "lucide-react";
import { createEnquiry } from "@/apis/enquiry";

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  token?: string | null;
  defaultName?: string;
  defaultMobile?: string;
}

export default function EnquiryModal({
  isOpen,
  onClose,
  token = null,
  defaultName = "",
  defaultMobile = "",
}: EnquiryModalProps) {
  const [name, setName] = useState(defaultName);
  const [mobile, setMobile] = useState(defaultMobile);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (typeof document === "undefined" || !isOpen) return null;

  const handleClose = () => {
    setError("");
    setSuccess(false);
    setLoading(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/\D/g, "").slice(0, 10);

    if (!cleanName) {
      setError("कृपया अपना शुभ नाम लिखें।");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setError("कृपया सही 10 अंकों का मोबाइल नंबर लिखें।");
      return;
    }

    setError("");
    setLoading(true);
    try {
      await createEnquiry(
        {
          name: cleanName,
          mobile: cleanMobile,
          message: message.trim(),
        },
        token
      );
      setSuccess(true);
      setMessage("");
      setTimeout(() => {
        handleClose();
      }, 2500);
    } catch (err: unknown) {
      const apiMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof (err as { response?: { data?: { message?: unknown } } }).response
          ?.data?.message === "string"
          ? (err as { response: { data: { message: string } } }).response.data
              .message
          : null;
      setError(
        apiMessage ||
          "जानकारी भेजने में दिक्कत आई। कृपया थोड़ी देर बाद फिर प्रयास करें।"
      );
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-brand px-6 py-5 flex items-start justify-between gap-3">
          <div>
            <h2
              id="enquiry-modal-title"
              className="text-lg sm:text-xl font-bold text-white leading-snug"
            >
              मुफ़्त जानकारी एवं रेट जानें
            </h2>
            <p className="text-white/85 text-xs sm:text-sm mt-1 leading-relaxed">
              गेट, ग्रिल, रेलिंग, शेड या वेल्डिंग के किसी भी काम के लिए अपनी
              जानकारी दें — हम खुद आपसे संपर्क करेंगे।
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="बंद करें"
            className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          {success ? (
            <div className="py-4 text-center flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                बहुत-बहुत धन्यवाद!
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xs">
                आपकी जानकारी हमें मिल गई है। हमारे कारीगर बहुत जल्द आपके नंबर पर
                फ़ोन करेंगे।
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-3 rounded-md">
                  <p className="text-sm text-red-700 font-medium">{error}</p>
                </div>
              )}

              {/* Name */}
              <div>
                <label
                  htmlFor="enquiry-name"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  आपका शुभ नाम <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="enquiry-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="जैसे: अंकित विश्वकर्मा"
                  required
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:border-brand focus:ring-1 focus:ring-brand bg-white"
                />
              </div>

              {/* Mobile */}
              <div>
                <label
                  htmlFor="enquiry-mobile"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  आपका मोबाइल नंबर <span className="text-red-500">*</span>
                </label>
                <div className="flex rounded-lg border border-slate-300 overflow-hidden focus-within:border-brand focus-within:ring-1 focus-within:ring-brand bg-white">
                  <span className="inline-flex items-center px-3 bg-slate-50 text-slate-600 text-sm font-semibold border-r border-slate-300">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    id="enquiry-mobile"
                    value={mobile}
                    onChange={(e) =>
                      setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="10 अंकों का मोबाइल नंबर लिखें"
                    required
                    className="flex-1 px-3.5 py-2.5 text-sm text-slate-800 outline-none bg-white"
                  />
                </div>
              </div>

              {/* Message */}
              <div>
                <label
                  htmlFor="enquiry-message"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  आपको क्या काम कराना है? (संदेश)
                </label>
                <textarea
                  id="enquiry-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="जैसे: घर के लिए मेन गेट, खिड़की की ग्रिल, सीढ़ी की रेलिंग या टिन शेड बनवाना है..."
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-800 outline-none focus:border-brand focus:ring-1 focus:ring-brand bg-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-brand text-white rounded-lg text-sm font-bold hover:opacity-90 transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? "भेजा जा रहा है..." : "जानकारी भेजें"}
              </button>

              <p className="text-[11px] text-center text-slate-500 flex items-center justify-center gap-1.5">
                <PhoneCall className="w-3.5 h-3.5 text-brand" />
                सीधे बात करने के लिए:{" "}
                <a
                  href="tel:+917905940157"
                  className="font-bold text-brand hover:underline"
                >
                  79059 40157
                </a>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
