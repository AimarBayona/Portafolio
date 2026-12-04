import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-pf grid min-h-[60vh] place-content-center gap-4 py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="text-3xl font-semibold text-foreground">Esta ruta no existe.</h1>
      <p className="text-muted-foreground">Puede que el enlace esté desactualizado.</p>
      <div>
        <ButtonLink href="/">Volver al inicio</ButtonLink>
      </div>
    </div>
  );
}
