import Image from "next/image";
import { X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { budgetText, capitalize, money, tagLabel } from "@/lib/formatting";
import type { Brief, Match } from "@/lib/types";

function About() {
  return <>
    <Image src="/beacon-hill.webp" alt="" width={1300} height={433} className="neighborhood-sketch" />
    <h2 id="info-heading">How Gather works</h2>
    <ol className="steps">
      <li><strong>Choose an event brief.</strong> Try five sample events across 25 fictional Boston venues. For a guest range, we use the larger number.</li>
      <li><strong>Explore the matches.</strong> Each venue has every must-have and a single space big enough for your layout. We recommend the smallest room that fits.</li>
      <li><strong>See the full estimate.</strong> We add service to the day’s minimum, then tax both. Lower totals come first, with a closer room fit breaking ties. Over-budget options stay visible.</li>
      <li><strong>Compare your picks.</strong> Select two or three venues to view rooms, features and fees side by side.</li>
    </ol>
    <p className="fine-print">The photos are AI illustrations. Gather doesn’t check availability or take bookings.</p>
  </>;
}

function Details({ venue, day }: { venue: Match; day: Brief["day"] }) {
  const { pricing: cost } = venue;
  return <>
    <Image className="detail-photo" src={`/venues/${venue.id}.webp`} alt="" width={756} height={500} />
    <h2 id="info-heading">{venue.name}</h2>
    <p>{venue.reason}</p>
    <ul className="tags">{venue.tags.map(tag => <li key={tag}>{tagLabel(tag)}</li>)}</ul>
    <h3>Cost breakdown</h3>
    <dl className="breakdown">
      <div><dt>{capitalize(day)} minimum</dt><dd>{money(cost.minimumCents)}</dd></div>
      <div><dt>Service charge ({venue.serviceChargePct}%)</dt><dd>{money(cost.serviceChargeCents)}</dd></div>
      <div><dt>Tax ({venue.taxPct}% on minimum + service)</dt><dd>{money(cost.taxCents)}</dd></div>
      <div><dt>Estimated total</dt><dd>{money(cost.totalCents)}</dd></div>
    </dl>
    <p className="detail-budget" data-status={venue.budgetStatus}>{budgetText(venue)}</p>
    <h3>Spaces</h3>
    <ul className="spaces">{venue.spaces.map(space => <li key={space.name}>
      <div>{space.name}{space.name === venue.recommendedSpace.name && <span>Best fit</span>}</div>
      <span>{space.seatedCapacity} seated · {space.standingCapacity} standing</span>
    </li>)}</ul>
    <p className="fine-print">Amenities apply to the venue. Spending above the minimum can increase the final cost.</p>
  </>;
}

export default function InfoDialog({ venue, day, onClose }: {
  venue?: Match; day: Brief["day"]; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="info" aria-labelledby="info-heading"
    onCancel={e => { e.preventDefault(); onClose(); }}
    onClick={e => { if (e.currentTarget === e.target) onClose(); }}>
    <button className="close" aria-label="Close" onClick={onClose}><X size={20} aria-hidden /></button>
    <div className="info-scroll" tabIndex={0} role="region" aria-labelledby="info-heading">
      {venue ? <Details venue={venue} day={day} /> : <About />}
    </div>
  </dialog>;
}
