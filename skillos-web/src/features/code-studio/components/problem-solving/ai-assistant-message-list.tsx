"use client";

import { useRef, useEffect } from "react";
import { Bot } from "lucide-react";
import type { ChatMessage } from "./ai-assistant-types";
import { cn } from "@/lib/utils";

interface AiMessageListProps {
  messages: ChatMessage[];
  isTyping: boolean;
}

/**
 * Message history stream for AI Assistant:
 * - User messages in `#5935E4` indigo bubble
 * - Bot responses in `#181534` dark bubble with avatar and formatted markdown
 * - Animated bouncing dots typing indicator
 */
export function AiMessageList({ messages, isTyping }: AiMessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div className="flex flex-col space-y-3 py-1 text-xs sm:text-[13px]">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={cn(
            "flex gap-2.5",
            msg.sender === "user" ? "justify-end" : "justify-start"
          )}
        >
          {msg.sender === "bot" && (
            <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-tr from-ai-accent to-purple-400 text-white mt-0.5">
              <Bot className="size-3.5" />
            </div>
          )}
          <div
            className={cn(
              "max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed whitespace-pre-wrap text-xs sm:text-[13px]",
              msg.sender === "user"
                ? "bg-ai-accent-hover text-white rounded-tr-xs"
                : "bg-ai-card text-slate-200 border border-ai-border rounded-tl-xs"
            )}
          >
            {msg.text}
          </div>
        </div>
      ))}

      {isTyping && (
        <div className="flex items-center gap-2 pl-9 text-xs text-slate-300">
          <span className="size-1.5 animate-bounce rounded-full bg-ai-text-glow" />
          <span className="size-1.5 animate-bounce rounded-full bg-ai-text-glow [animation-delay:0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-ai-text-glow [animation-delay:0.4s]" />
          <span className="text-xs">Analyzing problem...</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

