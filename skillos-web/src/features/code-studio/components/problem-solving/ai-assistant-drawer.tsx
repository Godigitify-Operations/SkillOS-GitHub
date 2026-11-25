"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { RotateCcw, X, Sparkles, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { AiPillIcon } from "./ai-assistant-icons";
import type { ChatMessage } from "./ai-assistant-types";
import { AiQuickActions } from "./ai-assistant-quick-actions";
import { AiMessageList } from "./ai-assistant-message-list";
import { AiComposer } from "./ai-assistant-composer";

interface AIAssistantDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  showFloatingTrigger?: boolean;
}

/**
 * AI Assistant Drawer Component matching Figma Frame 16 & Node #452:2165:
 * - Coordinates conversational AI interactions for problem solving
 * - Supports keyboard navigation (Escape to dismiss)
 * - Decomposed into modular subcomponents:
 *     - AiQuickActions (prompt suggestions & greeting)
 *     - AiMessageList (conversation stream with typing indicator)
 *     - AiComposer (multiline input, symbol tagging, and send action)
 *     - AiIcons (exact Figma vector shapes)
 */
export function AIAssistantDrawer({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
  showFloatingTrigger = false,
}: AIAssistantDrawerProps = {}) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isControlled = controlledIsOpen !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const handleClose = useCallback(() => {
    if (isControlled) {
      controlledOnClose?.();
    } else {
      setInternalIsOpen(false);
    }
  }, [isControlled, controlledOnClose]);

  const handleOpen = () => {
    if (!isControlled) {
      setInternalIsOpen(true);
    }
  };

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const counterRef = useRef(0);

  const sendMessage = (text: string, customResponse?: string) => {
    if (!text.trim()) return;

    counterRef.current += 1;
    const userMsg: ChatMessage = {
      id: `user-${counterRef.current}`,
      sender: "user",
      text,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      let botText = customResponse;
      if (!botText) {
        const lower = text.toLowerCase();
        if (lower.includes("time") || lower.includes("space") || lower.includes("complexity")) {
          botText =
            "⏱️ Complexity Analysis:\n• Time: O(n) — single pass through nums with O(1) dictionary lookups.\n• Space: O(n) — hash map stores up to n elements in the worst case.";
        } else if (lower.includes("python") || lower.includes("code") || lower.includes("syntax")) {
          botText =
            "🐍 Python Hint:\n```python\nseen = {}\nfor i, num in enumerate(nums):\n    diff = target - num\n    if diff in seen:\n        return [seen[diff], i]\n    seen[num] = i\n```\n`enumerate()` directly provides index and value pairs cleanly.";
        } else {
          botText =
            "I've analyzed your question! For Two Sum, maintaining a dictionary of seen elements `seen[num] = i` gives O(1) instantaneous lookup for `target - num`. Let me know if you want hints on syntax or edge cases!";
        }
      }

      counterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${counterRef.current}`,
          sender: "bot",
          text: botText,
          timestamp: "Just now",
        },
      ]);
      setIsTyping(false);
    }, 600);
  };

  const handleReset = () => {
    setMessages([]);
    setInput("");
    toast.info("AI conversation cleared");
  };

  // Close on Escape key press
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  return (
    <>
      {/* 1. Optional Floating Trigger (if enabled) */}
      {showFloatingTrigger && !isOpen && (
        <button
          type="button"
          onClick={handleOpen}
          className="fixed right-6 bottom-10 sm:bottom-12 z-40 flex h-12 items-center gap-2.5 rounded-full border border-ai-pill-hover-border/70 bg-gradient-to-r from-ai-accent to-purple-900 px-4.5 py-2 text-white shadow-[0px_8px_24px_rgba(107,66,246,0.45)] transition-all hover:scale-105 hover:shadow-[0px_10px_28px_rgba(107,66,246,0.6)] active:scale-95 cursor-pointer select-none font-plus-jakarta"
          aria-label="Open AI Assistant"
        >
          <div className="flex size-[30px] shrink-0 items-center justify-center">
            <AiPillIcon className="size-[30px]" />
          </div>
          <span className="text-[15px] font-semibold tracking-wide text-white whitespace-nowrap">
            AI Assistant
          </span>
        </button>
      )}

      {/* 2. Side Floating Panel Open: Figma Node #452:2165 */}
      {isOpen && (
        <aside
          aria-label="AI Assistant Panel"
          style={{
            fontFamily: "var(--font-plus-jakarta-sans), sans-serif",
            borderRadius: "16px",
          }}
          className="fixed right-4 sm:right-6 top-[84px] z-50 flex w-[360px] sm:w-[390px] max-h-[calc(100vh-100px)] flex-col overflow-hidden border border-ai-border bg-ai-bg text-white shadow-[0px_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-150 font-plus-jakarta"
        >
          {/* Header Bar (#452:2166) */}
          <div className="flex h-11 sm:h-12 shrink-0 items-center justify-between border-b border-studio-panel-border bg-studio-card-header px-3.5">
            {/* Header Tab Button (#452:2168) */}
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-2 rounded-lg bg-ai-accent-hover px-3 py-1.5 text-xs font-bold text-white hover:bg-ai-accent transition-colors cursor-pointer"
              title="Collapse AI Assistant"
            >
              <Sparkles className="size-3 text-purple-200" />
              <span>AI Assistant</span>
              <ChevronDown className="size-3 shrink-0 text-white" />
            </button>

            <div className="flex items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  title="Reset to Quick Prompts"
                >
                  <RotateCcw className="size-3" />
                  <span>Prompts</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                title="Close AI Assistant (Esc)"
                aria-label="Close AI Assistant"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Body Content (#452:2174) */}
          <div className="flex max-h-[520px] flex-col overflow-y-auto p-4 custom-dark-scrollbar">
            {messages.length === 0 ? (
              <AiQuickActions onSelectAction={(prompt, resp) => sendMessage(prompt, resp)} />
            ) : (
              <AiMessageList messages={messages} isTyping={isTyping} />
            )}

            {/* Chat Input Footer (#452:2224) */}
            <AiComposer
              value={input}
              onChange={setInput}
              onSend={(text) => sendMessage(text)}
              disabled={isTyping}
            />
          </div>
        </aside>
      )}
    </>
  );
}
