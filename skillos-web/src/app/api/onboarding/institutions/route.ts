import { NextRequest, NextResponse } from "next/server";
import { anonymousHttp } from "@/api/server";
import institutionsData from "@/data/institutions.json";

interface BackendInstitutionsResponse {
  query?: string;
  total: number;
  institutions: string[];
}

interface RawInstitution {
  name: string;
  shortName?: string;
  code?: string;
  state?: string;
  aliases?: string[];
}

function searchLocalInstitutions(q: string, limit = 50): string[] {
  const query = q.toLowerCase().trim();
  const results: string[] = [];
  const list = institutionsData as RawInstitution[];

  for (const item of list) {
    if (!item.name) continue;
    const name = item.name.toLowerCase();
    const shortName = item.shortName?.toLowerCase() ?? "";
    const code = item.code?.toLowerCase() ?? "";
    const state = item.state?.toLowerCase() ?? "";
    const aliases = item.aliases?.map((a) => a.toLowerCase()).join(" ") ?? "";

    if (
      !query ||
      name.includes(query) ||
      shortName.includes(query) ||
      code.includes(query) ||
      state.includes(query) ||
      aliases.includes(query)
    ) {
      const label =
        item.shortName && item.shortName !== item.name
          ? `${item.shortName} (${item.name})`
          : item.name;
      if (!results.includes(label)) {
        results.push(label);
      }
      if (results.length >= limit) break;
    }
  }

  return results;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || "";
  const limitParam = searchParams.get("limit");
  const limit = limitParam ? parseInt(limitParam, 10) : 50;

  try {
    const http = anonymousHttp();
    const endpoint = q
      ? `catalog/institutions?q=${encodeURIComponent(q)}&limit=${limit}`
      : `catalog/institutions?limit=${limit}`;

    const res = await http.get<BackendInstitutionsResponse>(endpoint);

    if (res.data?.institutions && res.data.institutions.length > 0) {
      return NextResponse.json({
        success: true,
        query: res.data.query ?? q,
        total: res.data.total ?? res.data.institutions.length,
        institutions: res.data.institutions,
      });
    }
  } catch (error) {
    console.warn("Backend institutions catalog query failed, falling back to local dataset:", error);
  }

  // Fallback to local 10,828 scrapped institutions dataset
  const localResults = searchLocalInstitutions(q, limit);
  return NextResponse.json({
    success: true,
    query: q,
    total: localResults.length,
    institutions: localResults,
  });
}
