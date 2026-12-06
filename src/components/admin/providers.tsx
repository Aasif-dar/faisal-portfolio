"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type CSSProperties, type ReactNode, useState } from "react";
import { Toaster } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";

/** Data fetching, toasts and tooltips for the dashboard. */
export function AdminProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
          mutations: { retry: 0 },
        },
        mutationCache: new MutationCache(),
      }),
  );
  const wide = useMediaQuery("(min-width: 1024px)");

  return (
    <QueryClientProvider client={client}>
      <TooltipProvider delay={300}>{children}</TooltipProvider>
      <Toaster
        // Clear of the save buttons: on wide screens, side panels open on the right and the
        // editor's actions sit top and right; on phones, panels fill the screen with a footer.
        position={wide ? "bottom-left" : "top-center"}
        offset={16}
        gap={8}
        style={
          {
            "--normal-bg": "var(--color-ink)",
            "--normal-text": "var(--color-paper)",
            "--normal-border": "transparent",
            "--success-bg": "var(--color-ink)",
            "--success-text": "var(--color-paper)",
            "--success-border": "transparent",
            "--error-bg": "#fff1ee",
            "--error-text": "var(--color-signal-deep)",
            "--error-border": "color-mix(in oklab, var(--color-signal) 35%, transparent)",
            "--border-radius": "0.375rem",
            fontFamily: "var(--font-display)",
          } as CSSProperties
        }
        toastOptions={{ className: "text-[0.875rem]" }}
      />
    </QueryClientProvider>
  );
}
