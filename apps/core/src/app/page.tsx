import { LeadershipSection } from "@/components/home/ArchitectureLeadership";
import { Contact } from "@/components/home/Contact";
import { EngineeringPreview } from "@/components/home/EngineeringPreview";
import { ExecutiveProfile } from "@/components/home/ExecutiveProfile";
import { Experience } from "@/components/home/Experience";
import { Hero } from "@/components/home/Hero";
import { LabPreview } from "@/components/home/LabPreview";
import { Projects } from "@/components/home/Projects";
import { SkillsFrame } from "@/components/home/SkillsFrame";
import { HomeComposer } from "@/components/home/compositions/HomeComposer";

/**
 * Portada. Las secciones se renderizan en el servidor (Editorial y Workspace, y lo que leen
 * buscadores y visitantes sin JS). HomeComposer las sustituye por la composición propia de
 * Bento, Minimal, Corporate o Immersive cuando el visitante elige una (config/layouts.ts).
 * Narrativa: identidad → evidencia → especialización → liderazgo → contacto.
 */
export default function Home() {
  return (
    <HomeComposer>
      <div className="home-sections">
        <Hero />
        <SkillsFrame />
        <ExecutiveProfile />
        <Experience />
        <Projects />
        <LabPreview />
        <EngineeringPreview />
        <LeadershipSection />
        <Contact />
      </div>
    </HomeComposer>
  );
}
