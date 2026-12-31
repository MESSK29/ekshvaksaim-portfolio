"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SITE } from "@/app/constants/content";
import { usePortfolioStore } from "@/app/stores/usePortfolioStore";

type SubmitState = "idle" | "sending" | "sent" | "error";

export default function ContactCard() {
  const open = usePortfolioStore((s) => s.contactOpen);
  const origin = usePortfolioStore((s) => s.contactOrigin);
  const closeContact = usePortfolioStore((s) => s.closeContact);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({});
  const [status, setStatus] = useState<SubmitState>("idle");
  const [copied, setCopied] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setStatus("idle");
    setErrors({});
    setCopied(false);
    const t = setTimeout(() => nameRef.current?.focus(), 140);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeContact();
      // Basic focus trap
      if (e.key === "Tab" && cardRef.current) {
        const focusables = cardRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, closeContact]);

  if (!open || !mounted) return null;

  const validate = () => {
    const next: { name?: string; email?: string; message?: string } = {};
    if (!name.trim()) next.name = "Please enter your name.";
    if (!email.trim()) {
      next.email = "Please enter your email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!message.trim() || message.trim().length < 6) {
      next.message = "Please write a short message (at least 6 characters).";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (honeypot.trim().length > 0) return; // Spam trap
    if (!validate()) return;

    const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;

    setStatus("sending");

    // Never show success unless EmailJS keys exist AND send succeeds
    if (!serviceId || !templateId || !publicKey) {
      setStatus("error");
      return;
    }

    try {
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.send(
        serviceId,
        templateId,
        {
          from_name: name.trim(),
          from_email: email.trim(),
          message: message.trim(),
          to_email: SITE.email,
        },
        { publicKey }
      );
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const originStyle = {
    transformOrigin: `${origin.x}px ${origin.y}px`,
  };

  return createPortal(
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto overscroll-contain touch-pan-y bg-black/65 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeContact();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-title"
    >
      <div
        ref={cardRef}
        style={originStyle}
        className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain border border-[#ece6d8]/25 bg-[#141416] p-7 text-[#ece6d8] shadow-2xl transition-transform duration-300 md:p-8"
      >
        <button
          type="button"
          onClick={closeContact}
          aria-label="Close contact dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center text-[#c0bcb2] transition-colors hover:text-[#ece6d8]"
        >
          <span className="text-xl leading-none">×</span>
        </button>

        <p className="font-hand text-xl text-[#c8321f]">pick up the line</p>
        <h2 id="contact-title" className="mt-1 font-serif text-3xl font-normal text-[#ece6d8]">
          Send a note
        </h2>

        {status === "sent" ? (
          <div className="py-10 text-center">
            <svg viewBox="0 0 64 64" className="mx-auto mb-4 h-16 w-16 text-[#c99a4a]">
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                opacity="0.4"
              />
              <path
                d="M19 33 L28 42 L46 22"
                fill="none"
                stroke="#ece6d8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="font-serif text-2xl text-[#ece6d8]">Message received.</p>
            <p className="mt-2 text-sm text-[#c0bcb2]">
              I&apos;ll get back to you soon.
            </p>
            <button
              type="button"
              onClick={closeContact}
              className="mt-6 border border-[#ece6d8]/30 px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#ece6d8] transition-colors hover:border-[#c8321f] hover:text-[#c8321f]"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {/* Hidden honeypot field against spam */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-company">Company</label>
              <input
                id="contact-company"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="contact-name"
                className="mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-[#c0bcb2]"
              >
                Name
              </label>
              <input
                ref={nameRef}
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-[#ece6d8]/20 bg-black/30 px-3.5 py-2.5 text-sm text-[#ece6d8] outline-none transition-colors focus:border-[#c8321f]"
                placeholder="Your name"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-[#e05b47]">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-[#c0bcb2]"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-[#ece6d8]/20 bg-black/30 px-3.5 py-2.5 text-sm text-[#ece6d8] outline-none transition-colors focus:border-[#c8321f]"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#e05b47]">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="mb-1.5 block text-[11px] uppercase tracking-[0.18em] text-[#c0bcb2]"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full resize-none border border-[#ece6d8]/20 bg-black/30 px-3.5 py-2.5 text-sm text-[#ece6d8] outline-none transition-colors focus:border-[#c8321f]"
                placeholder="Tell me about the role or project..."
              />
              {errors.message && (
                <p className="mt-1 text-xs text-[#e05b47]">{errors.message}</p>
              )}
            </div>

            {status === "error" && (
              <div
                role="alert"
                className="border border-[#c8321f]/50 bg-[#c8321f]/10 p-3 text-xs leading-relaxed text-[#ece6d8]"
              >
                <p>
                  Could not send. Please email me at{" "}
                  <a
                    href={`mailto:${SITE.email}`}
                    className="underline decoration-[#c8321f]"
                  >
                    {SITE.email}
                  </a>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="border border-[#ece6d8]/30 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#ece6d8] hover:border-[#c8321f]"
                  >
                    {copied ? "Copied" : "Copy email"}
                  </button>
                  <a
                    href={`mailto:${SITE.email}?subject=${encodeURIComponent(
                      `Portfolio message from ${name.trim() || "visitor"}`
                    )}&body=${encodeURIComponent(
                      `${message.trim()}\n\nFrom: ${name.trim()} (${email.trim()})`
                    )}`}
                    className="border border-[#ece6d8]/30 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#ece6d8] hover:border-[#c8321f]"
                  >
                    Open in Mail app
                  </a>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full bg-[#c8321f] px-5 py-3 text-xs font-medium uppercase tracking-[0.2em] text-[#ece6d8] transition-colors hover:bg-[#b02817] disabled:opacity-60"
            >
              {status === "sending" ? "SENDING..." : "SEND MESSAGE"}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
