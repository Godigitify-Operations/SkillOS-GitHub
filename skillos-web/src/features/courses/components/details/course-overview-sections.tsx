"use client";

import { useState, type ComponentType } from "react";
import Image from "next/image";
import {
  BarChart2,
  Brain,
  Check,
  Code2,
  Cpu,
  FileText,
  GitBranch,
  Headphones,
  LayoutGrid,
  LineChart,
  Network,
  Settings,
} from "lucide-react";
import { FaAws, FaJava } from "react-icons/fa6";
import { RiOpenaiFill } from "react-icons/ri";
import {
  SiAngular,
  SiAnthropic,
  SiApacheairflow,
  SiApachekafka,
  SiApachespark,
  SiClaude,
  SiCplusplus,
  SiCrewai,
  SiDatabricks,
  SiDjango,
  SiDocker,
  SiDotnet,
  SiDrizzle,
  SiDuckdb,
  SiElasticsearch,
  SiElixir,
  SiExpress,
  SiFastapi,
  SiFirebase,
  SiFlask,
  SiGit,
  SiGithub,
  SiGo,
  SiGooglecloud,
  SiGooglegemini,
  SiGrafana,
  SiGraphql,
  SiHuggingface,
  SiJavascript,
  SiJupyter,
  SiKotlin,
  SiKubernetes,
  SiLangchain,
  SiLanggraph,
  SiLinux,
  SiModelcontextprotocol,
  SiMongodb,
  SiMysql,
  SiNestjs,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiNumpy,
  SiOllama,
  SiPandas,
  SiPhp,
  SiPostgresql,
  SiPrisma,
  SiPrometheus,
  SiPydantic,
  SiPytest,
  SiPython,
  SiPytorch,
  SiQdrant,
  SiRabbitmq,
  SiReact,
  SiRedis,
  SiRuby,
  SiRust,
  SiScala,
  SiScikitlearn,
  SiSnowflake,
  SiSocketdotio,
  SiSpring,
  SiStreamlit,
  SiSupabase,
  SiSwift,
  SiTailwindcss,
  SiTensorflow,
  SiTerraform,
  SiTrpc,
  SiTypescript,
  SiVercel,
  SiVite,
  SiVuedotjs,
} from "react-icons/si";
import { VscAzure } from "react-icons/vsc";
import type {
  CareerOutcomeDto,
  CourseHighlightDto,
  ModuleDto,
  ProjectDto,
} from "@/services/courses-api";

type IconComponent = ComponentType<{ className?: string }>;

