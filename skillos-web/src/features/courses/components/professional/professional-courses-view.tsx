"use client";

import { useState } from "react";
import { ProfessionalCoursesHero } from "./professional-courses-hero";
import { ProfessionalCoursesSearch } from "./professional-courses-search";
import { ProfessionalCategoriesSection } from "./professional-categories-section";
import { ProfessionalCuratedTriplets } from "./professional-curated-triplets";
import { ProfessionalInDemandSection } from "./professional-in-demand-section";
import { ProfessionalPromoBanners } from "./professional-promo-banners";
import { ProfessionalFaqSection } from "./professional-faq-section";

interface ProfessionalCoursesViewProps {
  showHero?: boolean;
}

/**
 * Working Professional Courses View
 * Matches Figma Frame "courses- for working professional" (#314:4411)
 */
export function ProfessionalCoursesView({ showHero = true }: ProfessionalCoursesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="space-y-12 pb-16">
      {/* 1. Hero Banner */}
      {showHero && <ProfessionalCoursesHero />}

      {/* 2. Search Bar */}
      <ProfessionalCoursesSearch
        value={searchQuery}
        onChange={setSearchQuery}
      />

      {/* 3. Explore Categories & Grid */}
      <ProfessionalCategoriesSection searchQuery={searchQuery} />

      {/* 4. Curated Columns: Most Popular / New Courses / Suggested AI Courses */}
      <ProfessionalCuratedTriplets />

      {/* 5. Get Job-Ready In-Demand Career Courses (Emerald Section) */}
      <ProfessionalInDemandSection />

      {/* 6. Side-by-Side Value Proposition Banners (5% Off Student / Working Pro Job Assistance) */}
      <ProfessionalPromoBanners />

      {/* 7. FAQs with Happy Student Illustration */}
      <ProfessionalFaqSection />
    </div>
  );
}

