import { SectionHeader } from "../../shared/ui/DemoFrame";
import { Bench } from "./Bench";
import { DeferredFilter } from "./DeferredFilter";
import { LazyProbe } from "./LazyProbe";

export default function PerformanceSection() {
  return (
    <div className="grid gap-12">
      <SectionHeader eyebrow="Rendering & performance" title="Medir antes de optimizar">
        Todas las cifras de esta sección se calculan en tu navegador al pulsar los controles, con <code>&lt;Profiler&gt;</code> y{" "}
        <code>performance.now()</code>. Dependen del dispositivo, de la carga del sistema y de si el build es de desarrollo o producción.
      </SectionHeader>
      <Bench />
      <DeferredFilter />
      <LazyProbe />
    </div>
  );
}
