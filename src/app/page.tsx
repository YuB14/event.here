import { CategoryStage } from "@/components/landing/category-stage";
import { CityRows } from "@/components/landing/city-rows";
import { EventTape } from "@/components/landing/event-tape";
import { Finale } from "@/components/landing/finale";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LiveEvents } from "@/components/landing/live-events";
import { MotionControl } from "@/components/landing/motion-control";
import { UpcomingEvents } from "@/components/landing/upcoming-events";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getPublicEvents } from "@/features/events/queries";

export default async function HomePage() {
  const { live, upcoming } = await getPublicEvents();
  const events = [...live, ...upcoming];

  return (
    <>
      <SiteHeader />
      <main id="konten">
        <MotionControl>
          <Hero />
          <EventTape events={events} />
          {live.length > 0 && <LiveEvents events={live} />}
          <CategoryStage events={events} />
          <UpcomingEvents events={upcoming} />
          <CityRows events={events} />
          <HowItWorks />
          <Finale events={events} />
        </MotionControl>
      </main>
      <SiteFooter />
    </>
  );
}
