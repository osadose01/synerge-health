import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";

const LEADERSHIP = [
  {
    name: "Ed Osadolor",
    role: "Founder",
    initials: "EO",
    bio: "Leads studio strategy, venture building, and healthcare product architecture across African markets.",
  },
  {
    name: "Boma Enyinnaya",
    role: "Head of Operations",
    initials: "BE",
    bio: "Oversees studio operations, cross-functional execution, and venture-building coordination.",
  },
  {
    name: "Uwa Osagie",
    role: "Head of Legal",
    initials: "UO",
    bio: "Leads corporate governance, commercial legal strategy, and institutional compliance.",
  },
  {
    name: "Zina Ofomiyoan",
    role: "Head of Regulatory Affairs",
    initials: "ZO",
    bio: "Guides regulatory strategy, licensing, compliance, and healthcare product approvals across studio ventures.",
  },
  {
    name: "Malcom Ovwighose",
    role: "Head of Design",
    initials: "MO",
    bio: "Leads product design, visual systems, and user experience across studio ventures.",
  },
  {
    name: "Ezi Udeogalanya",
    role: "Head of Growth",
    initials: "EU",
    bio: "Drives go-to-market execution, commercial partnerships, and ecosystem growth.",
  },
];

export function AboutPageContent() {
  return (
    <main className="flex-1">
      <PageHero
        eyebrow="About Synerge Health"
        title="Building healthcare ventures for African markets."
        description="Synerge Health is a venture studio working with founders to build healthcare technology and operating systems suited to African markets."
      />

      <section className="py-20 bg-[#060B09] border-t border-[rgba(43,224,176,0.06)]">
        <div className="container mx-auto px-8 md:px-16 max-w-4xl">
          <p className="label-mono mb-4">Our Purpose</p>
          <p className="text-base sm:text-lg text-[#C2D1CB] leading-[1.85]">
            We partner with founders to build accessible, connected healthcare infrastructure around the real workflows of patients, pharmacies, suppliers, labs, and clinical teams.
          </p>
        </div>
      </section>

      <section id="leadership" className="py-24 bg-[#0D1815] border-t border-[rgba(43,224,176,0.06)]">
        <div className="container mx-auto px-8 md:px-16">
          <p className="label-mono mb-4">Leadership</p>
          <h2 className="font-display font-bold text-3xl md:text-5xl text-[#F2F6F4] mb-12 max-w-2xl leading-[1.1]">
            The team behind Synerge Health
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LEADERSHIP.map((member) => (
              <article
                key={member.name}
                className="p-7 rounded-2xl border border-[rgba(43,224,176,0.12)] bg-[#060B09] flex flex-col space-y-5"
              >
                <div className="flex items-center gap-4">
                  <div
                    aria-hidden="true"
                    className="w-12 h-12 rounded-full border border-[rgba(43,224,176,0.28)] bg-[#0D1815] flex items-center justify-center font-mono text-xs font-bold text-[#2BE0B0] shrink-0"
                  >
                    {member.initials}
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-[#F8FAFC] leading-snug">{member.name}</h3>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[#2BE0B0] mt-0.5">{member.role}</p>
                  </div>
                </div>
                <p className="text-xs text-[#8FA39A] leading-[1.8]">{member.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="careers" className="py-20 bg-[#060B09] border-t border-[rgba(43,224,176,0.06)]">
        <div className="container mx-auto px-8 md:px-16 max-w-4xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="label-mono">Careers</p>
            <h2 className="font-display font-bold text-2xl text-[#F2F6F4]">Build with us</h2>
            <p className="text-sm text-[#8FA39A] leading-relaxed">
              We welcome interest from builders across clinical, product engineering, and venture building.
            </p>
          </div>
          <a
            href="/contact"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#2BE0B0] text-[#2BE0B0] font-mono text-xs tracking-widest uppercase hover:bg-[#2BE0B0] hover:text-[#060B09] transition-colors"
          >
            Express interest <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </section>
    </main>
  );
}
