import { Link } from "react-router-dom";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";
import { AppIcon } from "@/components/tools/app-icon";
import { Reveal, RevealItem } from "@/components/tools/reveal";
import { HeadlineWords } from "@/components/tools/headline-words";
import { Marquee } from "./marquee";
import { DayColumnSet } from "./showcase";

/**
 * The welcome page's body — every visit to `/` shows it, and "Start planning"
 * goes to the planner at `/plan`. No auth, no demo — the tool shape stays
 * intact (auth-and-navigation §0).
 *
 * Under the words, the app's own day columns drift past. It is the journal
 * template's welcome shape with the one change this app needs: a single
 * "Start planning" instead of the demo + sign-in pair, because neither of
 * those exists here.
 *
 * The columns are a FIELD, not a strip: they stretch to every pixel left under
 * the words and run off the bottom edge, so the page reads as a week that
 * keeps going rather than a band floating on empty canvas.
 */
export function WelcomeScreen() {
  return (
    // A definite height, not a minimum: `flex-1` on the field below only gets a
    // budget to clip against if this box knows how tall it is. With `min-h` the
    // box grew to fit the columns and the page started scrolling.
    //
    // Height budget: 3.5rem sticky header + the canvas's own 2.5rem top
    // padding. Its bottom padding is cancelled by `-mb-10` so the field runs to
    // the viewport edge instead of stopping 40px short of it.
    <div className="-mb-10 flex min-h-[calc(100svh-3.5rem-2.5rem)] flex-col">
      <Reveal immediate>
        <RevealItem>
          {/* The canvas already adds 2.5rem above this, so `pt` here is on top
              of that. `pb` is the breathing room between the words and the
              field — the thing most worth keeping generous. */}
          <div className="flex shrink-0 flex-col items-center gap-5 px-4 pb-12 pt-4 text-center sm:gap-6 sm:pb-16 sm:pt-8 [@media(max-height:900px)]:gap-4 [@media(max-height:900px)]:pb-8 [@media(max-height:900px)]:pt-0">
            <AppIcon bare icon={<NatalChartIcon size={52} />} className="[@media(max-height:800px)]:hidden" />
            <h1 className="type-h1 font-headline font-home-title tracking-[0.06em] text-balance">ÓRBITA</h1>
            <p className="hero-tagline max-w-md text-pretty text-lg text-white/70">
              <HeadlineWords text="Sua agenda guiada pelo céu do dia e pelo seu mapa astral." />
            </p>
            {/* Full width on a phone so the tap target keeps its 44px height;
                auto width from `sm` up, where a wide button looks stranded. */}
            <Button
              size="lg"
              asChild
              className="mt-1 h-11 w-full max-w-[320px] bg-white text-[color:var(--tint-pill-text)] shadow-lg hover:bg-white/90 sm:w-auto"
            >
              <Link to="/plan">Monte seu planner astrológico personalizado</Link>
            </Button>
          </div>
        </RevealItem>
      </Reveal>

      {/* Break out of the canvas's centred column so the row runs off both
          edges, which is what makes it read as endless. `flex-1` takes the rest
          of the height. The bottom padding is the point: without it the columns
          sit flush on the viewport edge and the day totals look cropped rather
          than finished. The `min-h` floor stops the field collapsing to nothing
          on a very short window — the page scrolls instead, which is the better
          of the two bad options. */}
      <div className="relative left-1/2 min-h-[21rem] w-screen flex-1 sm:min-h-[24.5rem] -translate-x-1/2 overflow-x-clip pb-10 sm:pb-14">
        {/* Four copies: one set of seven columns is ~2016px, and the track has
            to still cover the screen after sliding a whole copy away. Two left
            blank canvas on the right at the end of every pass. */}
        <Marquee fill copies={4} durationSeconds={90}>
          <DayColumnSet />
        </Marquee>
      </div>
    </div>
  );
}
