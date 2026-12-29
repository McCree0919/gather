import { CalendarDays, CakeSlice, ChevronDown, GraduationCap, Martini, PartyPopper,
  Sparkle, UsersRound, Wallet, Utensils, Wine, type LucideIcon } from "lucide-react";
import { capitalize, money, tagLabel } from "@/lib/formatting";
import type { Brief } from "@/lib/types";

const occasions: Record<string, LucideIcon> = {
  b1: CakeSlice, b2: Martini, b3: GraduationCap, b4: Wine, b5: PartyPopper,
};

function Field({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return <div className="brief-field">
    <dt><Icon size={17} aria-hidden />{label}</dt>
    <dd>{value}</dd>
  </div>;
}

interface Props {
  briefs: Brief[];
  active: Brief;
  onChange: (brief: Brief) => void;
}

export default function BriefSelector({ briefs, active, onChange }: Props) {
  const Icon = occasions[active.id] ?? PartyPopper;
  return <section className="brief-strip" aria-label="Event requirements">
    <label className="brief-choice">
      <Icon className="occasion-icon" strokeWidth={1.6} aria-hidden />
      <span><span className="caption">Event brief</span>
        <span className="occasion">{capitalize(active.occasion)}</span>
      </span>
      <ChevronDown className="choice-caret" size={19} aria-hidden />
      <select className="overlay-select" aria-label="Event brief" value={active.id}
        onChange={event => {
          const next = briefs.find(b => b.id === event.target.value);
          if (next) onChange(next);
        }}>
        {briefs.map(brief => <option key={brief.id} value={brief.id}>{capitalize(brief.occasion)}</option>)}
      </select>
    </label>
    <dl>
      <Field icon={UsersRound} label="Guests" value={String(active.guests).replace(" to ", "–")} />
      <Field icon={CalendarDays} label="Day" value={capitalize(active.day)} />
      <Field icon={active.style === "seated dinner" ? Utensils : Martini} label="Style" value={capitalize(active.style)} />
      <Field icon={Wallet} label="Budget" value={active.budget == null ? "No budget set" : money(active.budget * 100)} />
      <Field icon={Sparkle} label="Must-have" value={active.mustHaves.map(tagLabel).join(", ")} />
    </dl>
  </section>;
}