const TECH_STACK_ENTRIES: ReadonlyArray<{
  aliases: readonly string[];
  icon: IconComponent;
  colorClass: string;
}> = [
  { aliases: ["python"], icon: SiPython, colorClass: "text-[#3776AB]" },
  { aliases: ["next.js", "nextjs", "next"], icon: SiNextdotjs, colorClass: "text-foreground" },
  { aliases: ["node.js", "nodejs", "node"], icon: SiNodedotjs, colorClass: "text-[#339933]" },
  { aliases: ["vue", "vuejs", "vue.js"], icon: SiVuedotjs, colorClass: "text-[#4FC08D]" },
  { aliases: ["react"], icon: SiReact, colorClass: "text-[#0891B2]" },
  { aliases: ["angular"], icon: SiAngular, colorClass: "text-[#DD0031]" },
  { aliases: ["vite"], icon: SiVite, colorClass: "text-[#646CFF]" },
  { aliases: ["tailwind", "tailwindcss"], icon: SiTailwindcss, colorClass: "text-[#06B6D4]" },
  { aliases: ["typescript", "ts"], icon: SiTypescript, colorClass: "text-[#3178C6]" },
  { aliases: ["javascript", "js"], icon: SiJavascript, colorClass: "text-[#EAB308]" },
  { aliases: ["fastapi"], icon: SiFastapi, colorClass: "text-[#009688]" },
  { aliases: ["django"], icon: SiDjango, colorClass: "text-[#092E20]" },
  { aliases: ["flask"], icon: SiFlask, colorClass: "text-foreground" },
  { aliases: ["express"], icon: SiExpress, colorClass: "text-foreground" },
  { aliases: ["nestjs", "nest"], icon: SiNestjs, colorClass: "text-[#E0234E]" },
  { aliases: ["spring", "spring boot"], icon: SiSpring, colorClass: "text-[#6DB33F]" },
  { aliases: [".net", "dotnet", "asp.net", "c#"], icon: SiDotnet, colorClass: "text-[#512BD4]" },
  { aliases: ["java"], icon: FaJava, colorClass: "text-[#EA2D2E]" },
  { aliases: ["golang", "go"], icon: SiGo, colorClass: "text-[#00ADD8]" },
  { aliases: ["rust"], icon: SiRust, colorClass: "text-foreground" },
  { aliases: ["c++", "cpp"], icon: SiCplusplus, colorClass: "text-[#00599C]" },
  { aliases: ["kotlin"], icon: SiKotlin, colorClass: "text-[#7F52FF]" },
  { aliases: ["swift"], icon: SiSwift, colorClass: "text-[#F05138]" },
  { aliases: ["php"], icon: SiPhp, colorClass: "text-[#777BB4]" },
  { aliases: ["ruby"], icon: SiRuby, colorClass: "text-[#CC342D]" },
  { aliases: ["scala"], icon: SiScala, colorClass: "text-[#DC322F]" },
  { aliases: ["elixir"], icon: SiElixir, colorClass: "text-[#4B275F]" },
  { aliases: ["openai", "gpt", "chatgpt"], icon: RiOpenaiFill, colorClass: "text-foreground" },
  { aliases: ["anthropic"], icon: SiAnthropic, colorClass: "text-foreground" },
  { aliases: ["claude"], icon: SiClaude, colorClass: "text-[#D97757]" },
  { aliases: ["gemini"], icon: SiGooglegemini, colorClass: "text-[#4285F4]" },
  { aliases: ["langgraph"], icon: SiLanggraph, colorClass: "text-[#1C3C3C]" },
  { aliases: ["langchain", "langsmith"], icon: SiLangchain, colorClass: "text-[#1C3C3C]" },
  { aliases: ["crewai"], icon: SiCrewai, colorClass: "text-[#FF5A50]" },
  { aliases: ["qdrant"], icon: SiQdrant, colorClass: "text-[#DC244C]" },
  { aliases: ["duckdb"], icon: SiDuckdb, colorClass: "text-[#CA8A04]" },
  { aliases: ["mcp", "model context protocol"], icon: SiModelcontextprotocol, colorClass: "text-foreground" },
  { aliases: ["hugging face", "huggingface", "transformers"], icon: SiHuggingface, colorClass: "text-[#F59E0B]" },
  { aliases: ["ollama"], icon: SiOllama, colorClass: "text-foreground" },
  { aliases: ["pytorch", "torch"], icon: SiPytorch, colorClass: "text-[#EE4C2C]" },
  { aliases: ["tensorflow"], icon: SiTensorflow, colorClass: "text-[#FF6F00]" },
  { aliases: ["scikit-learn", "sklearn"], icon: SiScikitlearn, colorClass: "text-[#F7931E]" },
  { aliases: ["pandas"], icon: SiPandas, colorClass: "text-[#150458]" },
  { aliases: ["numpy"], icon: SiNumpy, colorClass: "text-[#013243]" },
  { aliases: ["pydantic"], icon: SiPydantic, colorClass: "text-[#E92063]" },
  { aliases: ["pytest"], icon: SiPytest, colorClass: "text-[#0A9EDC]" },
  { aliases: ["streamlit"], icon: SiStreamlit, colorClass: "text-[#FF4B4B]" },
  { aliases: ["jupyter"], icon: SiJupyter, colorClass: "text-[#F37626]" },
  { aliases: ["postgres", "postgresql", "pgvector"], icon: SiPostgresql, colorClass: "text-[#4169E1]" },
  { aliases: ["redis"], icon: SiRedis, colorClass: "text-[#DC382D]" },
  { aliases: ["mongodb", "mongo"], icon: SiMongodb, colorClass: "text-[#47A248]" },
  { aliases: ["mysql"], icon: SiMysql, colorClass: "text-[#4479A1]" },
  { aliases: ["elasticsearch", "elastic"], icon: SiElasticsearch, colorClass: "text-[#005571]" },
  { aliases: ["prisma"], icon: SiPrisma, colorClass: "text-[#2D3748]" },
  { aliases: ["drizzle"], icon: SiDrizzle, colorClass: "text-[#65A30D]" },
  { aliases: ["supabase"], icon: SiSupabase, colorClass: "text-[#3ECF8E]" },
  { aliases: ["firebase"], icon: SiFirebase, colorClass: "text-[#DD2C00]" },
  { aliases: ["graphql"], icon: SiGraphql, colorClass: "text-[#E10098]" },
  { aliases: ["trpc"], icon: SiTrpc, colorClass: "text-[#2596BE]" },
  { aliases: ["socket.io", "socketio"], icon: SiSocketdotio, colorClass: "text-foreground" },
  { aliases: ["docker"], icon: SiDocker, colorClass: "text-[#2496ED]" },
  { aliases: ["kubernetes", "k8s"], icon: SiKubernetes, colorClass: "text-[#326CE5]" },
  { aliases: ["terraform"], icon: SiTerraform, colorClass: "text-[#7B42BC]" },
  { aliases: ["aws", "amazon web services"], icon: FaAws, colorClass: "text-[#FF9900]" },
  { aliases: ["azure"], icon: VscAzure, colorClass: "text-[#0078D4]" },
  { aliases: ["gcp", "google cloud"], icon: SiGooglecloud, colorClass: "text-[#4285F4]" },
  { aliases: ["vercel"], icon: SiVercel, colorClass: "text-foreground" },
  { aliases: ["nginx"], icon: SiNginx, colorClass: "text-[#009639]" },
  { aliases: ["kafka"], icon: SiApachekafka, colorClass: "text-foreground" },
  { aliases: ["rabbitmq"], icon: SiRabbitmq, colorClass: "text-[#FF6600]" },
  { aliases: ["spark"], icon: SiApachespark, colorClass: "text-[#E25A1C]" },
  { aliases: ["airflow"], icon: SiApacheairflow, colorClass: "text-[#017CEE]" },
  { aliases: ["snowflake"], icon: SiSnowflake, colorClass: "text-[#29B5E8]" },
  { aliases: ["databricks"], icon: SiDatabricks, colorClass: "text-[#FF3621]" },
  { aliases: ["prometheus"], icon: SiPrometheus, colorClass: "text-[#E6522C]" },
  { aliases: ["grafana"], icon: SiGrafana, colorClass: "text-[#F46800]" },
  { aliases: ["github"], icon: SiGithub, colorClass: "text-foreground" },
  { aliases: ["git"], icon: SiGit, colorClass: "text-[#F05032]" },
  { aliases: ["linux"], icon: SiLinux, colorClass: "text-foreground" },
];

