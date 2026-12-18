import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Popover } from "./components/popover/Popover";
import { buildSignupSchema, INITIAL_VALUES } from "./forms/signup";
import { useForm } from "./forms/useForm";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useForm: avanzar con validación remota pendiente", () => {
  const schema = buildSignupSchema({ phoneRequired: false });
  const valid = { ...INITIAL_VALUES, email: "libre@ejemplo.com", password: "abc12345", confirm: "abc12345" };

  it("un solo validateFields espera a la comprobación remota (antes hacían falta dos clics)", async () => {
    const check = vi.fn(async () => null);
    const { result } = renderHook(() => useForm({ schema, initialValues: valid, mode: "submit", asyncValidators: { email: check } }));
    let failing: string[] = [];
    await act(async () => {
      failing = await result.current.validateFields(["email", "password", "confirm"]);
    });
    expect(failing).toEqual([]);
    expect(check).toHaveBeenCalledTimes(1);
    expect(result.current.asyncStatus.email).toBe("valid");
  });

  it("bloquea con el error remoto y no consulta la red si hay errores síncronos", async () => {
    const check = vi.fn(async () => "Ocupado");
    const { result } = renderHook(() => useForm({ schema, initialValues: valid, mode: "submit", asyncValidators: { email: check } }));
    let failing: string[] = [];
    await act(async () => {
      failing = await result.current.validateFields(["email"]);
    });
    expect(failing).toEqual(["email"]);
    expect(result.current.errors.email).toBe("Ocupado");

    const sync = renderHook(() => useForm({ schema, initialValues: INITIAL_VALUES, mode: "submit", asyncValidators: { email: check } }));
    check.mockClear();
    await act(async () => {
      failing = await sync.result.current.validateFields(["email"]);
    });
    expect(failing).toEqual(["email"]);
    expect(check).not.toHaveBeenCalled();
  });
});

function PopoverHarness() {
  const [count, setCount] = useState(0);
  return (
    <>
      <button type="button" onClick={() => setCount((c) => c + 1)}>
        rerender {count}
      </button>
      <Popover.Root defaultOpen onOpenChange={() => undefined}>
        <Popover.Trigger>Abrir</Popover.Trigger>
        <Popover.Content label="Detalles">
          <p>contenido</p>
        </Popover.Content>
      </Popover.Root>
    </>
  );
}

describe("Popover", () => {
  it("no vuelve a registrar los listeners de document en cada render del padre (regresión)", async () => {
    const user = userEvent.setup();
    const add = vi.spyOn(document, "addEventListener");
    render(<PopoverHarness />);
    const registered = () => add.mock.calls.filter(([type]) => type === "keydown" || type === "pointerdown").length;
    const initial = registered();
    expect(initial).toBeGreaterThan(0);
    // Los clics dentro del propio Popover no lo cierran y fuerzan renders del padre.
    const rerender = screen.getByRole("button", { name: /rerender/ });
    rerender.focus();
    await user.keyboard("{Enter}{Enter}{Enter}");
    expect(screen.getByRole("dialog", { name: "Detalles" })).toBeTruthy();
    expect(registered()).toBe(initial);
  });

  it("Escape cierra y devuelve el foco al trigger", async () => {
    const user = userEvent.setup();
    render(<PopoverHarness />);
    expect(screen.getByRole("dialog", { name: "Detalles" })).toBeTruthy();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Abrir/ }));
  });
});
