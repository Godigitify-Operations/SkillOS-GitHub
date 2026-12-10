import {
  EducationLevel,
  ProgrammeMode,
  ProgrammeStatus,
} from "@/services/types/enums";
import type { StatusTone } from "@/components/shared/status-pill";

export const PROGRAMME_STATUS_OPTIONS: { value: ProgrammeStatus; label: string; tone: StatusTone }[] = [
  { value: ProgrammeStatus.Active, label: "Active", tone: "positive" },
  { value: ProgrammeStatus.Draft, label: "Draft", tone: "neutral" },
  { value: ProgrammeStatus.Archived, label: "Archived", tone: "warning" },
];

export const PROGRAMME_MODE_OPTIONS: { value: ProgrammeMode; label: string }[] = [
  { value: ProgrammeMode.FullTime, label: "Full-Time" },
  { value: ProgrammeMode.PartTime, label: "Part-Time" },
  { value: ProgrammeMode.Online, label: "Online" },
  { value: ProgrammeMode.Hybrid, label: "Hybrid" },
  { value: ProgrammeMode.Distance, label: "Distance" },
];

export const EDUCATION_LEVEL_OPTIONS: { value: EducationLevel; label: string }[] = [
  { value: EducationLevel.UnderGraduate, label: "Undergraduate" },
  { value: EducationLevel.PostGraduate, label: "Postgraduate" },
  { value: EducationLevel.Diploma, label: "Diploma" },
  { value: EducationLevel.Doctoral, label: "Doctoral" },
  { value: EducationLevel.PostDoctoral, label: "Post-Doctoral" },
  { value: EducationLevel.Professional, label: "Professional" },
  { value: EducationLevel.PostMatricSeniorSecondary, label: "Senior Secondary" },
  { value: EducationLevel.PreMatricSecondary, label: "Secondary" },
  { value: EducationLevel.PreMatricPrimary, label: "Primary" },
];

export function getProgrammeStatusMeta(status: ProgrammeStatus) {
  return (
    PROGRAMME_STATUS_OPTIONS.find((o) => o.value === status) ?? {
      value: status,
      label: "Unknown",
      tone: "neutral" as StatusTone,
    }
  );
}

export function getProgrammeModeLabel(mode: ProgrammeMode) {
  return PROGRAMME_MODE_OPTIONS.find((o) => o.value === mode)?.label ?? "—";
}

export function getEducationLevelLabel(level: EducationLevel) {
  return EDUCATION_LEVEL_OPTIONS.find((o) => o.value === level)?.label ?? "—";
}
