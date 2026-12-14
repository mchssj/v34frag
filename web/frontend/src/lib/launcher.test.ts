import { afterEach, describe, expect, it, vi } from "vitest"

import { inLauncher, launchOnClick } from "./launcher"

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}))

describe("launchOnClick fuera del launcher", () => {
  afterEach(() => vi.restoreAllMocks())

  it("no abre steam:// y copia el connect con la contraseña", async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: write },
      configurable: true,
    })
    const e = { preventDefault: vi.fn() }
    expect(inLauncher()).toBe(false)
    launchOnClick("1.2.3.4:27015", "abc")(e)
    expect(e.preventDefault).toHaveBeenCalled()
    await vi.waitFor(() =>
      expect(write).toHaveBeenCalledWith("connect 1.2.3.4:27015; password abc")
    )
  })

  it("sin contraseña (SourceTV), solo el connect", async () => {
    const write = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: write },
      configurable: true,
    })
    launchOnClick("1.2.3.4:27065")({ preventDefault: vi.fn() })
    await vi.waitFor(() =>
      expect(write).toHaveBeenCalledWith("connect 1.2.3.4:27065")
    )
  })
})

describe("openGame dentro del launcher (csgo_port)", () => {
  afterEach(() => {
    delete (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__
    vi.restoreAllMocks()
  })

  const withLauncher = (impl: (cmd: string, args?: unknown) => unknown) => {
    const invoke = vi.fn(impl)
    ;(window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = {
      invoke,
    }
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    })
    return invoke
  }

  it("v34 no manda el juego (un launcher anterior lo entiende igual)", async () => {
    const invoke = withLauncher(() => Promise.resolve("ok"))
    launchOnClick("1.2.3.4:27015", "abc")({ preventDefault: vi.fn() })
    await vi.waitFor(() =>
      expect(invoke).toHaveBeenCalledWith("game_launch", {
        address: "1.2.3.4:27015",
        password: "abc",
      })
    )
  })

  it("CS:GO manda el juego y, sin instalar, lo explica", async () => {
    const { toast } = await import("sonner")
    const invoke = withLauncher(() => Promise.reject("NO_GAME_CSGO"))
    launchOnClick("1.2.3.4:27040", "abc", "csgo")({ preventDefault: vi.fn() })
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("CS:GO Legacy")
      )
    )
    expect(invoke).toHaveBeenCalledWith("game_launch", {
      address: "1.2.3.4:27040",
      password: "abc",
      game: "csgo",
    })
    expect(invoke).not.toHaveBeenCalledWith("game_pick_dir")
  })
})
