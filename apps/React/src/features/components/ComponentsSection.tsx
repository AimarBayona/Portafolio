import { SectionHeader } from "../../shared/ui/DemoFrame";
import { CompoundTabsDemo } from "./CompoundTabsDemo";
import { EdgeCases } from "./EdgeCases";
import { PopoverPlayground } from "./PopoverPlayground";
import { TabsPlayground } from "./TabsPlayground";

export default function ComponentsSection() {
  return (
    <div className="grid gap-12">
      <SectionHeader eyebrow="Component Engineering" title="APIs de componentes">
        Dos compound components propios (Tabs y Popover) expuestos como playground: composición por subcomponentes, Context privado, modo controlado y no
        controlado, portales, <code>ref</code> como prop y genéricos de TypeScript.
      </SectionHeader>
      <TabsPlayground />
      <PopoverPlayground />
      <CompoundTabsDemo />
      <EdgeCases />
    </div>
  );
}
