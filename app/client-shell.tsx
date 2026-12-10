"use client";

import dynamic from "next/dynamic";

const MoviboxApp = dynamic(() => import("../movibox/src/App"), {
  ssr: false,
  loading: () => <div className="loading-screen" role="status" aria-live="polite"><span className="spin">◌</span><span>Loading XURVYNA…</span></div>,
});

export default function ClientShell() { return <MoviboxApp />; }
