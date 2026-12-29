"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Minus, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { budgetText, money, tagLabel } from "@/lib/formatting";
import type { Match, Space } from "@/lib/types";
import styles from "./Comparison.module.css";

interface ComparisonProps {
  venues: Match[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

function Room({ space }: { space: Space }) {
  return (
    <div className={styles.room}>
      <strong>{space.name}</strong>
      <span>{space.seatedCapacity} seated · {space.standingCapacity} standing</span>
    </div>
  );
}

function OtherRooms({ venue }: { venue: Match }) {
  const others = venue.spaces.filter((space) => space.name !== venue.recommendedSpace.name);
  return others.length
    ? others.map((space) => <Room key={space.name} space={space} />)
    : <span className={styles.muted}>None listed</span>;
}

export default function Comparison({ venues, onClose, onRemove, onClear }: ComparisonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [lastPair, setLastPair] = useState(false);
  const lowest = Math.min(...venues.map((v) => v.pricing.totalCents));
  const hasPriceSpread = venues.some((v) => v.pricing.totalCents !== lowest);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    close.current?.focus({ preventScroll: true });
    return () => modal.close();
  }, []);

  function row(label: string, content: (venue: Match) => ReactNode) {
    return (
      <tr>
        <th scope="row" className={styles.rowLabel}>{label}</th>
        {venues.map((venue) => (
          <td key={venue.id}>
            <span className={styles.mobileLabel}>{label}</span>
            {content(venue)}
          </td>
        ))}
      </tr>
    );
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="comparison-title"
      data-count={venues.length}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.sheet}>
        <div className={styles.header}>
          <h2 id="comparison-title">Compare venues</h2>
          <button type="button" className={styles.clear} onClick={onClear}>Clear all</button>
          <button
            type="button"
            ref={close}
            className={styles.round}
            aria-label="Close comparison"
            onClick={onClose}
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <div
          ref={scroller}
          className={styles.scroll}
          role="region"
          aria-label="Venue comparison"
          tabIndex={0}
          onScroll={({ currentTarget: el }) =>
            setLastPair(el.scrollLeft > (el.scrollWidth - el.clientWidth) / 2)
          }
        >
          <table aria-labelledby="comparison-title">
            <thead>
              <tr>
                <th scope="col" className={styles.rowLabel}>Venue</th>
                {venues.map((venue) => (
                  <th scope="col" key={venue.id} aria-label={venue.name}>
                    <div className={styles.photo}>
                      <Image src={`/venues/${venue.id}.webp`} alt="" fill unoptimized />
                      <button
                        type="button"
                        className={styles.remove}
                        aria-label={`Remove ${venue.name}`}
                        onClick={() => {
                          close.current?.focus({ preventScroll: true });
                          onRemove(venue.id);
                        }}
                      >
                        <Minus size={14} aria-hidden /> Remove
                      </button>
                    </div>
                    <span className={styles.name}>{venue.name}</span>
                    <span className={styles.muted}>{venue.neighborhood} · {venue.cuisine}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {row("Est. total", (v) => (
                <>
                  <div className={styles.price}>
                    {money(v.pricing.totalCents)}
                    {hasPriceSpread && v.pricing.totalCents === lowest &&
                      <span className={styles.lowest}>Lowest</span>}
                  </div>
                  <span className={styles.budget} data-status={v.budgetStatus}>{budgetText(v)}</span>
                </>
              ))}
              {row("Minimum spend", (v) => money(v.pricing.minimumCents))}
              {row("Service charge", (v) => (
                <>{money(v.pricing.serviceChargeCents)} <span className={styles.muted}>({v.serviceChargePct}%)</span></>
              ))}
              {row("Tax", (v) => (
                <>{money(v.pricing.taxCents)} <span className={styles.muted}>({v.taxPct}%)</span></>
              ))}
              {row("Best-fit space", (v) => <Room space={v.recommendedSpace} />)}
              {row("Other spaces", (v) => <OtherRooms venue={v} />)}
              {row("Amenities", (v) => (
                <ul className={styles.tags}>
                  {v.tags.map((tag) => <li key={tag}>{tagLabel(tag)}</li>)}
                </ul>
              ))}
              {row("Why it fits", (v) => v.reason)}
            </tbody>
          </table>
        </div>

        <div className={styles.footer}>
          <p className={styles.note}>Tax applies to the minimum spend plus the service charge.</p>
          {venues.length === 3 && (
            <div className={styles.pager}>
              <button
                type="button"
                className={styles.round}
                aria-label="Previous venues"
                disabled={!lastPair}
                onClick={() => scroller.current?.scrollTo({ left: 0 })}
              >
                <ArrowLeft size={17} aria-hidden />
              </button>
              <span aria-live="polite">{lastPair ? "2–3" : "1–2"} of 3</span>
              <button
                type="button"
                className={styles.round}
                aria-label="Next venues"
                disabled={lastPair}
                onClick={() => scroller.current?.scrollTo({ left: scroller.current.scrollWidth })}
              >
                <ArrowRight size={17} aria-hidden />
              </button>
            </div>
          )}
          <button type="button" className={styles.back} onClick={onClose}>
            {venues.length === 2 ? "Add a venue" : "Back to results"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
