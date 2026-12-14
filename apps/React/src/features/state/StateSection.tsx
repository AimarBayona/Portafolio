import { SectionHeader } from "../../shared/ui/DemoFrame";
import { StateLab } from "./StateLab";

export default function StateSection() {
  return (
    <div className="grid gap-12">
      <SectionHeader eyebrow="State management" title="Dónde vive cada estado">
        Estado local, derivado, Context y store externo conviviendo en la misma pantalla. Cada componente muestra cuántas veces ha hecho commit; el
        objetivo es ver qué se re-renderiza y por qué.
      </SectionHeader>
      <StateLab />
    </div>
  );
}
