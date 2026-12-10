import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export async function GET() { return NextResponse.json({ tmdbConfigured: Boolean(process.env.TMDB_READ_ACCESS_TOKEN?.trim() || process.env.TMDB_API_KEY?.trim()), shortDramaConfigured: Boolean(process.env.APISHORT_API_KEY?.trim()) }, { headers: { "Cache-Control": "no-store" } }); }
