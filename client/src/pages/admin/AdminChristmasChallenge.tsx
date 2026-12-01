import { useEffect, useState } from "react";
import { api } from "@/lib/api";
type Spin = { id: number; reference: string; prizeLabel: string; outcome: "won" | "try_again"; status: string; createdAt: string };
type Data = { enabled: boolean; totalSpins: number; totalWinners: number; spins: Spin[] };
export default function AdminChristmasChallenge() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  async function refresh() { try { setData(await api<Data>("/api/gm/challenge/admin")); setError(""); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load challenge records."); } }
  useEffect(() => { void refresh(); }, []);
  async function update(path: string, body: unknown) { setError(""); try { await api(path, { method: "PATCH", body: JSON.stringify(body) }); await refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save changes."); } }
  return <div className="christmas-admin">
    <div className="admin-page-title"><div><span className="eyebrow muted-eyebrow">PROMOTION CONTROL</span><h1>Christmas Michongo Challenge</h1><p>Review winning references and manage prize claims.</p></div><button className={`secondary-button ${data?.enabled ? "" : "christmas-enable"}`} onClick={() => void update("/api/gm/challenge/admin/settings", { enabled: !data?.enabled })}>{data?.enabled ? "Pause campaign" : "Enable campaign"}</button></div>
    {error && <p className="admin-alert error-alert">{error}</p>}
    <div className="overview-stats"><div className="overview-stat"><span className="stat-label">Total spins</span><strong>{data?.totalSpins ?? "—"}</strong><small>Recorded on server</small></div><div className="overview-stat"><span className="stat-label">Winning spins</span><strong>{data?.totalWinners ?? "—"}</strong><small>All winning outcomes</small></div><div className="overview-stat"><span className="stat-label">Pending claims</span><strong>{data?.spins.filter(item => item.status === "pending").length ?? "—"}</strong><small>Awaiting your verification</small></div></div>
    <section className="admin-panel christmas-winners-panel"><div className="panel-heading"><div><span className="eyebrow muted-eyebrow">WINNER MANAGEMENT</span><h2>Spin and winner records</h2></div><button className="subtle-link" onClick={() => void refresh()}>Refresh records</button></div>
      {data?.spins.length ? <div className="christmas-table-wrap"><table className="christmas-winners-table"><thead><tr><th>Reference</th><th>Prize / result</th><th>Date</th><th>Claim status</th><th>Admin action</th></tr></thead><tbody>{data.spins.map(spin => <tr key={spin.id}><td><strong>{spin.reference}</strong></td><td>{spin.prizeLabel}</td><td>{new Date(spin.createdAt).toLocaleString()}</td><td><span className={`christmas-status status-${spin.status}`}>{spin.status.replace("_", " ")}</span></td><td>{spin.outcome === "won" && <div className="christmas-admin-actions">{spin.status === "pending" && <><button disabled={busy === spin.id} onClick={async () => { setBusy(spin.id); await update(`/api/gm/challenge/admin/spins/${spin.id}`, { status: "approved" }); setBusy(null); }}>Approve</button><button disabled={busy === spin.id} onClick={async () => { setBusy(spin.id); await update(`/api/gm/challenge/admin/spins/${spin.id}`, { status: "rejected" }); setBusy(null); }}>Reject</button></>}{spin.status === "approved" && <button disabled={busy === spin.id} onClick={async () => { setBusy(spin.id); await update(`/api/gm/challenge/admin/spins/${spin.id}`, { status: "delivered" }); setBusy(null); }}>Mark delivered</button>}</div>}</td></tr>)}</tbody></table></div> : <div className="panel-empty">No spins have been recorded yet.</div>}
    </section>
    <p className="christmas-admin-note">The visitor is asked to send the reference and screenshot to WhatsApp 0743738062. This dashboard stores the official outcome; verify the reference here before providing any prize. Browser-based limits can be bypassed by clearing browser data or switching devices.</p>
  </div>;
}
