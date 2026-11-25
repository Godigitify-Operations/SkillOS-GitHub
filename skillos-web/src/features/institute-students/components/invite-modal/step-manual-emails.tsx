"use client";

import { useState, useMemo, type KeyboardEvent } from "react";
import { CheckCircle2, Info, Plus, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  InstituteStudentTableRowDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";

interface Props {
  onStudentsEntered: (students: StudentInviteItemDto[]) => void;
  onNext: () => void;
  onBack: () => void;
  existingStudents?: InstituteStudentTableRowDto[];
}

export function StepManualEmails({
  onStudentsEntered,
  onNext,
  onBack,
  existingStudents = [],
}: Props) {
  const [students, setStudents] = useState<StudentInviteItemDto[]>([]);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [error, setError] = useState<string | null>(null);

  const normalizedTypedEmail = email.trim().toLowerCase();

  // Detect in real-time if typed email already belongs to an active enrolled student in this institution
  const alreadyEnrolledStudent = useMemo(() => {
    if (!normalizedTypedEmail || !normalizedTypedEmail.includes("@")) {
      return null;
    }
    return existingStudents.find(
      (s) =>
        s.email.toLowerCase() === normalizedTypedEmail &&
        s.status.toLowerCase() === "enrolled"
    );
  }, [normalizedTypedEmail, existingStudents]);

  // Detect if typed email already has a pending invitation
  const pendingInvitationStudent = useMemo(() => {
    if (!normalizedTypedEmail || !normalizedTypedEmail.includes("@")) {
      return null;
    }
    return existingStudents.find(
      (s) =>
        s.email.toLowerCase() === normalizedTypedEmail &&
        s.status.toLowerCase() === "invited"
    );
  }, [normalizedTypedEmail, existingStudents]);

  const handleAddStudent = () => {
    setError(null);
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = fullName.trim();
    const trimmedRoll = rollNumber.trim();

    if (!trimmedEmail) {
      setError("Email address is required.");
      return;
    }

    if (!trimmedEmail.includes("@") || !trimmedEmail.includes(".")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (alreadyEnrolledStudent) {
      setError(
        `${alreadyEnrolledStudent.fullName || trimmedEmail} is already an enrolled student in this institution (${alreadyEnrolledStudent.cohortName || "General Pool"}). You do not need to re-invite them.`
      );
      return;
    }

    if (students.some((s) => s.email.toLowerCase() === trimmedEmail)) {
      setError("This email has already been added to the invite list.");
      return;
    }

    const newStudent: StudentInviteItemDto = {
      email: trimmedEmail,
      fullName: trimmedName || undefined,
      rollNumber: trimmedRoll || undefined,
    };

    const updated = [...students, newStudent];
    setStudents(updated);
    onStudentsEntered(updated);

    // Reset inputs
    setFullName("");
    setEmail("");
    setRollNumber("");
  };

  const handleRemoveStudent = (indexToRemove: number) => {
    const updated = students.filter((_, idx) => idx !== indexToRemove);
    setStudents(updated);
    onStudentsEntered(updated);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddStudent();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-1 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Add Students Manually
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Enter student details including name, email, and roll number to dispatch invitations.
        </p>
      </div>

      {/* Input Form Card - Each field on its own separate line */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 shadow-2xs">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Full Name
            </label>
            <Input
              type="text"
              placeholder="e.g. Jane Doe"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setError(null);
              }}
              onKeyDown={handleKeyDown}
              className="h-10 rounded-xl border-slate-200 bg-white text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Email <span className="text-rose-500">*</span>
            </label>
            <Input
              type="email"
              placeholder="e.g. jane@uni.edu"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              onKeyDown={handleKeyDown}
              className="h-10 rounded-xl border-slate-200 bg-white text-xs sm:text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Roll Number
            </label>
            <Input
              type="text"
              placeholder="e.g. CS-2024-001"
              value={rollNumber}
              onChange={(e) => {
                setRollNumber(e.target.value);
                setError(null);
              }}
              onKeyDown={handleKeyDown}
              className="h-10 rounded-xl border-slate-200 bg-white text-xs sm:text-sm font-mono"
            />
          </div>
        </div>

        {/* Real-time already-enrolled user friendly banner */}
        {alreadyEnrolledStudent && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/90 p-3 text-xs text-blue-900 animate-in fade-in">
            <Info className="size-4 text-blue-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">
                {alreadyEnrolledStudent.fullName || alreadyEnrolledStudent.email} is already enrolled
              </span>
              <span className="text-blue-700">
                This student already has an active account in your institution ({alreadyEnrolledStudent.cohortName || "General Pool"}). They can directly sign in to their student dashboard.
              </span>
            </div>
          </div>
        )}

        {/* Real-time pending invitation notice */}
        {!alreadyEnrolledStudent && pendingInvitationStudent && (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3 text-xs text-amber-900 animate-in fade-in">
            <Info className="size-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">Pending invitation exists</span>
              <span className="text-amber-700">
                An invitation was already dispatched to this email. Adding will re-issue their invitation link.
              </span>
            </div>
          </div>
        )}

        {error && (
          <p className="mt-2.5 text-xs font-medium text-rose-600">{error}</p>
        )}

        <div className="mt-3 flex items-center justify-end">
          <Button
            type="button"
            onClick={handleAddStudent}
            disabled={Boolean(alreadyEnrolledStudent)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
          >
            <Plus className="size-3.5" />
            <span>Add to Invite List</span>
          </Button>
        </div>
      </div>

      {/* Added Students List */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-500">
            Students to Invite ({students.length})
          </span>
          {students.length > 0 && (
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="size-3" />
              <span>{students.length} student{students.length !== 1 ? "s" : ""} added</span>
            </div>
          )}
        </div>

        <div className="flex max-h-[180px] flex-col gap-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2">
          {students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center text-slate-400">
              <UserPlus className="size-6 text-slate-300" />
              <p className="mt-1.5 text-xs text-slate-500">
                No students added yet. Fill in the details above and click &quot;Add to Invite List&quot;.
              </p>
            </div>
          ) : (
            students.map((st, idx) => {
              const initial = (st.fullName || st.email).charAt(0).toUpperCase();
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 transition-colors hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-bold text-brand">
                      {initial}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {st.fullName || st.email.split("@")[0]}
                        </span>
                        {st.rollNumber && (
                          <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 border border-slate-200">
                            {st.rollNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 truncate">{st.email}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveStudent(idx)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Remove student"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="mt-1 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="rounded-xl border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={students.length === 0}
          className="rounded-xl bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          Continue to Review ({students.length})
        </Button>
      </div>
    </div>
  );
}
