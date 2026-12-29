"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight, CircleHelp, Columns3, LayoutGrid, List, MapPin, X } from "lucide-react";
import type { Brief, Match, MatchResponse } from "@/lib/types";
import BriefSelector from "./BriefSelector";
import Comparison from "./Comparison";
import InfoDialog from "./InfoDialog";
import VenueCard from "./VenueCard";

type Modal = "about" | "compare" | Match | null;

export default function VenueFinder({ briefs }: { briefs: Brief[] }) {
  const [brief, setBrief] = useState(briefs[0]);
  const [modal, setModal] = useState<Modal>(null);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filtered, setFiltered] = useState(false);
  const [result, setResult] = useState<MatchResponse | "error" | null>(null);
  const [retry, setRetry] = useState(0);
  const [picks, setPicks] = useState<Match[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(brief),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Request failed");
        const data: MatchResponse = await response.json();
        if (!controller.signal.aborted) setResult(data);
      } catch {
        if (!controller.signal.aborted) setResult("error");
      }
    }
    load();
    return () => controller.abort();
  }, [brief, retry]);

  const matches = result && result !== "error" ? result.matches : [];
  const within = matches.filter(venue => venue.budgetStatus === "under" || venue.budgetStatus === "exact");
  const shown = filtered ? within : matches;
  const ready = result && result !== "error";

  function switchBrief(next: Brief) {
    if (next.id === brief.id) return;
    setBrief(next);
    setPicks([]);
    setResult(null);
    setFiltered(false);
  }

  function closeAndFocusResults() {
    setModal(null);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  function remove(id: string) {
    if (modal === "compare" && picks.length <= 2) closeAndFocusResults();
    setPicks(items => items.filter(item => item.id !== id));
  }

  function clear() {
    setPicks([]);
    closeAndFocusResults();
  }

  return <>
    <a href="#matches" className="skip">Skip to matches</a>
    <header className="masthead">
      <div className="wrap flex items-center justify-between">
        <div className="logo flex items-center">
          <Image src="/icon.svg" width={34} height={34} alt="" />Gather
        </div>
        <div className="navigation flex items-center">
          <span><MapPin size={17} aria-hidden />Boston, MA</span>
          <button onClick={() => setModal("about")}><CircleHelp size={17} aria-hidden />How it works</button>
        </div>
      </div>
    </header>
    <main className="wrap">
      <div className="hero">
        <h1>Find the perfect<br />place to <em>gather.</em></h1>
        <Image src="/boston.webp" width={2172} height={724} className="skyline" alt="" preload />
      </div>
      <BriefSelector briefs={briefs} active={brief} onChange={switchBrief} />

      <section className="results" aria-labelledby="matches" aria-busy={!result}>
        <div className="toolbar flex items-center justify-between">
          <div className="result-count flex items-center">
            <h2 id="matches" ref={heading} tabIndex={-1} aria-live="polite">
              {ready ? `${shown.length} venue ${shown.length === 1 ? "match" : "matches"}` : "Venue matches"}
            </h2>
            {ready && brief.budget != null && matches.length > 0 &&
              <span className="count-note">{within.length || "None"} within budget</span>}
          </div>
          <div className="controls flex items-center">
            {ready && brief.budget != null && within.length > 0 && within.length < matches.length &&
              <button className="filter" role="switch" aria-checked={filtered} onClick={() => setFiltered(value => !value)}>
                <span className="switch" aria-hidden />Within budget only
              </button>}
            <div className="views flex items-center" role="group" aria-label="Result layout">
              <button title="Grid view" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid size={18} /></button>
              <button title="List view" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={19} /></button>
            </div>
          </div>
        </div>
        {ready && <p className="price-note">Ranked by lowest total, including service and tax.{typeof brief.guests === "string" && ` Each space fits ${result.guestCountUsed} guests.`}</p>}
        {!result && <div className="cards" role="status">
          <span className="sr-only">Finding venues…</span>{[1, 2, 3].map(i => <div key={i} className="skeleton" />)}
        </div>}
        {result === "error" && <div className="empty" role="alert">We couldn’t load the venues.
          <button onClick={() => { setResult(null); setRetry(n => n + 1); }}>Try again</button></div>}
        {ready && !shown.length && <p className="empty">No venues meet all of these requirements. Try a different event brief.</p>}
        <div className={`cards ${view === "list" ? "list" : ""}`}>
          {shown.map(venue => {
            const selected = picks.some(item => item.id === venue.id);
            return <VenueCard key={venue.id} venue={venue} selected={selected} atLimit={picks.length >= 3}
              onToggle={() => selected ? remove(venue.id) : setPicks(items => [...items, venue])}
              onOpen={() => setModal(venue)} />;
          })}
        </div>
      </section>
    </main>
    <footer className="wrap credits">
      <span>Gather · Boston, MA</span><span>Fictional venues · AI-generated imagery</span>
    </footer>
    {picks.length > 0 && <aside className="tray" aria-label="Selected venues">
      <div className="wrap flex items-center">
        <div className="thumbs flex">
          {picks.map(v => <button key={v.id} title={`Remove ${v.name}`} aria-label={`Deselect ${v.name}`} onClick={() => remove(v.id)}>
            <Image src={`/venues/${v.id}.webp`} width={52} height={52} alt="" />
            <X size={16} aria-hidden />
          </button>)}
        </div>
        <div className="tray-count" aria-live="polite">
          <strong>{picks.length} of 3 selected</strong>
          <span>{picks.length === 1 ? "Choose one more to compare" : picks.length === 3 ? "Remove one to select another" : "Room for one more"}</span>
        </div>
        <button className="clear" onClick={clear}>Clear all</button>
        <button className="primary" aria-label="Compare venues" disabled={picks.length < 2} onClick={() => setModal("compare")}>
          <Columns3 size={17} aria-hidden />Compare<ArrowRight size={17} aria-hidden />
        </button>
      </div>
    </aside>}
    {modal === "compare" && <Comparison venues={picks} onClose={() => setModal(null)} onRemove={remove} onClear={clear} />}
    {modal && modal !== "compare" && <InfoDialog venue={modal === "about" ? undefined : modal}
      day={brief.day} onClose={() => setModal(null)} />}
  </>;
}
