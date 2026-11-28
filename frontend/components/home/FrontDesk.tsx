import { LogoMark } from "@/components/public/Logo";

// Example data. One gym, one morning, told the same way everywhere in the preview.
const CHECK_INS = [
  { time: "6:02 AM", name: "Sarah Chen", plan: "Monthly Unlimited" },
  { time: "6:05 AM", name: "Marcus Webb", plan: "10-class pack · 7 left" },
  { time: "6:11 AM", name: "Priya Nair", plan: "Monthly Unlimited" },
  { time: "6:14 AM", name: "Tom Alvarez", plan: "Drop-in · paid cash" },
  { time: "6:20 AM", name: "Lena Kowalski", plan: "Monthly Unlimited" },
];

const DRAWER = [
  { k: "Cash logged", v: "$73.00" },
  { k: "Card, to your Stripe", v: "$447.00" },
  { k: "Receipts to review", v: "1" },
];

/** The hero's product view: the front-desk screen on a weekday morning, with a member key card on its edge. */
export function FrontDesk() {
  return (
    <figure className="home-desk" data-desk>
      <div className="home-window" role="img" aria-label="Example front-desk screen: five members checked in this morning and the cash drawer total">
        <div className="home-window-bar" aria-hidden="true">
          <span className="flex items-center gap-2">
            <LogoMark className="h-4 w-4 text-brand" /> Iron Pulse Boxing
          </span>
          <span className="text-muted-foreground">Front desk · Tuesday</span>
        </div>
        <div className="home-window-body" aria-hidden="true">
          <section>
            <p className="home-window-title">Checked in this morning <span className="home-mono">5</span></p>
            <ul className="home-checkins">
              {CHECK_INS.map((c) => (
                <li key={c.name}>
                  <span className="home-mono">{c.time}</span>
                  <span className="font-medium text-foreground">{c.name}</span>
                  <span className="home-checkin-plan">{c.plan}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="home-drawer">
            <p className="home-window-title">Till</p>
            <p className="home-figure">$520.00</p>
            <p className="text-sm text-muted-foreground">Taken since opening</p>
            <dl>
              {DRAWER.map((d) => (
                <div key={d.k}>
                  <dt>{d.k}</dt>
                  <dd>{d.v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>

      <div className="home-keycard" aria-hidden="true">
        <div className="flex items-center justify-between">
          <LogoMark className="h-5 w-5" />
          <span className="home-keycard-chip" />
        </div>
        <div>
          <p className="text-[15px] font-medium">Sarah Chen</p>
          <p className="home-keycard-meta">Member 0412<span> · Monthly Unlimited</span></p>
        </div>
      </div>
      <figcaption className="home-note">Example gym and members</figcaption>
    </figure>
  );
}
