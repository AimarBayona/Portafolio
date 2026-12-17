import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-2xl font-semibold">Página no encontrada</h1>
      <p className="mt-2 text-muted-foreground">La dirección no existe en ATLAS.</p>
      <Link to="/" className="btn mt-6">
        Ir al inicio
      </Link>
    </main>
  );
}
