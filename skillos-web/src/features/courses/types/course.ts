export type CourseMode = "university" | "all" | "my";

export interface Course {
  id: string;
  slug?: string;
  title: string;
  tagline: string;
  universityName: string;
  universityLogo?: string;
  isUniversityCourse?: boolean;
  departmentName?: string;
  courseCode?: string;
  courseClassification?: string | null;
  credits?: number | null;
  semester: number;
  rating: number;
  ratingsCount: string;
  totalHours: string;
  lecturesCount: string;
  level: "All Levels" | "Beginner" | "Intermediate" | "Advanced";
  language: string;
  thumbnailUrl?: string;
  thumbnailGradient?: string;
  category: string;
  isEnrolled?: boolean;
  basePrice?: number;
  discountedPrice?: number;
  totalLearners?: number;
  totalRatings?: number;
}
