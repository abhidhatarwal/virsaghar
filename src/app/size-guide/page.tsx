import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Size Guide",
  description:
    "How to measure your feet at home and select your Indian Punjabi jutti size at VIRSA GHAR.",
};

export default async function SizeGuidePage() {
  const settings = await getSiteSettings();
  const cleanWa = settings.whatsapp_number.replace(/[^\d]/g, "");

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="space-y-2 border-b border-beige pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Fit & Measurements
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Punjabi Jutti Size Guide
        </h1>
        <p className="text-sm text-charcoal/75">
          Follow our home measurement instructions to choose a comfortable fit across Indian
          sizes 3 to 10.
        </p>
      </div>

      {!settings.size_chart_verified && (
        <div className="p-4 bg-cream border border-gold/60 text-xs text-charcoal/85 leading-relaxed">
          <strong>Configuration Notice:</strong> Centimetre values in this table are marked for
          brand verification in the Admin Dashboard so only verified workshop measurements are
          published.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-cream border border-beige space-y-3">
          <h2 className="editorial-heading text-2xl font-medium">
            Measuring Your Foot at Home
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-charcoal/85">
            <li>Place an A4 sheet of paper flat against a wall on a hard floor.</li>
            <li>Stand barefoot with your heel gently resting against the wall.</li>
            <li>Mark the tip of your longest toe on the paper with a pen held upright.</li>
            <li>Measure from the wall edge to the mark in centimetres for both feet.</li>
            <li>Always use the longer foot measurement when selecting your size.</li>
          </ol>
        </div>

        <div className="p-6 bg-cream border border-beige space-y-3">
          <h2 className="editorial-heading text-2xl font-medium">Fit Guidance</h2>
          <ul className="space-y-2 text-sm text-charcoal/85 list-disc pl-5">
            <li>
              Traditional Punjabi juttis have a symmetric profile that moulds naturally to your
              left and right foot shape over initial wears.
            </li>
            <li>
              If you have a wide forefoot or high instep, reach out to our team before ordering
              heavily embroidered bridal styles.
            </li>
          </ul>
          <div className="pt-2">
            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                "Hello VIRSA GHAR, I would like sizing assistance before placing an order."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-5 py-2.5 bg-maroon text-ivory text-xs uppercase tracking-[0.16em]"
            >
              Ask for Size Assistance on WhatsApp
            </a>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-beige">
        <table className="w-full text-sm text-left">
          <thead className="bg-cream border-b border-beige text-xs uppercase tracking-[0.14em]">
            <tr>
              <th className="py-3.5 px-4">Indian Size</th>
              <th className="py-3.5 px-4">UK Size</th>
              <th className="py-3.5 px-4">EU Size</th>
              <th className="py-3.5 px-4">Foot Length (cm)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige">
            {settings.size_chart.map((row) => (
              <tr key={row.in_size} className="hover:bg-cream/40">
                <td className="py-3 px-4 font-semibold">{row.in_size}</td>
                <td className="py-3 px-4">{row.uk_size}</td>
                <td className="py-3 px-4">{row.eu_size}</td>
                <td className="py-3 px-4 text-charcoal/80">{row.foot_length_cm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
