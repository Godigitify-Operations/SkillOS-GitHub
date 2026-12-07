import { AccessGate } from "@/components/shared/access-gate";
import { MenuType } from "@/services/types/enums";

export default function AdminCoursesLayout({ children }: { children: React.ReactNode }) {
  return <AccessGate menu={MenuType.InstituteCourses}>{children}</AccessGate>;
}
