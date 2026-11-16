export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

export interface QuickActionItem {
  id: string;
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  prompt: string;
  response: string;
}

