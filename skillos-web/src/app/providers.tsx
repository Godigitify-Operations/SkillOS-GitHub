"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Toaster } from "@/components/ui/sonner";
import { makeQueryClient } from "@/lib/query/client";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * The QueryClient is created inside useState, not at module scope.
 *
 * A module-level client would be created once per server process and SHARED BY EVERY USER — one
 * user's cached data could be served to another. useState gives each browser its own client while
 * still surviving re-renders. This is the single most important gotcha when moving React habits
 * into Next.js.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {children}
        <Toaster
          position="bottom-right"
          expand={false}
          duration={4000}
          visibleToasts={3}
          closeButton
          offset={{ bottom: 24, right: 24 }}
          richColors={false}
        />
        {process.env.NODE_ENV !== "production" && <ReactQueryDevtools initialIsOpen={false} />}
      </TooltipProvider>
    </QueryClientProvider>
  );
}
