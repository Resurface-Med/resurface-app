import Wave from "../ui/Wave";
import { h1 } from "../ui/theme";

const band = { maxWidth: 760, margin: "0 auto", padding: "0 clamp(20px, 3vw, 40px)", width: "100%" };

const COPY = {
  Notes: {
    lead: "Coming very soon",
    body: "In-depth notes on the topics that come up most, written for how you revise here. They’ll sit beside the questions you’ve been practising.",
  },
  Mocks: {
    lead: "Coming very soon",
    body: "Full timed papers in the style of the real exam. Marked when you hand in, so you can see where you stand before the day.",
  },
};

/** Tease page for a nav item that is nearly ready (Notes, Mocks). */
export default function ComingSoonView({ title }) {
  const copy = COPY[title] || { lead: "Coming very soon", body: "This is nearly ready." };
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "var(--app-vh)" }}>
      <div className="page-band" style={{ ...band, paddingTop: "clamp(22px, 3.6vh, 36px)", paddingBottom: "clamp(18px, 2.8vh, 28px)" }}>
        <h1 data-in="left" style={{ ...h1, margin: 0, "--i": 0 }}>{title}</h1>
        <p className="soon-lead" data-in="left" style={{ "--i": 1 }}>{copy.lead}</p>
      </div>
      <Wave from="transparent" to="var(--c-card-solid)" />
      <div style={{ background: "var(--c-card-solid)", flex: 1 }}>
        <div style={{ ...band, paddingTop: "clamp(28px, 4vh, 48px)", paddingBottom: 64 }}>
          <p className="soon-body" data-in="rise" style={{ "--i": 2 }}>{copy.body}</p>
        </div>
      </div>
    </div>
  );
}
