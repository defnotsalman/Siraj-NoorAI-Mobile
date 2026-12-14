import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

// Lightweight hero. The previous version ran 32 infinite framer-motion
// particles, scroll parallax, mouse-tilt springs and several large
// animated blurs at all times — on a phone that kept the GPU busy even
// while scrolling past it, which made the whole Home tab feel stuck.
// This version is static except for a one-time fade-in.
function Hero() {
  return (
    <section className="text-center mt-12 md:mt-20 px-4 relative max-w-5xl mx-auto select-none">
      {/* Soft static glow behind the title (no animation, no large blur) */}
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[520px] h-[180px] rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 70%)",
        }}
      />

      <div className="relative z-10 fade-in">
        <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tight mb-6 text-transparent bg-clip-text bg-gradient-to-b from-palm-800 via-palm-600 to-gold-500 dark:from-amber-100 dark:via-amber-300 dark:to-amber-500">
          SIRAAJ
        </h1>
        <div className="brand-urdu text-4xl sm:text-5xl text-gold-500 -mt-4 mb-2" dir="rtl" lang="ur">سراج</div>

        <p className="mt-6 text-xl md:text-2xl max-w-3xl mx-auto text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
          Kahaniyon, Quran aur duaon ke saath seekhne ka safar.{" "}
          <span className="text-palm-700 dark:text-amber-200/90 font-semibold">
            Suno, parho, aur Noor se sawal poochho.
          </span>
        </p>

        <div className="mt-10">
          <Link
            to="/stories"
            className="inline-flex items-center gap-3 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xl font-black px-10 py-5 rounded-full transition-colors duration-300 shadow-[0_10px_30px_-10px_rgba(245,158,11,0.6)]"
          >
            <Sparkles className="w-6 h-6" />
            <span>Kahaniyan Shuru Karo</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Hero;
