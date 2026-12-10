"use client";

import { useState, useRef, type ChangeEvent, type DragEvent } from "react";
import { Download, FileCheck, FileSpreadsheet, HardDrive, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type {
  InstituteStudentTableRowDto,
  StudentInviteItemDto,
} from "@/services/institute-students-api";

interface Props {
  onParsedStudents: (students: StudentInviteItemDto[]) => void;
  onNext: () => void;
  onBack: () => void;
  existingStudents?: InstituteStudentTableRowDto[];
}

export function StepUploadCsv({
  onParsedStudents,
  onNext,
  onBack,
  existingStudents = [],
}: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsedCount, setParsedCount] = useState<number>(0);
  const [alreadyEnrolledInCsvCount, setAlreadyEnrolledInCsvCount] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadTemplate = () => {
    const csvContent =
      "FullName,Email,RollNumber\nJane Doe,jane.doe@university.edu,CS-2024-001\nJohn Smith,john.smith@university.edu,CS-2024-002\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "SkillOS_Student_Invite_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const processFile = (selectedFile: File) => {
    setError(null);
    if (!selectedFile.name.endsWith(".csv")) {
      setError("Please upload a valid .csv file.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File size exceeds 5 MB limit.");
      return;
    }

    setFile(selectedFile);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          setError("CSV file is empty or only contains headers.");
          return;
        }

        // Robust CSV line parser that respects quoted commas (e.g. "Doe, Jane")
        const parseCsvLine = (line: string): string[] => {
          const result: string[] = [];
          let current = "";
          let insideQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' || char === "'") {
              insideQuotes = !insideQuotes;
            } else if (char === "," && !insideQuotes) {
              result.push(current.trim().replace(/^["']|["']$/g, ""));
              current = "";
            } else {
              current += char;
            }
          }
          result.push(current.trim().replace(/^["']|["']$/g, ""));
          return result;
        };

        const rawHeaders = parseCsvLine(lines[0]);
        const headers = rawHeaders.map((h) =>
          h.toLowerCase().trim().replace(/[^a-z0-9_\s-]/g, "")
        );

        // 1. Locate Email column
        const exactEmailIdx = headers.findIndex((h) =>
          ["email", "email address", "email_address", "student email", "student_email", "e-mail"].includes(h)
        );
        const emailIdx = exactEmailIdx !== -1
          ? exactEmailIdx
          : headers.findIndex((h) => h.includes("email") || h.includes("e-mail"));

        if (emailIdx === -1) {
          setError("CSV must contain an 'Email' column (e.g. Email, Email Address).");
          return;
        }

        // 2. Locate Name column (or First Name + Last Name)
        const exactNameIdx = headers.findIndex((h) =>
          ["fullname", "full name", "full_name", "student name", "student_name", "name"].includes(h)
        );
        const nameIdx = exactNameIdx !== -1
          ? exactNameIdx
          : headers.findIndex(
            (h) => (h.includes("name") || h.includes("full")) &&
              !h.includes("dept") && !h.includes("batch") && !h.includes("course") && !h.includes("parent")
          );

        const firstNameIdx = headers.findIndex((h) =>
          ["firstname", "first name", "first_name", "fname"].includes(h)
        );
        const lastNameIdx = headers.findIndex((h) =>
          ["lastname", "last name", "last_name", "lname", "surname"].includes(h)
        );

        // 3. Locate Roll Number column
        const exactRollIdx = headers.findIndex((h) =>
          [
            "rollnumber", "roll number", "roll_number", "roll no", "roll_no", "roll",
            "rollnum", "registration number", "registration no", "reg no", "reg_no",
            "regno", "student id", "student_id", "studentid", "enrollment number", "enrollment no"
          ].includes(h)
        );
        const rollIdx = exactRollIdx !== -1
          ? exactRollIdx
          : headers.findIndex(
            (h) => (h.includes("roll") || h.includes("reg") || h.includes("enroll")) &&
              !h.includes("date") && !h.includes("prog") && !h.includes("dept")
          );

        const students: StudentInviteItemDto[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          const email = cols[emailIdx];

          if (email && email.includes("@")) {
            let fullNameVal: string | undefined = undefined;
            if (nameIdx !== -1 && cols[nameIdx]) {
              fullNameVal = cols[nameIdx].trim();
            } else if (firstNameIdx !== -1 && cols[firstNameIdx]) {
              const first = cols[firstNameIdx].trim();
              const last = lastNameIdx !== -1 && cols[lastNameIdx] ? cols[lastNameIdx].trim() : "";
              fullNameVal = `${first} ${last}`.trim();
            }

            const rollVal = rollIdx !== -1 && cols[rollIdx] ? cols[rollIdx].trim() : undefined;

            students.push({
              email: email.toLowerCase().trim(),
              fullName: fullNameVal || undefined,
              rollNumber: rollVal || undefined,
            });
          }
        }

        if (students.length === 0) {
          setError("No valid student emails found in CSV.");
          return;
        }

        setParsedCount(students.length);
        const enrolledCount = students.filter((s) =>
          existingStudents.some(
            (e) =>
              e.email.toLowerCase() === s.email.toLowerCase() &&
              e.status.toLowerCase() === "enrolled"
          )
        ).length;
        setAlreadyEnrolledInCsvCount(enrolledCount);
        onParsedStudents(students);
      } catch {
        setError("Failed to parse CSV file. Please verify format.");
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1.5 text-center sm:text-left">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Upload Student List
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Upload a CSV file with student details or download our template.
        </p>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all ${isDragging
            ? "border-brand bg-brand/10"
            : file
              ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800 dark:bg-emerald-950/20"
              : "border-border bg-muted/40 hover:bg-muted/60"
          }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />

        {file ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <FileCheck className="size-6" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">{file.name}</span>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {parsedCount} student{parsedCount !== 1 ? "s" : ""} detected and ready
              </span>
              {alreadyEnrolledInCsvCount > 0 && (
                <span className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 dark:text-blue-300 dark:bg-blue-950/40 dark:border-blue-900/50 rounded-md px-2 py-0.5 mt-1 font-medium">
                  Notice: {alreadyEnrolledInCsvCount} student{alreadyEnrolledInCsvCount !== 1 ? "s are" : " is"} already active on SkillOS
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setParsedCount(0);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              className="mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="size-3" />
              <span>Remove file</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UploadCloud className="size-6" />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-sm font-semibold text-foreground">
                Drag &amp; drop your CSV file here
              </span>
              <span className="text-xs text-muted-foreground">or</span>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full px-5 text-xs font-semibold shadow-xs"
            >
              Browse File
            </Button>
          </div>
        )}

        {/* Upload Constraints Bar */}
        <div className="mt-6 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <FileSpreadsheet className="size-3.5" />
            <span>Supported format: CSV</span>
          </div>
          <span>|</span>
          <div className="flex items-center gap-1.5">
            <HardDrive className="size-3.5" />
            <span>Max size: 5 MB</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Download Template Button */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-2 text-xs font-semibold text-brand hover:underline cursor-pointer"
        >
          <Download className="size-3.5" />
          <span>Download CSV Template</span>
        </button>
      </div>

      {/* Footer Actions */}
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-10 rounded-full px-6"
        >
          Back
        </Button>
        <Button
          type="button"
          onClick={onNext}
          disabled={!file || parsedCount === 0}
          className="h-10 rounded-full bg-brand px-6 text-white shadow-xs hover:bg-brand/90 cursor-pointer disabled:opacity-50"
        >
          Continue to Invite
        </Button>
      </div>
    </div>
  );
}
