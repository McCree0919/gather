import Image from "next/image";
import { ArrowUpRight, Check, MapPin } from "lucide-react";
import { budgetText, money, tagLabel } from "@/lib/formatting";
import type { Match } from "@/lib/types";

interface Props {
  venue: Match;
  selected: boolean;
  atLimit: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

export default function VenueCard({ venue, selected, atLimit, onToggle, onOpen }: Props) {
  const { name, id, pricing, neighborhood, rank } = venue;
  return <article className="venue" data-selected={selected}>
    <div className="venue-image">
      <Image src={`/venues/${id}.webp`} fill alt={`Illustration of ${name}`} loading={rank <= 3 ? "eager" : "lazy"} />
      <span className="rank" aria-label={`Rank ${rank}`}>#{rank}</span>
      <button className="compare-toggle" aria-label={`Compare ${name}`} aria-pressed={selected}
        disabled={!selected && atLimit} onClick={onToggle}
        title={!selected && atLimit ? "Remove a venue to compare another" : undefined}>
        <span className="check-box">{selected && <Check size={13} strokeWidth={3} aria-hidden />}</span>
        {selected ? "Selected" : "Compare"}
      </button>
    </div>
    <div className="venue-copy">
      <h3>{name}</h3>
      <p className="location"><MapPin size={15} aria-hidden />{neighborhood}<span>·</span>{venue.cuisine}</p>
      <div className="quote">
        <span><strong>{money(pricing.totalCents)}</strong> est. total</span>
        {venue.budgetStatus !== "unset" &&
          <span className="budget" data-status={venue.budgetStatus}>{budgetText(venue)}</span>}
      </div>
      <p className="reason">{venue.reason}</p>
      <ul className="tags">{venue.tags.map(tag => <li key={tag}>{tagLabel(tag)}</li>)}</ul>
      <button className="more" aria-label={`Spaces & cost breakdown for ${name}`} onClick={onOpen}>
        Spaces &amp; cost breakdown <ArrowUpRight size={17} aria-hidden />
      </button>
    </div>
  </article>;
}
