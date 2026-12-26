"use client";

import { useState, type ReactNode } from "react";
import { ProfessionalCoursesHero } from "./professional-courses-hero";
import { ProfessionalCategoriesSection } from "./professional-categories-section";
import { ProfessionalCuratedTriplets } from "./professional-curated-triplets";
import { ProfessionalInDemandSection } from "./professional-in-demand-section";
import { ProfessionalPromoBanners } from "./professional-promo-banners";
import { ProfessionalFaqSection } from "./professional-faq-section";

interface ProfessionalCoursesViewProps {
  showHero?: boolean;
  headerActions?: ReactNode;
  initialSearchQuery?: string;
}

/**
 * Working Professional Courses View
 * Matches Figma Frame "courses- for working professional" (#314:4411)
 */
export function ProfessionalCoursesView({
  showHero = true,
  headerActions,
  initialSearchQuery = "",
}: ProfessionalCoursesViewProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  return (
    <div className="space-y-10 pb-2">
      {/* 1. Hero Banner */}
      {showHero && <ProfessionalCoursesHero />}

      {/* 2. Explore Categories & Grid (includes compact inline search & mode switcher) */}
      <ProfessionalCategoriesSection
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        headerActions={headerActions}
      />

      {/* 3. Curated Columns: Most Popular / New Courses / Suggested AI Courses */}
      <ProfessionalCuratedTriplets />

      {/* 4. Get Job-Ready In-Demand Career Courses (Emerald Section) */}
      <ProfessionalInDemandSection />

      {/* 5. Side-by-Side Value Proposition Banners (5% Off Student / Working Pro Job Assistance) */}
      <ProfessionalPromoBanners />

      {/* 6. FAQs with Happy Student Illustration */}
      <ProfessionalFaqSection />
    </div>
  );
}
