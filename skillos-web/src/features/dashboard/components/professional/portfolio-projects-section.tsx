"use client";

import Image from "next/image";
import Link from "next/link";
import { CODE_STUDIO_COLLABORATORS_PATH } from "@/lib/routes";
import type { PortfolioProject } from "../../types/professional-dashboard";
import { toast } from "sonner";

interface Props {
  projects: PortfolioProject[];
}

/**
 * Portfolio Projects Section
 * Pixel-accurate to Figma node #959:381:
 * - Header: Purple icon (#959:383), 16px bold title, 10px subtitle, "View All Projects" link (#3749E8)
 * - 3 Cards Grid (min-height 166px, rounded-[11px]):
 *   - Project Cards: #F6EEFF background, #DEE3FA border, centered GitHub white squircle (#959:390, 43×43),
 *     13px bold title, 12px description, white tech pills with #3749E8/40 border & #3749E8 text
 *   - "+ Add New Project" Card: #EFE3FD background, 1px dashed #596BBC border, 16px bold black text
 */
export function PortfolioProjectsSection({ projects }: Props) {
  const handleAddProject = () => {
    toast.info("Add New Project: Connect a GitHub repository or create a portfolio project.");
  };

  // Display at most 2 projects so the 3rd card is always "+ Add New Project" matching Figma #959:381
  const displayProjects = projects.slice(0, 2);

  return (
    <div className="flex flex-col">
      {/* Header matching Figma #959:382 & #959:388 */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative size-[35px] shrink-0">
            <Image
              src="/dashboard/portfolio-icon.svg"
              alt="Portfolio Icon"
              width={35}
              height={35}
              priority
              className="object-contain"
            />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0D1538] leading-tight">
              Portfolio Projects
            </h2>
            <p className="mt-0.5 text-[10px] text-[#5E6789]">
              Showcase your work and get noticed by recruiters.
            </p>
          </div>
        </div>

        <Link
          href={CODE_STUDIO_COLLABORATORS_PATH}
          className="text-[13px] font-semibold text-[#3749E8] hover:underline"
        >
          View All Projects
        </Link>
      </div>

      {/* 3-Cards Grid matching Figma frames #959:389, #959:407, #959:426 */}
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6 items-stretch">
        {displayProjects.map((project) => (
          <div
            key={project.id}
            className="flex flex-col items-center justify-between min-h-[166px] rounded-[11px] border border-[#DEE3FA] bg-[#F6EEFF] p-4 text-center transition-shadow hover:shadow-xs"
          >
            {/* Top GitHub squircle icon #959:390 (43px × 43px) */}
            <div className="relative size-[43px] shrink-0">
              <Image
                src="/dashboard/portfolio-github-icon.svg"
                alt="GitHub"
                width={43}
                height={43}
                className="object-contain"
              />
            </div>

            {/* Title & Description */}
            <div className="my-1.5 flex flex-col items-center">
              <h3 className="text-[13px] font-semibold text-[#0D1538]">
                {project.title}
              </h3>
              <p className="mt-1 text-[12px] text-[#5E6789] leading-snug max-w-[220px]">
                {project.description}
              </p>
            </div>

            {/* Tech stack pills #959:400 */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="flex h-[20px] items-center rounded-full border border-[rgba(55,73,232,0.42)] bg-white px-2.5 text-[9px] text-[#3749E8]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        ))}

        {/* 3rd Card: "+ Add New Project" matching Figma #959:426 */}
        <button
          type="button"
          onClick={handleAddProject}
          className="flex min-h-[166px] h-full flex-col items-center justify-center rounded-[11px] border border-dashed border-[#596BBC] bg-[#EFE3FD] p-4 transition-opacity hover:opacity-85 cursor-pointer"
        >
          <span className="text-base font-semibold text-black">
            + Add New Project
          </span>
        </button>
      </div>
    </div>
  );
}
