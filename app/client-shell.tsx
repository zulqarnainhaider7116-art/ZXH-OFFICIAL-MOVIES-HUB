"use client";
import dynamic from "next/dynamic";
const MoviboxApp = dynamic(() => import("../movibox/src/App"), { ssr: false, loading: () => <div className="loading-screen" role="status">Loading XURVYNA…</div> });
export default function ClientShell() { return <MoviboxApp />; }
