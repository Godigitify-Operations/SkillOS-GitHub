/**
 * Semantic Icon Wrappers for AI Assistant Components.
 * Powered by Lucide icons — no hardcoded SVG paths or magic hex colors.
 */

import {
  Sparkles,
  Lightbulb,
  Compass,
  Rocket,
  Search,
  FileCode,
  Send,
  Paperclip,
} from "lucide-react";

export function AiAvatarIcon({ className = "size-[19px]" }: { className?: string }) {
  return <Sparkles className={className} aria-hidden="true" />;
}

export function AiPillIcon({ className = "size-5" }: { className?: string }) {
  return <Sparkles className={className} aria-hidden="true" />;
}

export function AiBulbIcon({ className = "size-4" }: { className?: string }) {
  return <Lightbulb className={className} aria-hidden="true" />;
}

export function AiSettingsIcon({ className = "size-4" }: { className?: string }) {
  return <Compass className={className} aria-hidden="true" />;
}

export function AiRocketIcon({ className = "size-4" }: { className?: string }) {
  return <Rocket className={className} aria-hidden="true" />;
}

export function AiSearchIcon({ className = "size-4" }: { className?: string }) {
  return <Search className={className} aria-hidden="true" />;
}

export function AiDocIcon({ className = "size-4" }: { className?: string }) {
  return <FileCode className={className} aria-hidden="true" />;
}

export function AiSendIcon({ className = "size-5" }: { className?: string }) {
  return <Send className={className} aria-hidden="true" />;
}

export function AiPaperclipIcon({ className = "size-3" }: { className?: string }) {
  return <Paperclip className={className} aria-hidden="true" />;
}
