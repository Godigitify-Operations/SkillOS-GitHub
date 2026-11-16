"use client";

import { toast } from "sonner";
import { AiPaperclipIcon, AiSendIcon } from "./ai-assistant-icons";

interface AiComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  disabled?: boolean;
}

/**
 * Chat Composer Input matching Figma Node #452:2224:
 * - Textarea with multiline expansion
 * - Left controls: symbol/file tagging (@main.py) and attachment icon
 * - Right control: `#5935E4` Send button
 */
export function AiComposer({
  value,
  onChange,
  onSend,
  disabled = false,
}: AiComposerProps) {
  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
  };

  const handleAttachClick = () => {
    toast.info("Attachment support (Visual Demo): File attachments are simulated in this preview.", {
      description: "You can reference code symbols directly with @main.py",
    });
  };

  const handleSymbolTag = () => {
    onChange(value ? `${value} @main.py ` : "@main.py ");
  };

  return (
    <div className="mt-3 pt-0">
      <div className="flex flex-col rounded-xl border border-ai-pill-border bg-ai-card p-2.5 focus-within:border-ai-accent transition-colors shadow-xs">
        {/* Textarea (#452:2225) */}
        <textarea
          rows={2}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder="Ask anything about this problem..."
          className="w-full resize-none bg-transparent pb-2 text-xs sm:text-[13px] leading-5 text-white placeholder:text-studio-muted outline-hidden font-normal"
        />

        {/* Horizontal Border Row (#452:2228) */}
        <div className="flex items-center justify-between border-t border-ai-border pt-2">
          {/* Left Action Buttons: @ and Paperclip */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSymbolTag}
              className="flex size-6 items-center justify-center rounded-[5px] text-xs font-bold text-studio-subtle hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title="Reference symbol or file (@main.py)"
              aria-label="Reference code symbol"
            >
              @
            </button>
            <button
              type="button"
              onClick={handleAttachClick}
              className="flex size-6 items-center justify-center rounded-[5px] text-studio-muted hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              title="Attach file (Visual Demo)"
              aria-label="Attach file"
            >
              <AiPaperclipIcon className="size-3" />
            </button>
          </div>

          {/* Send Button (#452:3099) - 32x32px */}
          <button
            type="button"
            disabled={!value.trim() || disabled}
            onClick={handleSubmit}
            className="flex size-8 items-center justify-center rounded-lg bg-ai-accent-hover text-white hover:bg-ai-accent disabled:opacity-40 transition-all cursor-pointer shadow-xs active:scale-95"
            aria-label="Send message"
          >
            <AiSendIcon className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

