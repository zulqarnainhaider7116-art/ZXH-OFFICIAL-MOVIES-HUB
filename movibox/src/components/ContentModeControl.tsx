"use client";

import React, { useState } from "react";
import { LockKeyhole, ShieldCheck, X } from "lucide-react";

export type ContentMode = "family" | "private";

interface ContentModeControlProps {
  mode: ContentMode;
  onModeChange: (mode: ContentMode) => void;
}

const PIN_HASH_KEY = "xurvyna-private-pin-hash-v1";
const PIN_SALT_KEY = "xurvyna-private-pin-salt-v1";

async function hashPin(pin: string, salt: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error("Secure PIN setup requires HTTPS.");
  const bytes = new TextEncoder().encode(salt + ":" + pin);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

export function ContentModeControl({ mode, onModeChange }: ContentModeControlProps) {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    setPin("");
    setConfirmPin("");
    setError("");
    setBusy(false);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(pin)) {
      setError("Enter a 6-digit PIN.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const savedHash = localStorage.getItem(PIN_HASH_KEY);
      const savedSalt = localStorage.getItem(PIN_SALT_KEY);
      if (!savedHash || !savedSalt) {
        if (pin !== confirmPin || !/^\d{6}$/.test(confirmPin)) {
          setError("PINs do not match. Enter the same 6 digits twice.");
          setBusy(false);
          return;
        }
        const saltBytes = new Uint8Array(16);
        crypto.getRandomValues(saltBytes);
        const salt = Array.from(saltBytes, (value) => value.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(PIN_SALT_KEY, salt);
        localStorage.setItem(PIN_HASH_KEY, await hashPin(pin, salt));
        onModeChange("private");
        close();
        return;
      }
      const candidate = await hashPin(pin, savedSalt);
      if (candidate !== savedHash) {
        setError("Incorrect PIN. Family Mode is still protected.");
        setBusy(false);
        return;
      }
      onModeChange("private");
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify PIN.");
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-1.5">
        <button
          type="button"
          onClick={() => { onModeChange("family"); close(); }}
          aria-pressed={mode === "family"}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${mode === "family" ? "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/25" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
        >
          <ShieldCheck size={15} /> Family
        </button>
        <button
          type="button"
          onClick={() => { setError(""); setOpen(true); }}
          aria-pressed={mode === "private"}
          className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${mode === "private" ? "bg-violet-500/15 text-violet-200 ring-1 ring-violet-400/25" : "text-zinc-400 hover:bg-white/5 hover:text-white"}`}
        >
          <LockKeyhole size={15} /> Private
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="xurvyna-mode-title" className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#11131a] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-200"><LockKeyhole size={19} /></span>
                <div>
                  <h2 id="xurvyna-mode-title" className="text-base font-bold text-white">Unlock Private Mode</h2>
                  <p className="text-xs text-zinc-400">6-digit PIN protection</p>
                </div>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"><X size={18} /></button>
            </div>
            <p className="mb-4 text-sm leading-6 text-zinc-300">
              {!localStorage.getItem(PIN_HASH_KEY) ? "Create a private PIN. You will need it every time you unlock Private Mode." : "Enter your private PIN to unlock age-restricted categories."}
            </p>
            <form onSubmit={submit} className="space-y-3">
              <label className="block text-xs font-semibold text-zinc-300">
                {localStorage.getItem(PIN_HASH_KEY) ? "Private PIN" : "Create 6-digit PIN"}
                <input autoFocus type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} pattern="[0-9]{6}" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-center text-xl tracking-[0.55em] text-white outline-none focus:border-violet-400" placeholder="••••••" />
              </label>
              {!localStorage.getItem(PIN_HASH_KEY) && (
                <label className="block text-xs font-semibold text-zinc-300">
                  Confirm PIN
                  <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={6} pattern="[0-9]{6}" value={confirmPin} onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-center text-xl tracking-[0.55em] text-white outline-none focus:border-violet-400" placeholder="••••••" />
                </label>
              )}
              {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</p>}
              <button disabled={busy} type="submit" className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-violet-500 disabled:opacity-50">{busy ? "Verifying…" : "Unlock Private Mode"}</button>
              <button type="button" onClick={close} className="w-full rounded-xl px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-white/5 hover:text-white">Cancel</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
