"use client";

import { useState, useRef } from "react";
import { Bot, X, Send, Sparkles } from "lucide-react";
import { MOCK_AI_MESSAGES } from "../../data/mock-problem-solving";
import type { AIChatMessage } from "../../types/problem-solving";

const QUICK_PROMPTS = [
  { label: "💡 Give me a hint", prompt: "Can you give me a conceptual hint for Two Sum without giving away the full code?" },
  { label: "⚡ Analyze Complexity", prompt: "What is the time and space complexity of the hash map approach for Two Sum?" },
  { label: "🔍 Explain this code", prompt: "Can you explain how the complement lookup works in the Two Sum solution?" },
  { label: "🐛 Debug my solution", prompt: "Can you review my solution for potential edge cases or bugs?" },
];

/**
 * AI Assistant Floating Widget & Extended Screen matching Figma Frame #452:1752:
 * - Floating Pill Trigger (#452:2158):
 *     - Gradient linear-gradient(147deg, #6B42F6 0%, #4C3F76 100%)
 *     - Border #6B42F6, rounded-l-full
 * - Extended Drawer (#452:2165):
 *     - AI Chat Header with close action
 *     - Bot greeting & Quick action pills (#452:2191)
 *     - Interactive chat message stream with contextual replies
 *     - Chat input footer (#452:2224)
 */
export function AIAssistantDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AIChatMessage[]>(MOCK_AI_MESSAGES);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const counterRef = useRef(10);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;

    counterRef.current += 1;
    const nextId = `msg-${counterRef.current}`;

    const userMsg: AIChatMessage = {
      id: nextId,
      sender: "user",
      text,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    // Simulate smart AI response
    setTimeout(() => {
      let botResponse = "I've analyzed your question! ";
      if (text.includes("hint")) {
        botResponse =
          "💡 Hint: Instead of checking every pair with nested loops (O(n²)), think about what number you need for each element `target - num`. Can a hash table remember what you've seen so far in O(1) time?";
      } else if (text.includes("Complexity")) {
        botResponse =
          "⚡ Complexity Analysis:\n• Time Complexity: O(n) because we traverse the array of n elements only once and hash map lookups take O(1) on average.\n• Space Complexity: O(n) as we store up to n elements in the hash map.";
      } else if (text.includes("Explain")) {
        botResponse =
          "🔍 Code Explanation: For each number `num` at index `i`, we compute `complement = target - num`. If `complement` is already in our `seen` map, we found the pair! We return `[seen[complement], i]`. Otherwise, we store `seen[num] = i`.";
      } else if (text.includes("Debug")) {
        botResponse =
          "🐛 Code Health: Your hash map solution is clean and handles negative numbers and duplicate elements correctly because the problem guarantees exactly one valid solution.";
      } else {
        botResponse =
          "Understood! With Two Sum, keeping track of visited elements in a dictionary allows instantaneous lookup. Let me know if you need help with test cases!";
      }

      counterRef.current += 1;
      const botId = `bot-${counterRef.current}`;

      setMessages((prev) => [
        ...prev,
        {
          id: botId,
          sender: "bot",
          text: botResponse,
          timestamp: "Just now",
        },
      ]);
      setIsTyping(false);
    }, 700);
  };

  return (
    <>
      {/* 1. Floating Pill Button (#452:2158) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed right-0 bottom-6 z-40 flex h-10 items-center gap-2 rounded-l-full border-y border-l border-[#6B42F6] bg-gradient-to-r from-[#6B42F6] to-[#4C3F76] px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0px_4px_20px_rgba(107,66,246,0.4)] transition-all hover:scale-105 hover:shadow-[0px_6px_24px_rgba(107,66,246,0.6)] cursor-pointer"
          aria-label="Open AI Assistant"
        >
          <div className="flex size-5 items-center justify-center rounded-full bg-white/20">
            <Sparkles className="size-3 text-white" />
          </div>
          <span className="tracking-wide">AI Assistant</span>
        </button>
      )}

      {/* 2. Extended AI Assistant Drawer (#452:2165) */}
      {isOpen && (
        <div className="fixed right-4 bottom-4 z-50 flex h-[500px] w-[340px] sm:w-[380px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-[#121025] text-white shadow-[0px_16px_40px_rgba(0,0,0,0.6)] backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header (#452:2166) */}
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-[#211E3F] bg-[#16132D] px-4">
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-md bg-[#5935E4] text-white">
                <Bot className="size-3.5" />
              </div>
              <span className="text-xs font-bold tracking-wide">AI Assistant</span>
              <span className="size-1.5 rounded-full bg-emerald-400" />
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="flex size-6 items-center justify-center rounded-md text-slate-400 hover:bg-[#2A2355] hover:text-white transition-colors cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Messages Feed (#452:2174) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 custom-dark-scrollbar text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.sender === "bot" && (
                  <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#5935E4] text-white mt-0.5">
                    <Bot className="size-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
                    msg.sender === "user"
                      ? "bg-[#6B42F6] text-white rounded-tr-xs"
                      : "bg-[#1A1738] text-slate-200 border border-[#2D265A] rounded-tl-xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-slate-400 text-[11px] pl-8">
                <span className="size-1.5 animate-bounce rounded-full bg-[#A491FF]" />
                <span className="size-1.5 animate-bounce rounded-full bg-[#A491FF] [animation-delay:0.2s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-[#A491FF] [animation-delay:0.4s]" />
                <span>Thinking...</span>
              </div>
            )}

            {/* Quick Prompt Pills (#452:2191) */}
            <div className="pt-2 space-y-1.5">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Quick Prompts
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(qp.prompt)}
                    className="inline-flex items-center rounded-lg border border-[#3A326E] bg-[#1F1A42] px-2.5 py-1 text-[11px] text-slate-200 hover:bg-[#2F2668] hover:text-white transition-colors cursor-pointer"
                  >
                    {qp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Input Footer (#452:2224) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="border-t border-[#211E3F] bg-[#16132D] p-3"
          >
            <div className="flex items-center gap-2 rounded-xl border border-[#3A326E] bg-[#171431] px-3 py-1.5 focus-within:border-[#6B42F6]">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask AI coding assistant..."
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-hidden"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#6B42F6] text-white hover:bg-[#5935E4] disabled:opacity-40 transition-all cursor-pointer"
                aria-label="Send message"
              >
                <Send className="size-3" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
