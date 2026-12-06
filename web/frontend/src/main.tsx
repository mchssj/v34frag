import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider, createRouter } from "@tanstack/react-router"

import "./index.css"
import { isApiError } from "@/api/errors"
import { consumeAuthCallback } from "@/auth/callback"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { routeTree } from "./routeTree.gen"

// Antes de crear el router: limpia de la URL los tokens del link de confirmación del email.
consumeAuthCallback()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Lo que no existe o no se puede ver no cambia al reintentar: la página muestra el error enseguida (QA 2026-12-04).
      retry: (failures, e) =>
        failures < 3 &&
        !isApiError(e, "NOT_FOUND") &&
        !isApiError(e, "FORBIDDEN") &&
        !isApiError(e, "UNAUTHORIZED"),
    },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // Con Query manejando la caché, el router no necesita cachear loaders.
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
)
