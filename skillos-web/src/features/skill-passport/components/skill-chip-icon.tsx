"use client";

import {
  SiAngular,
  SiApachekafka,
  SiApachespark,
  SiC,
  SiCplusplus,
  SiCss,
  SiDart,
  SiDjango,
  SiDocker,
  SiDotnet,
  SiElasticsearch,
  SiExpress,
  SiFastapi,
  SiFirebase,
  SiFlask,
  SiFlutter,
  SiGit,
  SiGo,
  SiGooglecloud,
  SiGraphql,
  SiHtml5,
  SiJavascript,
  SiJetpackcompose,
  SiKotlin,
  SiKubernetes,
  SiLangchain,
  SiLinux,
  SiMongodb,
  SiMysql,
  SiNestjs,
  SiNextdotjs,
  SiNginx,
  SiNodedotjs,
  SiNumpy,
  SiPandas,
  SiPhp,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiPython,
  SiPytorch,
  SiRabbitmq,
  SiReact,
  SiRedis,
  SiRedux,
  SiRuby,
  SiRust,
  SiSass,
  SiScala,
  SiScikitlearn,
  SiSelenium,
  SiSnowflake,
  SiSpringboot,
  SiSqlite,
  SiSvelte,
  SiSwift,
  SiTailwindcss,
  SiTensorflow,
  SiTerraform,
  SiTypescript,
  SiVite,
  SiVuedotjs,
  SiWebpack,
} from "react-icons/si";
import { FaAws, FaDatabase, FaJava } from "react-icons/fa";
import { VscAzure } from "react-icons/vsc";
import {
  Boxes,
  Brain,
  Code2,
  Cpu,
  GitBranch,
  Layers,
  Network,
  ShieldCheck,
  Smartphone,
  Terminal,
  Workflow,
} from "lucide-react";

interface Props {
  name: string;
  iconKey?: string | null;
}

