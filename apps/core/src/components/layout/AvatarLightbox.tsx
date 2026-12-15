"use client";

import { useRef } from "react";

const SRC = "/me.jpeg";
/** Dimensiones reales del archivo: reservan el espacio (sin CLS) y evitan escalar por encima del original. */
const WIDTH = 1024;
const HEIGHT = 1536;

/**
 * Avatar que se amplía al hacer clic. `<dialog>` nativo con `showModal()`: capa superior,
 * foco atrapado, Escape cierra y el foco vuelve al botón sin código adicional.
 * La ampliación usa el JPEG original (sin optimizador) para no perder calidad.
 */
export function AvatarLightbox({ name }: Readonly<{ name: string }>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-haspopup="dialog"
        aria-label={`Ampliar foto de ${name}`}
        data-tip="Ampliar foto"
        className="group shrink-0 cursor-zoom-in rounded-full"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- avatar de 40px y ampliación con el JPEG original, sin recompresión */}
        <img
          src={SRC}
          alt=""
          width={40}
          height={40}
          className="h-10 w-10 rounded-full border border-border object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
        />
      </button>

      <dialog
        ref={dialogRef}
        aria-label={`Foto de ${name}`}
        // Clic en el fondo (el propio <dialog>, no la imagen) cierra.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      >
        <figure className="pf-enter relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- ampliación a calidad original */}
          <img
            src={SRC}
            alt={`Foto de ${name}`}
            width={WIDTH}
            height={HEIGHT}
            decoding="async"
            className="block h-auto max-h-[90dvh] w-auto max-w-[92vw] rounded-lg object-contain shadow-lg"
          />
          <button
            type="button"
            onClick={close}
            aria-label="Cerrar"
            data-tip="Cerrar"
            className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </figure>
      </dialog>
    </>
  );
}
