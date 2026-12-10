import { ButtonLink } from "@/components/ui";
import { Scramble } from "@/components/ui/scramble-text";

export default function NotFound() {
  return (
    <div className="container-pf grid min-h-[60vh] place-content-center gap-4 py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="text-3xl font-semibold text-foreground"><Scramble delay={80}>Esta ruta no existe.</Scramble></h1>
      <p className="text-muted-foreground">Puede que el enlace esté desactualizado.</p>
      <div>
        <ButtonLink href="/">Volver al inicio</ButtonLink>
      </div>
    </div>
  );
}
