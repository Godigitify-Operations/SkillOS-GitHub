import { NextRequest, NextResponse } from "next/server";
import { anonymousHttp } from "@/api/server";

interface BackendCoursesResponse {
  stage?: string;
  courses: string[];
  coursesByStage?: Record<string, string[]>;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const stage = searchParams.get("stage");

  try {
    const http = anonymousHttp();
    const endpoint = stage
      ? `catalog/courses?stage=${encodeURIComponent(stage)}`
      : "catalog/courses";

    const res = await http.get<BackendCoursesResponse>(endpoint);

    return NextResponse.json({
      success: true,
      stage: res.data?.stage || stage,
      courses: res.data?.courses || [],
      data: res.data?.coursesByStage || {},
    });
  } catch (error) {
    console.error("Failed to fetch courses from backend API:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve courses from backend catalog." },
      { status: 502 }
    );
  }
}