function hasTokenMatch(normalized: string, alias: string): boolean {
  if (normalized === alias) return true;
  if (alias.length <= 3) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(normalized);
  }
  return normalized.includes(alias);
}

function resolveTechStackIcon(tool: string): {
  Icon: IconComponent;
  colorClass: string;
} {
  const normalized = tool.trim().toLowerCase();

  for (const entry of TECH_STACK_ENTRIES) {
    if (entry.aliases.some((alias) => hasTokenMatch(normalized, alias))) {
      return { Icon: entry.icon, colorClass: entry.colorClass };
    }
  }

  return { Icon: Code2, colorClass: "text-brand" };
}

function TechStackChip({ tool }: { tool: string }) {
  const { Icon, colorClass } = resolveTechStackIcon(tool);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-semibold text-ink-secondary">
      <Icon aria-hidden="true" className={`size-3.5 shrink-0 ${colorClass}`} />
      <span>{tool}</span>
    </span>
  );
}

const CAREER_OUTCOME_STYLES = [
  { Icon: Brain, badgeClass: "bg-brand-soft text-brand" },
  { Icon: Cpu, badgeClass: "bg-tint-lavender text-brand-deep" },
  { Icon: Settings, badgeClass: "bg-status-warning-soft text-brand-accent" },
  { Icon: LineChart, badgeClass: "bg-brand-soft-20 text-brand" },
  { Icon: GitBranch, badgeClass: "bg-status-success-soft text-status-success" },
] as const;

