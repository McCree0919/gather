import { briefs } from "@/briefs.json";
import { parseBrief } from "@/lib/validation";
import VenueFinder from "@/components/VenueFinder";

export default function Home() {
  return <VenueFinder briefs={briefs.map(parseBrief)} />;
}
