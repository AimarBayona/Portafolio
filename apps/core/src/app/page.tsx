import { LeadershipSection } from "@/components/home/ArchitectureLeadership";
import { Contact } from "@/components/home/Contact";
import { EngineeringPreview } from "@/components/home/EngineeringPreview";
import { ExecutiveProfile } from "@/components/home/ExecutiveProfile";
import { Experience } from "@/components/home/Experience";
import { Hero } from "@/components/home/Hero";
import { LabPreview } from "@/components/home/LabPreview";
import { Projects } from "@/components/home/Projects";
import { SkillsFrame } from "@/components/home/SkillsFrame";

/**
 * Narrativa: autoridad → evidencia → profundidad → liderazgo → conversión.
 * La portada resume; la profundidad vive en rutas propias (/projects, /engineering,
 * /architecture, /lab, /responsive) en lugar de una página interminable de anclas.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <SkillsFrame />
      <ExecutiveProfile />
      <Experience />
      <Projects />
      <EngineeringPreview />
      <LeadershipSection />
      <LabPreview />
      <Contact />
    </>
  );
}
