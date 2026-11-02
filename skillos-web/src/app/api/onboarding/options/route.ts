import { NextResponse } from "next/server";
import { anonymousHttp } from "@/api/server";

export interface RoleGroup {
  category: string;
  roles: string[];
}

export interface BackendOnboardingOptions {
  educationStages: string[];
  coursesByStage: Record<string, string[]>;
  targetRoles: string[];
  roleCategories: RoleGroup[];
  learningLanguages: string[];
  topInstitutions: string[];
}

export async function GET() {
  try {
    const http = anonymousHttp();
    const res = await http.get<BackendOnboardingOptions>("learners/onboarding/options");

    if (!res.data) {
      throw new Error("No data returned from backend onboarding options endpoint");
    }

    return NextResponse.json({
      success: true,
      data: res.data,
    });
  } catch (error) {
    console.error("Failed to query onboarding options from backend API:", error);
    return NextResponse.json(
      { success: false, message: "Failed to retrieve onboarding catalog from backend." },
      { status: 502 }
    );
  }
}