export function SkillChipIcon({ name, iconKey }: Props) {
  const key = (iconKey || name).toLowerCase().trim();

  // Programming Languages
  if (key.includes("python")) return <SiPython className="size-3.5 shrink-0 text-[#3776AB]" />;
  if (key === "java") return <FaJava className="size-3.5 shrink-0 text-[#E76F00]" />;
  if (key === "c++" || key === "cplusplus") return <SiCplusplus className="size-3.5 shrink-0 text-[#00599C]" />;
  if (key === "c#" || key === "csharp") return <Code2 className="size-3.5 shrink-0 text-[#512BD4]" />;
  if (key === "c") return <SiC className="size-3.5 shrink-0 text-[#A8B9CC]" />;
  if (key === "javascript" || key === "js") return <SiJavascript className="size-3.5 shrink-0 text-[#EAB308]" />;
  if (key === "typescript" || key === "ts") return <SiTypescript className="size-3.5 shrink-0 text-[#3178C6]" />;
  if (key === "go" || key === "golang") return <SiGo className="size-3.5 shrink-0 text-[#00ADD8]" />;
  if (key === "rust") return <SiRust className="size-3.5 shrink-0 text-[#000000]" />;
  if (key === "kotlin") return <SiKotlin className="size-3.5 shrink-0 text-[#7F52FF]" />;
  if (key === "swift") return <SiSwift className="size-3.5 shrink-0 text-[#F05138]" />;
  if (key === "ruby") return <SiRuby className="size-3.5 shrink-0 text-[#CC342D]" />;
  if (key === "php") return <SiPhp className="size-3.5 shrink-0 text-[#777BB4]" />;
  if (key === "scala") return <SiScala className="size-3.5 shrink-0 text-[#DC322F]" />;
  if (key === "bash" || key === "shell") return <Terminal className="size-3.5 shrink-0 text-[#334155]" />;

  // Frontend & Web
  if (key === "html" || key === "html5" || key.includes("html")) return <SiHtml5 className="size-3.5 shrink-0 text-[#E34F26]" />;
  if (key === "css" || key === "css3") return <SiCss className="size-3.5 shrink-0 text-[#1572B6]" />;
  if (key === "react native" || key === "rn") return <SiReact className="size-3.5 shrink-0 text-[#61DAFB]" />;
  if (key === "react") return <SiReact className="size-3.5 shrink-0 text-[#61DAFB]" />;
  if (key === "next.js" || key === "nextjs" || key === "nextdotjs") return <SiNextdotjs className="size-3.5 shrink-0 text-[#0F172A]" />;
  if (key === "tailwind css" || key === "tailwindcss") return <SiTailwindcss className="size-3.5 shrink-0 text-[#06B6D4]" />;
  if (key === "angular") return <SiAngular className="size-3.5 shrink-0 text-[#DD0031]" />;
  if (key === "vue.js" || key === "vuejs") return <SiVuedotjs className="size-3.5 shrink-0 text-[#4FC08D]" />;
  if (key === "redux") return <SiRedux className="size-3.5 shrink-0 text-[#764ABC]" />;
  if (key === "vite") return <SiVite className="size-3.5 shrink-0 text-[#646CFF]" />;
  if (key === "svelte") return <SiSvelte className="size-3.5 shrink-0 text-[#FF3E00]" />;
  if (key === "webpack") return <SiWebpack className="size-3.5 shrink-0 text-[#8DD6F9]" />;
  if (key === "sass" || key === "scss") return <SiSass className="size-3.5 shrink-0 text-[#CC6699]" />;

  // Backend & APIs
  if (key === "node.js" || key === "nodejs" || key === "nodedotjs") return <SiNodedotjs className="size-3.5 shrink-0 text-[#339933]" />;
  if (key === "express.js" || key === "express") return <SiExpress className="size-3.5 shrink-0 text-[#0F172A]" />;
  if (key === "spring boot" || key === "springboot") return <SiSpringboot className="size-3.5 shrink-0 text-[#6DB33F]" />;
  if (key === "fastapi") return <SiFastapi className="size-3.5 shrink-0 text-[#009688]" />;
  if (key === "django") return <SiDjango className="size-3.5 shrink-0 text-[#092E20]" />;
  if (key === "flask") return <SiFlask className="size-3.5 shrink-0 text-[#0F172A]" />;
  if (key === ".net" || key === "dotnet" || key === "dotnetwork") return <SiDotnet className="size-3.5 shrink-0 text-[#512BD4]" />;
  if (key === "nestjs") return <SiNestjs className="size-3.5 shrink-0 text-[#E0234E]" />;
  if (key === "graphql") return <SiGraphql className="size-3.5 shrink-0 text-[#E10098]" />;
  if (key === "kafka") return <SiApachekafka className="size-3.5 shrink-0 text-[#231F20]" />;
  if (key === "rabbitmq") return <SiRabbitmq className="size-3.5 shrink-0 text-[#FF6600]" />;
  if (key === "rest" || key.includes("rest api") || key === "grpc" || key === "microservices") {
    return <Workflow className="size-3.5 shrink-0 text-[#4F46E5]" />;
  }

  // Mobile
  if (key === "flutter") return <SiFlutter className="size-3.5 shrink-0 text-[#02569B]" />;
  if (key === "dart") return <SiDart className="size-3.5 shrink-0 text-[#0175C2]" />;
  if (key === "jetpack compose" || key === "android" || key === "android sdk") {
    return <SiJetpackcompose className="size-3.5 shrink-0 text-[#4285F4]" />;
  }
  if (key === "swiftui") return <SiSwift className="size-3.5 shrink-0 text-[#F05138]" />;
  if (key.includes("mobile")) return <Smartphone className="size-3.5 shrink-0 text-[#2563EB]" />;

  // Data & Databases
  if (key === "mysql") return <SiMysql className="size-3.5 shrink-0 text-[#4479A1]" />;
  if (key === "postgresql" || key === "postgres") return <SiPostgresql className="size-3.5 shrink-0 text-[#336791]" />;
  if (key === "mongodb") return <SiMongodb className="size-3.5 shrink-0 text-[#47A248]" />;
  if (key === "redis") return <SiRedis className="size-3.5 shrink-0 text-[#DC382D]" />;
  if (key === "sqlite") return <SiSqlite className="size-3.5 shrink-0 text-[#003B57]" />;
  if (key === "elasticsearch") return <SiElasticsearch className="size-3.5 shrink-0 text-[#005571]" />;
  if (key === "apache spark" || key === "spark") return <SiApachespark className="size-3.5 shrink-0 text-[#E25A1C]" />;
  if (key === "snowflake") return <SiSnowflake className="size-3.5 shrink-0 text-[#29B5E8]" />;
  if (key === "prisma") return <SiPrisma className="size-3.5 shrink-0 text-[#2D3748]" />;
  if (key === "sql" || key === "dbms") return <FaDatabase className="size-3.5 shrink-0 text-[#4F46E5]" />;

  // AI & Data Science
  if (key === "pytorch") return <SiPytorch className="size-3.5 shrink-0 text-[#EE4C2C]" />;
  if (key === "tensorflow") return <SiTensorflow className="size-3.5 shrink-0 text-[#FF6F00]" />;
  if (key === "scikit-learn" || key === "scikitlearn") return <SiScikitlearn className="size-3.5 shrink-0 text-[#F7931E]" />;
  if (key === "pandas") return <SiPandas className="size-3.5 shrink-0 text-[#150458]" />;
  if (key === "numpy") return <SiNumpy className="size-3.5 shrink-0 text-[#013243]" />;
  if (key === "langchain") return <SiLangchain className="size-3.5 shrink-0 text-[#1C3C3C]" />;
  if (key === "ml" || key === "dl" || key === "genai" || key === "nlp" || key === "cv" || key.includes("learning") || key.includes("ai")) {
    return <Brain className="size-3.5 shrink-0 text-[#7C3AED]" />;
  }

  // DevOps, Cloud & Tools
  if (key === "git") return <SiGit className="size-3.5 shrink-0 text-[#F05032]" />;
  if (key === "docker") return <SiDocker className="size-3.5 shrink-0 text-[#2496ED]" />;
  if (key === "aws") return <FaAws className="size-3.5 shrink-0 text-[#FF9900]" />;
  if (key === "firebase") return <SiFirebase className="size-3.5 shrink-0 text-[#FFCA28]" />;
  if (key === "azure") return <VscAzure className="size-3.5 shrink-0 text-[#0078D4]" />;
  if (key === "gcp") return <SiGooglecloud className="size-3.5 shrink-0 text-[#4285F4]" />;
  if (key === "kubernetes") return <SiKubernetes className="size-3.5 shrink-0 text-[#326CE5]" />;
  if (key === "terraform") return <SiTerraform className="size-3.5 shrink-0 text-[#7B42BC]" />;
  if (key === "linux") return <SiLinux className="size-3.5 shrink-0 text-[#FCC624]" />;
  if (key === "nginx") return <SiNginx className="size-3.5 shrink-0 text-[#009639]" />;
  if (key === "selenium") return <SiSelenium className="size-3.5 shrink-0 text-[#43B02A]" />;
  if (key === "postman") return <SiPostman className="size-3.5 shrink-0 text-[#FF6C37]" />;

  // Core CS
  if (key === "dsa") return <GitBranch className="size-3.5 shrink-0 text-[#6366F1]" />;
  if (key.includes("system")) return <Network className="size-3.5 shrink-0 text-[#4F46E5]" />;
  if (key === "os") return <Cpu className="size-3.5 shrink-0 text-[#4F46E5]" />;
  if (key === "cn") return <Network className="size-3.5 shrink-0 text-[#4F46E5]" />;
  if (key === "oop") return <Boxes className="size-3.5 shrink-0 text-[#4F46E5]" />;
  if (key === "security" || key.includes("security")) return <ShieldCheck className="size-3.5 shrink-0 text-[#059669]" />;
  if (key.includes("pattern")) return <Layers className="size-3.5 shrink-0 text-[#4F46E5]" />;

  return <Code2 className="size-3.5 shrink-0 text-[#4F46E5]" />;
}
