"use client";

import { cn } from "@/lib/utils";
import type { RecentActivity, ActivityType } from "../types/code-studio";

interface Props {
  activities: RecentActivity[];
  className?: string;
}

/**
 * Exact main vector icons extracted directly from Figma Frame #452:1252:
 * - Graded: ic:round-verified (#452:1687)
 * - Submitted: f7:doc-checkmark-fill (#452:1702)
 * - Assigned: fluent:document-add-20-filled (#452:1717)
 * - Team: fluent:person-add-32-filled (#452:1732)
 *
 * ONLY the pure icon vector paths are rendered.
 * The outer background circles are rendered exclusively via CSS.
 */
function ActivityMainIcon({ type }: { type: ActivityType }) {
  switch (type) {
    case "graded":
      return (
        /* ic:round-verified from Figma node #452:1687 */
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="size-[18px] shrink-0"
        >
          <path
            d="M17.25 9L15.42 6.9075L15.675 4.14L12.9675 3.525L11.55 1.125L9 2.22L6.45 1.125L5.0325 3.5175L2.325 4.125L2.58 6.9L0.75 9L2.58 11.0925L2.325 13.8675L5.0325 14.4825L6.45 16.875L9 15.7725L11.55 16.8675L12.9675 14.475L15.675 13.86L15.42 11.0925L17.25 9ZM7.035 12.0075L5.25 10.2075C5.18047 10.1381 5.12531 10.0557 5.08768 9.96497C5.05004 9.87424 5.03067 9.77698 5.03067 9.67875C5.03067 9.58052 5.05004 9.48326 5.08768 9.39253C5.12531 9.3018 5.18047 9.21939 5.25 9.15L5.3025 9.0975C5.595 8.805 6.075 8.805 6.3675 9.0975L7.575 10.3125L11.4375 6.4425C11.73 6.15 12.21 6.15 12.5025 6.4425L12.555 6.495C12.8475 6.7875 12.8475 7.26 12.555 7.5525L8.115 12.0075C7.8075 12.3 7.335 12.3 7.035 12.0075Z"
            fill="#059669"
          />
        </svg>
      );

    case "submitted":
      return (
        /* f7:doc-checkmark-fill from Figma node #452:1702 */
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="size-[18px] shrink-0"
        >
          <path
            d="M8.49272 0.923828V6.45336C8.49272 7.41765 8.94464 7.87729 9.90893 7.87729H15.3633V14.7176C15.3633 16.2846 14.5873 17.0756 13.0278 17.0756H5.02739C3.47522 17.0756 2.69189 16.2923 2.69189 14.7176V3.28922C2.69189 1.72226 3.47522 0.923828 5.02707 0.923828H8.49272ZM12.4026 9.57251C12.3429 9.51278 12.272 9.46541 12.194 9.43309C12.116 9.40076 12.0324 9.38413 11.9479 9.38413C11.8635 9.38413 11.7799 9.40076 11.7018 9.43309C11.6238 9.46541 11.5529 9.51278 11.4933 9.57251L8.03564 13.0304L7.55993 13.446L7.12664 13.0304L5.91872 11.8228C5.79747 11.7057 5.63508 11.6409 5.46653 11.6424C5.29797 11.6439 5.13674 11.7115 5.01755 11.8307C4.89836 11.9498 4.83075 12.1111 4.82928 12.2796C4.82782 12.4482 4.89261 12.6106 5.00972 12.7318L7.12664 14.8488C7.2472 14.9693 7.41068 15.037 7.58114 15.037C7.75161 15.037 7.91509 14.9693 8.03564 14.8488L12.4026 10.4815C12.5231 10.361 12.5908 10.1975 12.5908 10.027C12.5908 9.85654 12.5231 9.69306 12.4026 9.57251ZM9.51711 1.00644C9.83372 1.05947 10.15 1.27804 10.4965 1.63965L14.6551 5.86579C15.009 6.23479 15.2273 6.53629 15.2803 6.84519H9.93175C9.66014 6.84519 9.51711 6.70954 9.51711 6.43826V1.00644Z"
            fill="#2563EB"
          />
        </svg>
      );

    case "assigned":
      return (
        /* fluent:document-add-20-filled from Figma node #452:1717 */
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="size-[18px] shrink-0"
        >
          <path
            d="M8.9999 1.80078V5.85078C8.9999 6.20882 9.14213 6.5522 9.39531 6.80538C9.64848 7.05855 9.99186 7.20078 10.3499 7.20078H14.3999V14.8508C14.3999 15.2088 14.2577 15.5522 14.0045 15.8054C13.7513 16.0585 13.4079 16.2008 13.0499 16.2008H8.7686C9.44079 15.3868 9.83514 14.3792 9.89406 13.3252C9.95298 12.2712 9.6734 11.2259 9.09613 10.3421C8.51886 9.45824 7.67415 8.7821 6.68534 8.41239C5.69654 8.04268 4.61543 7.99877 3.5999 8.28708V3.15078C3.5999 2.79274 3.74213 2.44936 3.99531 2.19619C4.24848 1.94301 4.59186 1.80078 4.9499 1.80078H8.9999ZM9.8999 2.02578V5.85078C9.8999 5.97013 9.94731 6.08459 10.0317 6.16898C10.1161 6.25337 10.2306 6.30078 10.3499 6.30078H14.1749L9.8999 2.02578ZM8.9999 13.0508C8.9999 14.1249 8.57321 15.155 7.81368 15.9146C7.05416 16.6741 6.02403 17.1008 4.9499 17.1008C3.87578 17.1008 2.84564 16.6741 2.08612 15.9146C1.3266 15.155 0.899902 14.1249 0.899902 13.0508C0.899902 11.9767 1.3266 10.9465 2.08612 10.187C2.84564 9.42748 3.87578 9.00078 4.9499 9.00078C6.02403 9.00078 7.05416 9.42748 7.81368 10.187C8.57321 10.9465 8.9999 11.9767 8.9999 13.0508ZM5.3999 11.2508C5.3999 11.1314 5.35249 11.017 5.2681 10.9326C5.18371 10.8482 5.06925 10.8008 4.9499 10.8008C4.83055 10.8008 4.7161 10.8482 4.6317 10.9326C4.54731 11.017 4.4999 11.1314 4.4999 11.2508V12.6008H3.1499C3.03055 12.6008 2.9161 12.6482 2.8317 12.7326C2.74731 12.817 2.6999 12.9314 2.6999 13.0508C2.6999 13.1701 2.74731 13.2846 2.8317 13.369C2.9161 13.4534 3.03055 13.5008 3.1499 13.5008H4.4999V14.8508C4.4999 14.9701 4.54731 15.0846 4.6317 15.169C4.7161 15.2534 4.83055 15.3008 4.9499 15.3008C5.06925 15.3008 5.18371 15.2534 5.2681 15.169C5.35249 15.0846 5.3999 14.9701 5.3999 14.8508V13.5008H6.7499C6.86925 13.5008 6.98371 13.4534 7.0681 13.369C7.15249 13.2846 7.1999 13.1701 7.1999 13.0508C7.1999 12.9314 7.15249 12.817 7.0681 12.7326C6.98371 12.6482 6.86925 12.6008 6.7499 12.6008H5.3999V11.2508Z"
            fill="#2563EB"
          />
        </svg>
      );

    case "team":
      return (
        /* fluent:person-add-32-filled from Figma node #452:1732 */
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="size-[18px] shrink-0"
        >
          <path
            d="M9 9C10.0443 9 11.0458 8.58516 11.7842 7.84673C12.5227 7.10831 12.9375 6.10679 12.9375 5.0625C12.9375 4.01821 12.5227 3.01669 11.7842 2.27827C11.0458 1.53984 10.0443 1.125 9 1.125C7.95571 1.125 6.95419 1.53984 6.21577 2.27827C5.47734 3.01669 5.0625 4.01821 5.0625 5.0625C5.0625 6.10679 5.47734 7.10831 6.21577 7.84673C6.95419 8.58516 7.95571 9 9 9ZM4.21875 10.125C3.69661 10.125 3.19585 10.3324 2.82663 10.7016C2.45742 11.0708 2.25 11.5716 2.25 12.0938V12.375C2.25 13.7211 3.10669 14.8596 4.32281 15.6336C5.54569 16.4121 7.20113 16.875 9 16.875C9.234 16.875 9.465 16.8673 9.693 16.8519C9.20596 16.3806 8.81888 15.816 8.55485 15.1918C8.29082 14.5675 8.15525 13.8965 8.15625 13.2188C8.15625 12.0538 8.55 10.98 9.2115 10.125H4.21875ZM13.2188 17.4375C13.7728 17.4375 14.3214 17.3284 14.8332 17.1164C15.345 16.9044 15.8101 16.5936 16.2019 16.2019C16.5936 15.8101 16.9044 15.345 17.1164 14.8332C17.3284 14.3214 17.4375 13.7728 17.4375 13.2188C17.4375 12.6647 17.3284 12.1161 17.1164 11.6043C16.9044 11.0925 16.5936 10.6274 16.2019 10.2356C15.8101 9.8439 15.345 9.53314 14.8332 9.32113C14.3214 9.10912 13.7728 9 13.2188 9C12.0999 9 11.0268 9.44447 10.2356 10.2356C9.44447 11.0268 9 12.0999 9 13.2188C9 14.3376 9.44447 15.4107 10.2356 16.2019C11.0268 16.993 12.0999 17.4375 13.2188 17.4375ZM13.7812 10.5469V12.6562H15.8906C16.0025 12.6562 16.1098 12.7007 16.1889 12.7798C16.2681 12.8589 16.3125 12.9662 16.3125 13.0781C16.3125 13.19 16.2681 13.2973 16.1889 13.3764C16.1098 13.4556 16.0025 13.5 15.8906 13.5H13.7812V15.6094C13.7812 15.7213 13.7368 15.8286 13.6577 15.9077C13.5786 15.9868 13.4713 16.0312 13.3594 16.0312C13.2475 16.0312 13.1402 15.9868 13.0611 15.9077C12.9819 15.8286 12.9375 15.7213 12.9375 15.6094V13.5H10.8281C10.7162 13.5 10.6089 13.4556 10.5298 13.3764C10.4507 13.2973 10.4062 13.19 10.4062 13.0781C10.4062 12.9662 10.4507 12.8589 10.5298 12.7798C10.6089 12.7007 10.7162 12.6562 10.8281 12.6562H12.9375V10.5469C12.9375 10.435 12.9819 10.3277 13.0611 10.2486C13.1402 10.1694 13.2475 10.125 13.3594 10.125C13.4713 10.125 13.5786 10.1694 13.6577 10.2486C13.7368 10.3277 13.7812 10.435 13.7812 10.5469Z"
            fill="#9333EA"
          />
        </svg>
      );
  }
}

