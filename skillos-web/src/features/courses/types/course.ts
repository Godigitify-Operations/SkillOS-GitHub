export type CourseMode = "university" | "skills";

export interface Course {
  id: string;
  title: string;
  tagline: string;
  universityName: string;
  universityLogo?: string;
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
}
