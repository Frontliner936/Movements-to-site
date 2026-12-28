export function ApplyHelpCard({ jobTitle }: { jobTitle: string }) {
  const message = `Habari, naomba msaada wa kuomba kazi: ${jobTitle}\n${window.location.href}`;
  return <aside style={{ background: "#4a1d6e", color: "#fff", border: "4px solid #ffd23f", boxShadow: "0 8px 24px rgba(0,0,0,.18)", borderRadius: 20, padding: 24, margin: "32px 0" }}>
    <h2 style={{ color: "#fff", margin: "0 0 8px", fontSize: 24 }}>Unahitaji msaada kuomba kazi hii?</h2>
    <p style={{ color: "#ead9ff", margin: "0 0 16px" }}>Tunakutumia maombi, utabaki kusubiri ujumbe wa usaili tu.</p>
    <ul style={{ listStyle: "none", padding: 0, margin: "0 0 16px", lineHeight: 2 }}>
      <li>✓ CV ya kisasa (ATS), Word na PDF</li>
      <li>✓ Barua ya maombi inayolingana na kazi hii</li>
      <li>✓ Msaada wa kutuma maombi (email au Ajira Portal)</li>
      <li>✓ Ndani ya saa 24</li>
    </ul>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, border: "1px dashed rgba(255,255,255,.5)", borderRadius: 14, padding: "14px 18px", marginBottom: 16 }}>
      <span>Gharama ya huduma</span><strong style={{ color: "#ffd23f", fontSize: 26 }}>TSh 7,000</strong>
    </div>
    <a href={`https://wa.me/255743738062?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" style={{ display: "block", textAlign: "center", background: "#25d366", color: "#fff", fontWeight: 700, borderRadius: 12, padding: 16, textDecoration: "none" }}>Tuma ujumbe WhatsApp →</a>
    <p style={{ textAlign: "center", color: "#ead9ff", margin: "10px 0 0" }}>WhatsApp: 0743 738 062</p>
  </aside>;
}