/**
 * Exact CSS background and border styling for the outer circle container
 * matching Figma nodes #452:1686, #452:1701, #452:1716, #452:1731
 */
function getCircleBadgeClasses(type: ActivityType): string {
  switch (type) {
    case "graded":
      return "bg-[#CFFCE7] border border-[#9EEFC6]";
    case "submitted":
      return "bg-[#EFF6FF] border border-[#DBEAFE]";
    case "assigned":
      return "bg-[#EFF6FF] border border-[#DBEAFE]";
    case "team":
      return "bg-[#FAF5FF] border border-[#F3E8FF]";
  }
}

/**
 * Exact timeline indicator dot color from Figma:
 * - Graded: #10B981
 * - Submitted / Assigned: #3B82F6
 * - Team: #A855F7
 */
function getDotColor(type: ActivityType): string {
  switch (type) {
    case "graded":
      return "bg-[#10B981]";
    case "submitted":
      return "bg-[#3B82F6]";
    case "assigned":
      return "bg-[#3B82F6]";
    case "team":
      return "bg-[#A855F7]";
  }
}

/**
 * Recent Activity Card matching Figma Frame #452:1252 & Node #452:1677 Exact:
 * - Pure main icon without baked-in background circles
 * - Outer background circles styled via CSS:
 *     - Graded: bg-[#CFFCE7] border-[#9EEFC6]
 *     - Submitted / Assigned: bg-[#EFF6FF] border-[#DBEAFE]
 *     - Team: bg-[#FAF5FF] border-[#F3E8FF]
 * - Continuous vertical timeline connecting all 4 items
 * - Parallel bottom alignment: stretches fully to align flush with My Performance
 * - Optimized 4-column span layout
 */
