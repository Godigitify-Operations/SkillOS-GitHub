import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { anonymousApi } from "@/api/server";
import { ApiError } from "@/services/errors";
import { CourseDetailsView } from "@/features/courses/components/details/course-details-view";
import { CourseLearningPage } from "@/features/course-learning/components/course-learning-page";
import { LearnerShell } from "@/components/layout/learner-shell";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface CourseDetailsPageProps {
  params: Promise<{ slug: string }>;
}

const loadCourseDetails = cache(async (slug: string) => {
  try {
    const response = await anonymousApi.courses.getBySlug(slug);
    return response.data ?? null;
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) {
      return null;
    }
    throw error;
  }
});

export async function generateMetadata({
  params,
}: CourseDetailsPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const course = await loadCourseDetails(slug);
    if (!course) {
      return {
        title: "Course Not Found",
      };
    }

    return {
      title: course.title,
      description: course.subtitle,
      robots: { index: false, follow: false },
    };
  } catch {
    return {
      title: "Course Details",
    };
  }
}

export default async function CourseDetailsPage({
  params,
}: CourseDetailsPageProps) {
  const { slug } = await params;
  const course = await loadCourseDetails(slug);

  if (!course) {
    notFound();
  }

  // An institute course is one the student is already enrolled in through their university: show
  // their progress and course work inside the portal shell, not the catalogue page that sells it.
  if (course.isUniversityCourse) {
    return (
      <LearnerShell>
        <CourseLearningPage course={course} />
      </LearnerShell>
    );
  }

  return <CourseDetailsView course={course} />;
}
