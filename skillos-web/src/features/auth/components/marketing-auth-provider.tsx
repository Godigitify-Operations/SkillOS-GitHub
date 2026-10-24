"use client";

import { createContext, useContext } from "react";

const MarketingAuthContext = createContext<boolean | null>(null);

/**
 * Makes the marketing layout's server-resolved session state available to interactive public-page
 * controls. The cookie stays httpOnly; only the already-derived boolean crosses the client boundary.
 */
export function MarketingAuthProvider({
  signedIn,
  children,
}: {
  signedIn: boolean;
  children: React.ReactNode;
}) {
  return <MarketingAuthContext.Provider value={signedIn}>{children}</MarketingAuthContext.Provider>;
}

export function useMarketingAuth(): boolean {
  const signedIn = useContext(MarketingAuthContext);
  if (signedIn === null) {
    throw new Error("useMarketingAuth must be used within MarketingAuthProvider");
  }
  return signedIn;
}