export function RecentActivityCard({ activities, className }: Props) {
  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 lg:rounded-[16px]",
        className,
      )}
    >
      {/* Header */}
      <h2 className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg">
        Recent Activity
      </h2>

      {/* Timeline Container */}
      {activities.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center">
          <p className="text-xs font-medium text-slate-500">No recent activity.</p>
        </div>
      ) : (
        <div className="relative mt-5 flex flex-1 flex-col justify-between py-1">
          {/* Continuous Connecting Line running through all 4 timeline dots */}
          <div className="absolute left-[3px] top-3 bottom-3 w-[2px] bg-[#E2E8F0]" />

          <div className="flex flex-1 flex-col justify-between gap-5 sm:gap-6">
            {activities.map((act) => (
              <div key={act.id} className="relative flex items-center justify-between gap-2 sm:gap-3">
                {/* Left Column: Timeline Dot + CSS Circle Badge with Pure Icon + Text */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
                  {/* Timeline Dot with 4px white ring */}
                  <span
                    className={cn(
                      "relative z-10 size-2 shrink-0 rounded-full ring-4 ring-white",
                      getDotColor(act.type),
                    )}
                  />

                  {/* CSS Circle Badge containing ONLY the pure main icon */}
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      getCircleBadgeClasses(act.type),
                    )}
                  >
                    <ActivityMainIcon type={act.type} />
                  </div>

                  {/* Title & Subtitle */}
                  <div className="flex flex-col pr-1 min-w-0">
                    <span className="text-xs sm:text-[13px] font-bold leading-snug text-[#0F172A] truncate">
                      {act.title}
                    </span>
                    <span className="text-[11px] sm:text-xs leading-relaxed text-[#64748B] truncate">
                      {act.subtitle}
                    </span>
                  </div>
                </div>

                {/* Right Column: Relative Timestamp */}
                <span className="shrink-0 text-[10.5px] sm:text-xs font-medium text-[#94A3B8]">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
