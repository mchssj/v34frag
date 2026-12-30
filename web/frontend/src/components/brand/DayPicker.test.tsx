import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"

import { DayPicker } from "./DayPicker"

it("cambia de mes entre el primero y el último con algo, y alinea la semana en lunes", async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(
    <DayPicker
      counts={
        new Map([
          ["2026-12-22", 5],
          ["2026-10-31", 2],
        ])
      }
      value="2026-12-22"
      onChange={onChange}
      noun={["clip", "clips"]}
    />
  )
  await user.click(screen.getByRole("button", { name: "Día: 22 dic 2026" }))
  expect(screen.getByText("5 clips el 22 dic")).toBeInTheDocument()
  const next = screen.getByRole("button", { name: "Mes siguiente" })
  const prev = screen.getByRole("button", { name: "Mes anterior" })
  expect(next).toBeDisabled()
  await user.click(prev)
  // El 1 de noviembre de 2026 es domingo; en ese mes no hay nada que elegir.
  const sunday = screen.getByRole("button", {
    name: "1 de noviembre, sin clips",
  })
  expect(sunday).toBeDisabled()
  expect(sunday).toHaveStyle({ gridColumnStart: "7" })
  await user.click(prev)
  expect(prev).toBeDisabled()
  await user.click(
    screen.getByRole("button", { name: "31 de octubre, 2 clips" })
  )
  expect(onChange).toHaveBeenLastCalledWith("2026-10-31")
  expect(screen.queryByText("octubre 2026")).not.toBeInTheDocument()
})
