"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    id: "faq-1",
    question: "Is techlearns accredited, and are techlearns certificates recognized by employers?",
    answer:
      "Yes, Techlearns partners with leading industry institutions, universities, and top tech enterprises. Certificates earned include cryptographically verifiable Skill Passports and badges with QR verification that you can export directly to LinkedIn, your resume, and hiring partners.",
  },
  {
    id: "faq-2",
    question: "Is a techlearns certificate worth it?",
    answer:
      "Techlearns programs emphasize project-based, hands-on learning with production code, live cloud sandboxes, and AI-assisted coaching. Learners build full-stack portfolio projects reviewed by industry mentors, significantly accelerating career readiness and interview conversion.",
  },
  {
    id: "faq-3",
    question: "What is techlearns, and is it worth it?",
    answer:
      "Techlearns is an intelligent career learning and skill mastery ecosystem designed for working professionals and university students. It combines role-focused curriculum, live code sandboxes, personalized AI feedback, and direct hiring pipelines to accelerate your trajectory in tech.",
  },
  {
    id: "faq-4",
    question: "Does techlearns offer free online courses?",
    answer:
      "Yes! Techlearns provides a rich collection of foundational courses, daily coding challenges in the Practice Arena, and public community resources at zero cost. Advanced specializations and industry capstone certifications are accessible via modular enrollment or enterprise sponsorship.",
  },
  {
    id: "faq-5",
    question: "What are the most popular courses on techlearns?",
    answer:
      "Our highest-enrolled programs include AI Basics & Generative AI Systems, Full-Stack Python & React Architecture, Deep Learning Specialization, Cloud DevOps with Kubernetes, and Data Engineering with Modern Data Stacks.",
  },
  {
    id: "faq-6",
    question: "How can techlearns help me get a job or advance my career?",
    answer:
      "Techlearns features 1-on-1 AI Career Coaching, real-time code reviews, verified Skill Passports recognized by 500+ tech employers, dedicated job assistance, and an exclusive referral network to connect you directly with hiring engineering managers.",
  },
];

/**
 * Working Professional FAQs Accordion Section
 * Matches Figma Node #314:5427 (Title), #314:5470 (happy-student/cuate SVG), #314:5439 (List)
 */
export function ProfessionalFaqSection() {
  const [openIds, setOpenIds] = useState<string[]>(["faq-1"]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section className="space-y-8 pt-4 pb-12">
      {/* Header (#314:5427) */}
      <div className="flex flex-col items-center justify-center text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-[#0D0F12] sm:text-[30px] sm:leading-tight">
          FAQs
        </h2>
        <p className="mt-2 text-sm text-[#48546E]">
          Search courses, skills, or career paths to find your next opportunity
        </p>
      </div>

      {/* Accordion Container Matching Page Layout Width */}
      <div className="w-full divide-y divide-[#C1CBDB] rounded-2xl border border-[#C1CBDB] bg-white shadow-xs">
        {FAQS.map((faq) => {
          const isOpen = openIds.includes(faq.id);

          return (
            <div key={faq.id} className="p-1 sm:p-2">
              <button
                type="button"
                onClick={() => toggleItem(faq.id)}
                className="flex w-full items-center gap-4 rounded-xl px-4 py-4 text-left transition-colors hover:bg-slate-50 cursor-pointer sm:px-6 sm:py-4.5"
                aria-expanded={isOpen}
              >
                <ChevronDown
                  className={`size-5 shrink-0 text-[#0D0F12] transition-transform duration-200 ${
                    isOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
                <span className="text-sm font-semibold text-[#0D0F12] sm:text-base">
                  {faq.question}
                </span>
              </button>

              {isOpen && (
                <div className="px-4 pb-5 pl-13 pr-6 text-sm leading-relaxed text-[#48546E] sm:pl-15 sm:pr-8 sm:text-[15px]">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

