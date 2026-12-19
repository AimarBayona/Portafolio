import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tabs } from "../shared/ui/Tabs";
import { Popover } from "./components/popover/Popover";

/**
 * Invariantes de los compound components: usar un subcomponente fuera de su Root es un error
 * de integración y debe fallar con un mensaje que diga cómo corregirlo (no en silencio).
 * La demo «Casos límite» muestra el mismo error capturado por un Error Boundary.
 */
describe("compound components fuera de su Root", () => {
  afterEach(cleanup);

  it.each([
    ["Tabs.List", () => <Tabs.List label="x">{null}</Tabs.List>, "<Tabs.List> debe usarse dentro de <Tabs.Root>"],
    ["Popover.Trigger", () => <Popover.Trigger>abrir</Popover.Trigger>, "<Popover.Trigger> debe usarse dentro de <Popover.Root>"],
  ])("%s lanza un error que indica el Root que falta", (_name, Orphan, message) => {
    // React registra el error capturado en consola: se silencia sólo durante esta prueba.
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Orphan />)).toThrow(message);
    spy.mockRestore();
  });
});