const PROJECT_CARD_STYLES = [
  { Icon: FileText, badgeClass: "bg-brand-soft text-brand" },
  { Icon: Headphones, badgeClass: "bg-tint-lavender text-brand-deep" },
  { Icon: BarChart2, badgeClass: "bg-status-success-soft text-status-success" },
  { Icon: Network, badgeClass: "bg-status-warning-soft text-brand-accent" },
] as const;

export function CourseWhatYouWillLearn({
  highlights,
}: {
  highlights: CourseHighlightDto[];
}) {
  if (highlights.length === 0) return null;

  return (
    <section id="overview" className="scroll-mt-40">
      <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-[20px]">
        What you&apos;ll learn
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {highlights.map((item) => (
          <div
            key={item.id}
            className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-card p-4 shadow-2xs transition-colors hover:border-brand-soft-50"
          >
            {item.iconUrl ? (
              <Image
                src={item.iconUrl}
                alt=""
                width={16}
                height={16}
                className="mt-0.5 size-4 shrink-0 object-contain"
              />
            ) : (
              <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-foreground">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CourseRelatedTopics({ topics }: { topics: string[] }) {
  if (topics.length === 0) return null;

  return (
    <section aria-label="Topics you'll learn">
      <h2 className="m-0 text-[20px] font-bold tracking-tight text-slate-900">
        Topics you&apos;ll learn
      </h2>

      <div className="mt-3.5 flex flex-wrap gap-2.5">
        {topics.map((topic) => {
          const { Icon, colorClass } = resolveTechStackIcon(topic);
          return (
            <span
              key={topic}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200/90 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-indigo-200 hover:bg-indigo-50/40"
            >
              <Icon className={`size-4 shrink-0 ${colorClass}`} aria-hidden="true" />
              <span>{topic}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
}

export function CoursePromotionalBanner({
  onExploreProjects,
}: {
  onExploreProjects?: () => void;
}) {
  return (
    <section className="rounded-2xl border border-brand-soft-20/80 bg-gradient-to-r from-brand-soft via-card to-tint-lavender/70 p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4 sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-brand shadow-xs">
            <LayoutGrid className="size-6" />
          </div>
          <div>
            <h3 className="font-sans text-base font-bold tracking-tight text-foreground sm:text-lg">
              Build real-world projects with hands-on learning
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
              Go from concepts to a job-ready portfolio with industry-relevant
              projects.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onExploreProjects}
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-light sm:text-[13px] cursor-pointer"
        >
          Explore Projects
        </button>
      </div>
    </section>
  );
}

export function CourseCareerOutcomesSection({
  outcomes,
}: {
  outcomes: CareerOutcomeDto[];
}) {
  if (outcomes.length === 0) return null;

  return (
    <section id="career-outcomes" className="scroll-mt-40">
      <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-[20px]">
        Career outcomes
      </h2>
      <p className="mt-1 text-xs text-slate-500 sm:text-[13px]">
        Skills you&apos;ll gain and the opportunities you can unlock.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        {outcomes.map((outcome, idx) => {
          const style =
            CAREER_OUTCOME_STYLES[idx % CAREER_OUTCOME_STYLES.length] ??
            CAREER_OUTCOME_STYLES[0];
          const RoleIcon = style.Icon;

          return (
            <div
              key={outcome.id}
              title={
                outcome.averageSalary
                  ? `${outcome.roleTitle} (${outcome.averageSalary})`
                  : outcome.roleTitle
              }
              className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200/90 bg-card px-3.5 py-2.5 shadow-2xs transition-colors hover:border-brand-soft-50"
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${style.badgeClass}`}
              >
                <RoleIcon className="size-3.5" />
              </span>
              <span className="text-xs font-semibold text-foreground sm:text-[13px]">
                {outcome.roleTitle}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CourseLabsSection({
  modules = [],
  isUniversityCourse = false,
}: {
  modules?: ModuleDto[];
  isUniversityCourse?: boolean;
}) {
  const [showAll, setShowAll] = useState(false);

  const labLessons = modules.flatMap((mod) =>
    mod.lessons
      .filter((lesson) => lesson.lessonType.toLowerCase().includes("lab"))
      .map((lesson) => ({
        ...lesson,
        moduleTitle: mod.title,
      })),
  );

  if (!isUniversityCourse && labLessons.length === 0) return null;

  const visibleLabs = showAll ? labLessons : labLessons.slice(0, 4);
  const hasMore = labLessons.length > 4;

  return (
    <section id="labs" className="scroll-mt-40">
      <div>
        <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-[20px]">
          Lab Exercises &amp; Practicals
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-[13px]">
          Hands-on laboratory practicals aligned with the university syllabus.
        </p>
      </div>

      {labLessons.length > 0 ? (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {visibleLabs.map((lab) => (
              <article
                key={lab.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-card p-4 shadow-2xs transition-colors hover:border-brand-soft-50"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Code2 className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                        Lab {lab.lessonNumber}
                      </span>
                      {lab.durationFormatted && (
                        <span className="text-[11px] font-medium text-slate-500">
                          {lab.durationFormatted}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-foreground">
                      {lab.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lab.moduleTitle}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {hasMore && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-brand transition-colors hover:border-brand hover:bg-brand-soft/40 cursor-pointer"
              >
                {showAll
                  ? "Show Less"
                  : `See More (${labLessons.length - 4} more labs)`}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Lab Exercises &amp; Practicals
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Laboratory practicals and experiments for this syllabus course will appear here.
          </p>
        </div>
      )}
    </section>
  );
}

export function CourseProjectsSection({
  projects,
  isUniversityCourse = false,
}: {
  projects: ProjectDto[];
  isUniversityCourse?: boolean;
}) {
  if (!isUniversityCourse && projects.length === 0) return null;

  return (
    <section id="projects" className="scroll-mt-40">
      <div>
        <h2 className="font-sans text-lg font-bold tracking-tight text-foreground sm:text-[20px]">
          Projects you&apos;ll build
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-[13px]">
          Apply your learning by building real-world, portfolio-ready
          projects.
        </p>
      </div>

      {projects.length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {projects.map((project, idx) => {
          const style =
            PROJECT_CARD_STYLES[idx % PROJECT_CARD_STYLES.length] ??
            PROJECT_CARD_STYLES[0];
          const ProjectIcon = style.Icon;

          return (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-card p-4 shadow-2xs transition-colors hover:border-brand-soft-50"
            >
              <div className="flex items-start gap-3.5">
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${style.badgeClass}`}
                >
                  {project.iconUrl ? (
                    <Image
                      src={project.iconUrl}
                      alt=""
                      width={18}
                      height={18}
                      className="size-4.5 object-contain"
                    />
                  ) : (
                    <ProjectIcon className="size-4" />
                  )}
                </span>

                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-foreground">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {project.description}
                  </p>
                </div>
              </div>

              {project.toolsUsed.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                  {project.toolsUsed.map((tool) => (
                    <TechStackChip key={tool} tool={tool} />
                  ))}
                </div>
              )}
            </article>
          );
        })}
        </div>
      )}

      {isUniversityCourse && projects.length === 0 && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Course Projects
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Project assignments for this syllabus course will appear here.
          </p>
        </div>
      )}
    </section>
  );
}

