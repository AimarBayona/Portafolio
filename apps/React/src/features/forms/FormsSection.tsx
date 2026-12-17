import { SectionHeader } from "../../shared/ui/DemoFrame";
import { SignupForm } from "./SignupForm";

export default function FormsSection() {
  return (
    <div className="grid gap-12">
      <SectionHeader eyebrow="Formularios" title="Validación declarativa y accesible">
        Validador de esquemas escrito para este laboratorio, con inferencia de tipos, campos dependientes, validación asíncrona con
        cancelación y errores anunciados a tecnologías de asistencia: <code>aria-invalid</code>, <code>aria-describedby</code>, región en vivo y foco
        en el primer campo con error.
      </SectionHeader>
      <SignupForm />
    </div>
  );
}
