import { useEffect, useMemo, useState } from "react";
import { Gift, PartyPopper, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "@/lib/api";

type Prize = { key: string; label: string; weight: number };
type Result = { reference: string; prizeKey: string; prizeLabel: string; outcome: "won" | "try_again"; whatsappNumber: string };
const fallbackPrizes: Prize[] = [
  { key: "try_again", label: "Try Again", weight: 99.9 },
  { key: "ats_cv", label: "Free ATS Professional CV", weight: 0 },
  { key: "tin", label: "Free TIN Certificate assistance", weight: 0.05 },
  { key: "birth_certificate", label: "Free Birth Certificate assistance", weight: 0 },
  { key: "cover_letter", label: "Free Cover Letter", weight: 0.05 },
  { key: "job_application", label: "Free Job Application", weight: 0 },
  { key: "nida", label: "Free NIDA Softcopy assistance", weight: 0 },
  { key: "ajira", label: "Free Ajira Portal Account assistance", weight: 0 },
  { key: "taesa", label: "Free TAESA Account assistance", weight: 0 },
  { key: "bando", label: "Free 1,000 Bando", weight: 0 },
];
const colors = ["#f5d36d", "#176b43", "#c72d36", "#e7a93e", "#237a50", "#bd2835", "#f5d36d", "#176b43", "#c72d36", "#237a50"];
export default function ChristmasChallenge() {
  const [enabled, setEnabled] = useState(false);
  const [prizes, setPrizes] = useState(fallbackPrizes);
  const [busy, setBusy] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [alreadyPlayed, setAlreadyPlayed] = useState(false);
  const segmentAngle = 360 / prizes.length;
  const segments = useMemo(() => prizes.map((prize, index) => `${colors[index % colors.length]} ${index * segmentAngle}deg ${(index + 1) * segmentAngle}deg`).join(", "), [prizes, segmentAngle]);
  useEffect(() => {
    let alive = true;
    api<{ enabled: boolean; prizes: Prize[] }>("/api/gm/challenge/settings").then(data => {
      if (!alive) return;
      setEnabled(data.enabled);
      if (data.prizes?.length) setPrizes(data.prizes);
    }).catch(() => { if (alive) setEnabled(false); });
    return () => { alive = false; };
  }, []);
  if (!enabled) return null;
  async function spin() {
    if (busy || result || alreadyPlayed) return;
    setBusy(true); setError("");
    try {
      const outcome = await api<Result>("/api/gm/challenge/spin", { method: "POST", body: "{}" });
      const index = Math.max(0, prizes.findIndex(prize => prize.key === outcome.prizeKey));
      const segmentCenter = index * segmentAngle + segmentAngle / 2;
      const target = 360 - segmentCenter;
      const current = rotation % 360;
      const next = rotation + 360 * 6 + ((target - current + 360) % 360);
      setRotation(next);
      window.setTimeout(() => { setResult(outcome); setBusy(false); setAlreadyPlayed(true); }, 5200);
    } catch (reason) {
      setBusy(false);
      if (reason instanceof Error && /already used/i.test(reason.message)) setAlreadyPlayed(true);
      setError(reason instanceof Error ? reason.message : "The spin could not be completed. Please try again.");
    }
  }
  const claimText = result ? `Hello Get Mchongo! I won ${result.prizeLabel}. My winning reference is ${result.reference}. I have attached a screenshot of my winning result.` : "";
  const whatsappUrl = result ? `https://wa.me/${result.whatsappNumber}?text=${encodeURIComponent(claimText)}` : "#";
  return <section className="christmas-challenge" aria-labelledby="christmas-challenge-title">
    <div className="christmas-challenge-inner">
      <div className="christmas-challenge-copy">
        <span className="christmas-kicker"><Sparkles size={14} /> THE FESTIVE SEASON SPECIAL</span>
        <h2 id="christmas-challenge-title">Christmas Michongo <em>Spinning Challenge</em></h2>
        <p>Give the wheel a spin for a chance to win useful services and festive surprises.</p>
        <div className="christmas-trust"><span><Gift size={15} /> Exciting prizes</span><span><ShieldCheck size={15} /> One spin per browser per round</span></div>
      </div>
      <div className="christmas-game">
        <div className="christmas-wheel-frame">
          <span className="christmas-wheel-pointer" aria-hidden="true" />
          <div className={`christmas-wheel ${busy ? "is-spinning" : ""}`} style={{ background: `conic-gradient(${segments})`, transform: `rotate(${rotation}deg)` }} aria-label="Prize wheel showing all prizes; only Cover Letter and TIN can be won">
            {prizes.map((prize, index) => <span className="christmas-wheel-label" key={prize.key} style={{ transform: `rotate(${index * segmentAngle + segmentAngle / 2}deg) translateY(-78px) rotate(-${index * segmentAngle + segmentAngle / 2}deg)` }}>{prize.label.replace("Free ", "").replace(" assistance", "").slice(0, 17)}</span>)}
            <span className="christmas-wheel-hub"><Gift size={25} /></span>
          </div>
        </div>
        {!result ? <button className="christmas-spin-button" type="button" onClick={() => void spin()} disabled={busy || alreadyPlayed}>{busy ? "The wheel is spinning…" : alreadyPlayed ? "Spin already used" : "SPIN & WIN"}</button> : <div className="christmas-result" role="status">
          <span className="christmas-result-icon">{result.outcome === "won" ? <PartyPopper size={22} /> : <Sparkles size={22} />}</span>
          <strong>{result.outcome === "won" ? "Congratulations! You won" : "Better luck next time!"}</strong>
          <span>{result.prizeLabel}</span>
          {result.outcome === "won" && <><code>{result.reference}</code><small>Save this reference and screenshot this result.</small><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="christmas-claim-button">Claim on WhatsApp</a><small>Send your reference number and attach this screenshot in WhatsApp.</small></>}
        </div>}
        {error && <p className="christmas-error" role="alert">{error}</p>}
        <p className="christmas-terms">One spin per browser per round. Only Free Cover Letter and Free TIN Certificate assistance can be won (0.05% chance each); all other prizes are displayed but have zero winning chance. Winning claims are subject to admin verification. Government-service assistance does not guarantee official issuance or waive government fees.</p>
      </div>
    </div>
  </section>;
}
