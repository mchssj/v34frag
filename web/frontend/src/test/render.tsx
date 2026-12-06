import { TooltipProvider } from "@/components/ui/tooltip"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactElement, ReactNode } from "react"

export function renderWithQuery(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const user = userEvent.setup()
  return {
    user,
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        {/* Como en la app: las InfoTip necesitan el proveedor de los tooltips. */}
        <TooltipProvider>{ui}</TooltipProvider>
      </QueryClientProvider>
    ),
  }
}

/**
 * Para `render(ui, { wrapper: withQuery() })`: un QueryClient sin reintentos. Lo necesita lo que dibuja la foto de un
 * jugador (PlayerAvatar busca su avatar puesto con React Query).
 */
export function withQuery() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function QueryWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}
