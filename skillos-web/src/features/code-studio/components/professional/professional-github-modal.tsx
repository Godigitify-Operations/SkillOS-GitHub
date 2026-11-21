"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, GitBranch, ArrowRight } from "lucide-react";
import { FaGithub } from "react-icons/fa6";
import { toast } from "sonner";

interface ProfessionalGithubModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfessionalGithubModal({
  isOpen,
  onClose,
}: ProfessionalGithubModalProps) {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("https://github.com/facebook/react");
  const [branch, setBranch] = useState("main");
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim() || !repoUrl.includes("github.com")) {
      toast.error("Please enter a valid GitHub repository URL");
      return;
    }

    setIsImporting(true);
    const repoName = repoUrl.split("/").pop()?.replace(".git", "") || "imported-repo";

    toast.success(`Cloning "${repoName}" from GitHub...`, {
      description: "Setting up sandboxed container and dependencies.",
    });

    setTimeout(() => {
      setIsImporting(false);
      onClose();
      router.push(
        `/students/code-studio/problem-solving?project=gh-${Date.now().toString().slice(-4)}&source=github&repo=${encodeURIComponent(repoName)}`
      );
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200/80 p-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <FaGithub className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Import from GitHub</h2>
              <p className="text-xs text-slate-500">Clone and launch any public or private repository</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleImport} className="mt-5 space-y-4">
          <div>
            <label htmlFor="repo-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
              GitHub Repository URL
            </label>
            <div className="relative">
              <input
                id="repo-url"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#4F46E5] focus:outline-hidden focus:ring-2 focus:ring-[#4F46E5]/20"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label htmlFor="branch-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Branch
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2 bg-white">
              <GitBranch className="size-4 text-slate-400" />
              <input
                id="branch-name"
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                className="w-full text-xs sm:text-sm text-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-500 leading-relaxed">
            Techlearns Studio will clone your repository, detect runtime dependencies, and start an isolated cloud development container.
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isImporting}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-slate-800 active:scale-95 disabled:opacity-50"
            >
              {isImporting ? (
                <span>Cloning...</span>
              ) : (
                <>
                  <span>Import & Clone</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
