import { ArchitectureSection, LeadershipSection } from "@/components/home/ArchitectureLeadership";
import { Capabilities } from "@/components/home/Capabilities";
import { Contact } from "@/components/home/Contact";
import { ExecutiveProfile } from "@/components/home/ExecutiveProfile";
import { Experience } from "@/components/home/Experience";
import { Hero } from "@/components/home/Hero";
import { LabPreview } from "@/components/home/LabPreview";
import { Projects } from "@/components/home/Projects";
import { TechLandscape } from "@/components/home/TechLandscape";

/** Narrativa: autoridad → evidencia → profundidad → liderazgo → conversión. */
export default function Home() {
  return (
    <>
      <Hero />
      <ExecutiveProfile />
      <Capabilities />
      <TechLandscape />
      <Experience />
      <Projects />
      <ArchitectureSection />
      <LeadershipSection />
      <LabPreview />
      <Contact />
    </>
  );
}
