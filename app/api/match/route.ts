import { matchVenues } from "../../../lib/match";
import { BriefValidationError, parseBrief } from "../../../lib/validation";
import catalog from "../../../venues.json";

export async function POST(request: Request): Promise<Response> {
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON body." }, { status: 400 });
  }

  try {
    const brief = parseBrief(input);
    return Response.json(matchVenues(brief, catalog.venues));
  } catch (error) {
    if (error instanceof BriefValidationError) {
      return Response.json({ error: error.message }, { status: 400 });
    }
    console.error("Venue matching failed", error);
    return Response.json({ error: "Unable to match venues. Please try again." }, { status: 500 });
  }
}
