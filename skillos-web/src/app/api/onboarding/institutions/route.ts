import { NextRequest, NextResponse } from "next/server";
import { anonymousHttp } from "@/api/server";

interface BackendInstitutionsResponse {
  query?: string;
  total: number;
  institutions: string[];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? parseInt(limitParam, 10) : 30;

  try {
    const http = anonymousHttp();
    const endpoint = q
      ? `catalog/institutions?q=${encodeURIComponent(q)}&limit=${limit}`
      : `catalog/institutions?limit=${limit}`;

    const res = await http.get<BackendInstitutionsResponse>(endpoint);

    return NextResponse.json({
      success: true,
      query: res.data?.query ?? q,
      total: res.data?.total ?? res.data?.institutions?.length ?? 0,
      institutions: res.data?.institutions ?? ["Other"],
    });
  } catch (error) {
    console.error("Failed to search institutions from backend API:", error);
    return NextResponse.json(
      { success: false, message: "Failed to search institutions from backend catalog." },
      { status: 502 }
    );
  }
}
