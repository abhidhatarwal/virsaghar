import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-[11px] uppercase tracking-[0.24em] text-gold-dark">
        404 · Page Not Found
      </p>
      <h1 className="editorial-heading text-5xl sm:text-6xl font-medium">
        Lost Along the Path
      </h1>
      <p className="text-sm sm:text-base text-charcoal/75">
        The page you are looking for may have moved or been renamed. Let us guide you back to
        our Punjabi jutti collections.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href="/"
          className="px-7 py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] hover:bg-maroon transition-colors"
        >
          Return Home
        </Link>
        <Link
          href="/shop"
          className="px-7 py-3 border border-charcoal text-xs uppercase tracking-[0.18em] hover:bg-cream transition-colors"
        >
          Shop Juttis
        </Link>
      </div>
    </div>
  );
}
