"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    id: "faq-1",
    question: "Is Techlearns accredited, and are Techlearns certificates recognized by employers?",
    answer:
      "Yes, Techlearns partners with leading industry institutions, universities, and top tech enterprises. Certificates earned include cryptographically verifiable Skill Passports and badges with QR verification that you can export directly to LinkedIn, your resume, and hiring partners.",
  },
  {
    id: "faq-2",
    question: "Is a Techlearns certificate worth it?",
    answer:
      "Techlearns programs emphasize project-based, hands-on learning with production code, live cloud sandboxes, and AI-assisted coaching. Learners build full-stack portfolio projects reviewed by industry mentors, significantly accelerating career readiness and interview conversion.",
  },
  {
    id: "faq-3",
    question: "What is Techlearns, and is it worth it?",
    answer:
      "Techlearns is an intelligent career learning and skill mastery ecosystem designed for working professionals and university students. It combines role-focused curriculum, live code sandboxes, personalized AI feedback, and direct hiring pipelines to accelerate your trajectory in tech.",
  },
  {
    id: "faq-4",
    question: "Does Techlearns offer free online courses?",
    answer:
      "Yes! Techlearns provides a rich collection of foundational courses, daily coding challenges in the Practice Arena, and public community resources at zero cost. Advanced specializations and industry capstone certifications are accessible via modular enrollment or enterprise sponsorship.",
  },
  {
    id: "faq-5",
    question: "What are the most popular courses on Techlearns?",
    answer:
      "Our highest-enrolled programs include AI Basics & Generative AI Systems, Full-Stack Python & React Architecture, Deep Learning Specialization, Cloud DevOps with Kubernetes, and Data Engineering with Modern Data Stacks.",
  },
  {
    id: "faq-6",
    question: "How can Techlearns help me get a job or advance my career?",
    answer:
      "Techlearns features 1-on-1 AI Career Coaching, real-time code reviews, verified Skill Passports recognized by 500+ tech employers, dedicated job assistance, and an exclusive referral network to connect you directly with hiring engineering managers.",
  },
];

/**
 * Working Professional FAQs Accordion Section:
 * Light-theme minimal horizontal divider list with centered heading
 * and circular + / × toggle buttons on the right.
 */
export function ProfessionalFaqSection({
  items = FAQS,
  description = "Everything you need to know about SkillOS courses, verified certificates, and career tracks.",
}: {
  items?: FAQItem[];
  description?: string;
} = {}) {
  const [openIds, setOpenIds] = useState<string[]>(items[0] ? [items[0].id] : []);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <section aria-label="Frequently Asked Questions" className="space-y-8 pt-4">
      {/* Centered Header */}
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <div className="inline-flex items-center gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-[#0D0F12] sm:text-[32px] sm:leading-tight">
            Frequently Asked{" "}
            <span className="relative inline-block">
              Questions
              <svg
                viewBox="0 0 120 12"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full -rotate-2 text-orange-500"
              >
                <path
                  d="M2 10C38 3.5 82 2 118 6.5"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-500">
          {description}
        </p>
      </div>

      {/* Minimal Divider Accordion */}
      <div className="w-full divide-y divide-slate-200 border-y border-slate-200">
        {items.map((faq) => {
          const isOpen = openIds.includes(faq.id);

          return (
            <div key={faq.id} className="transition-colors hover:bg-slate-50/50">
              <button
                type="button"
                onClick={() => toggleItem(faq.id)}
                className="group flex w-full cursor-pointer items-center justify-between gap-6 py-5 text-left sm:py-6"
                aria-expanded={isOpen}
              >
                <span
                  className={`text-[15px] font-semibold transition-colors sm:text-base ${
                    isOpen
                      ? "text-[#3546CA]"
                      : "text-[#0D0F12] group-hover:text-[#3546CA]"
                  }`}
                >
                  {faq.question}
                </span>

                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                    isOpen
                      ? "border-[#3546CA] bg-transparent text-[#3546CA]"
                      : "border-slate-200 bg-transparent text-slate-500 group-hover:border-[#3546CA]/50 group-hover:text-[#3546CA]"
                  }`}
                >
                  <Plus
                    className={`size-4 transition-transform duration-200 ${
                      isOpen ? "rotate-45" : "rotate-0"
                    }`}
                    strokeWidth={1.75}
                  />
                </span>
              </button>

              <div
                className={`grid transition-all duration-300 ease-out ${
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="pb-6 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {faq.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
