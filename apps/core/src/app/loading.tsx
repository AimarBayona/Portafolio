/**
 * Estado de carga de cualquier ruta: aparece al instante al pulsar un enlace (Next lo precarga
 * junto con la ruta) mientras llega la página. Mantiene el shell, así que la navegación nunca
 * deja la pantalla congelada ni en blanco. Esqueleto estático: sin JavaScript.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="container-pf py-12 sm:py-16">
      <span className="sr-only">Cargando la página…</span>
      <div aria-hidden="true" className="grid gap-4">
        <div className="skeleton h-3 w-40 rounded-sm" />
        <div className="skeleton h-12 w-3/4 max-w-2xl rounded-md" />
        <div className="skeleton h-4 w-2/3 max-w-xl rounded-sm" />
        <div className="skeleton h-4 w-1/2 max-w-lg rounded-sm" />
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="skeleton h-40 rounded-lg" />
          <div className="skeleton h-40 rounded-lg" />
          <div className="skeleton h-40 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
