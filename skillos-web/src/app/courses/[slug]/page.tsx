import { cache } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { anonymousApi, serverApi, SessionExpiredError } from "@/api/server";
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
    let enrolled;
    try {
      const api = await serverApi();
      enrolled = (await api.learnerCourses.detail(slug)).data;
    } catch (error) {
      if (error instanceof SessionExpiredError) redirect(`/signin?next=${encodeURIComponent(`/courses/${slug}`)}`);
      if (error instanceof ApiError && (error.status === 403 || error.isNotFound)) {
        return <LearnerShell><div className="rounded-xl border p-6"><h1 className="text-xl font-bold">Course unavailable</h1><p className="mt-2">This course is not available in your assigned batch and semester. Contact your institute if your enrollment needs updating.</p></div></LearnerShell>;
      }
      throw error;
    }
    if (!enrolled) notFound();
    return (
      <LearnerShell fullWidth noPadding>
        <CourseLearningPage course={enrolled.course} initial={enrolled} />
      </LearnerShell>
    );
  }

  // For SkillOS courses, show the full learning workspace only if the learner is enrolled;
  // otherwise render the public course details & enroll page.
  let enrolled = null;
  try {
    const api = await serverApi();
    enrolled = (await api.learnerCourses.detail(slug)).data;
  } catch (error) {
    if (!(error instanceof SessionExpiredError) && !(error instanceof ApiError && (error.status === 401 || error.status === 403 || error.isNotFound))) {
      throw error;
    }
  }

  if (enrolled) {
    return (
      <LearnerShell fullWidth noPadding>
        <CourseLearningPage course={enrolled.course} initial={enrolled} />
      </LearnerShell>
    );
  }

  return (
    <LearnerShell fullWidth noPadding>
      <CourseDetailsView course={course} />
    </LearnerShell>
  );
}
