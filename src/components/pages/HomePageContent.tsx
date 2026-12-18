"use client";

import { ArrowUpRight } from "lucide-react";
import { ARTICLES } from "@/data/articles";
import { VitalLine } from "@/components/ui/VitalLine";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { TextScramble } from "@/components/ui/TextScramble";
import { NodeGraph } from "@/components/ui/NodeGraph";

export function HomePageContent() {
  return (
    <main className="flex-1">
      {/* ── HERO ──────────────────────────────────────────────────────── */}
      <section className="relative min-h-[85vh] flex flex-col justify-end pb-20 md:pb-28 pt-32 overflow-hidden bg-[#060B09]">
        <div className="relative z-10 container mx-auto px-6 sm:px-8 md:px-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-16">
            <div className="lg:col-span-7 w-full flex items-center pr-2">
              <VitalLine mode="ecg" />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-start">
              <h1 className="font-display font-bold text-3xl sm:text-4xl md:text-5xl lg:text-5xl leading-[1.08] tracking-tight text-[#F8FAFC]">
                Building Africa&rsquo;s <br />
                <span className="text-[#2BE0B0]">next generation</span> <br />
                of healthtech.
              </h1>
              <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#C2D1CB]">
                Synerge Health is a healthtech venture studio. We work with founders to explore healthcare needs, develop products, and build companies for African markets.
              </p>
            </div>
          </div>

          <div className="pt-10 border-t border-white/[0.12] flex flex-col sm:flex-row items-center justify-between gap-6">
            <div
            >
              <MagneticButton>
                <a
                  href="/founders#apply"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#2BE0B0] text-[#060B09] font-mono font-bold text-xs tracking-[0.1em] uppercase hover:bg-[#5FF5CC] transition-colors duration-200"
                >
                  <TextScramble text="APPLY AS A FOUNDER" />
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </MagneticButton>
            </div>

            <div
            >
              <MagneticButton>
                <a
                  href="/investors"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-white/[0.18] text-[#C2D1CB] font-mono text-xs tracking-[0.1em] uppercase hover:border-[#2BE0B0] hover:text-[#2BE0B0] transition-all duration-300"
                >
                  INVESTOR ENQUIRIES
                </a>
              </MagneticButton>
            </div>
          </div>
        </div>
      </section>

      {/* ── OUR APPROACH (Thesis + 3 Pillars merged) ──────────────────── */}
      <section className="py-24 bg-[#0D1815] border-t border-white/[0.08]">
        <div className="container mx-auto px-6 sm:px-8 md:px-16 space-y-10">
          <div className="rounded-2xl border border-white/[0.1] bg-[#060B09] overflow-hidden">
            <div className="px-6 py-3.5 bg-[#0A120F] border-b border-white/[0.08]">
              <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#2BE0B0] font-semibold">
                OUR APPROACH
              </span>
            </div>

            <div className="p-8 sm:p-10 md:p-12 space-y-8">
              <div className="max-w-3xl space-y-4">
                <h2 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl text-[#F8FAFC] leading-[1.2] tracking-tight">
                  Healthcare technology works best when designed for its context.{" "}
                  <span className="text-[#2BE0B0]">Build with care systems in mind.</span>
                </h2>
                <p className="text-[#C2D1CB] text-sm sm:text-base leading-[1.75]">
                  Synerge Health works alongside founders to understand local care workflows, infrastructure, and regulation. We turn real-world constraints into practical operating plans.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6 border-t border-white/[0.08]">
                {[
                  {
                    title: "Clinical context",
                    description: "Start with the healthcare workflow, the people delivering care, and the constraints they face.",
                  },
                  {
                    title: "Hands-on execution",
                    description: "Work alongside founders on product, operations, and the practical steps required to test a venture.",
                  },
                  {
                    title: "Regional relevance",
                    description: "Build for local clinical, regulatory, payment, and infrastructure realities from the outset.",
                  },
                ].map((item) => (
                  <article
                    key={item.title}
                    className="p-6 rounded-xl border border-white/[0.08] bg-[#0D1815] space-y-2.5"
                  >
                    <h3 className="font-display font-semibold text-lg text-[#F8FAFC]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#8FA39A] leading-[1.7]">{item.description}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOCUS AREAS (node graph) ──────────────────────────────────── */}
      <section className="py-24 bg-[#060B09] border-t border-white/[0.08]">
        <div className="container mx-auto px-6 sm:px-8 md:px-16">
          <NodeGraph />
        </div>
      </section>

      {/* ── SYNERGE PULSE (Operator Research + Briefs) ────────────────── */}
      <section className="py-24 bg-[#0D1815] border-t border-white/[0.08]">
        <div className="container mx-auto px-6 sm:px-8 md:px-16 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="label-mono">Care-System Economics</p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl text-[#F8FAFC] leading-[1.15]">
                Field economics across care and supply networks.
              </h2>
              <p className="text-sm text-[#C2D1CB] leading-relaxed">
                Primary research from active clinical and distribution settings. Founders and operators act on field evidence, not guesswork.
              </p>
            </div>
            <a
              href="/pulse"
              className="shrink-0 inline-flex items-center gap-1.5 font-mono text-xs text-[#2BE0B0] hover:text-[#5FF5CC] transition-colors uppercase tracking-wider"
            >
              View All Pulse <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Last-Mile Dispensing",
                detail: "Working-capital cycles, stock turnover, and continuity of chronic care at retail points.",
              },
              {
                label: "Upstream Supply & Liquidity",
                detail: "Distribution visibility, trade credit dynamics, and product integrity across the supply chain.",
              },
              {
                label: "Diagnostic Infrastructure",
                detail: "Testing capacity, referral handoffs, and quality discipline across clinical laboratories.",
              },
              {
                label: "Point-of-Care Workflows",
                detail: "Outpatient continuity, medicine availability, and clinical coordination inside care facilities.",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="p-5 rounded-xl bg-[#060B09] border border-white/[0.08] space-y-1.5"
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#2BE0B0]">{item.label}</p>
                <p className="text-xs text-[#8FA39A] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-white/[0.08] bg-[#060B09]">
            {ARTICLES.map((article) => (
              <a
                key={article.slug}
                href={`/pulse/${article.slug}`}
                className="group flex flex-col justify-between p-8 border-r border-b border-white/[0.08] hover:bg-white/[0.02] transition-colors relative min-h-[360px]"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#2BE0B0] font-semibold">
                      {article.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#8FA39A]">{article.readTime}</span>
                  </div>
                  <time className="block text-xs text-[#8FA39A]">{article.date}</time>

                  <h3 className="font-display font-semibold text-lg text-[#F2F6F4] group-hover:text-[#2BE0B0] transition-colors leading-[1.35]">
                    {article.title}
                  </h3>
                </div>

                <div className="pt-8 border-t border-white/[0.06] flex items-center justify-between mt-auto">
                  <p className="text-[11px] text-[#8FA39A]">{article.role}</p>

                  <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center group-hover:border-[#2BE0B0] group-hover:bg-[#2BE0B0]/10 transition-all duration-300">
                    <ArrowUpRight className="w-4 h-4 text-[#8FA39A] group-hover:text-[#2BE0B0] transition-colors" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

    </main>
  );
}
