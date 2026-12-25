import React, { useEffect, useState } from "react";
import type { PlanResult, SensitivityBand, Usage } from "../types";

const money = (cents: number) => `$${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2 })}`;

// Accessible simulator: labelled inputs, results as a real table (values in
// text, never colour alone), aria-live summary of the winning plan.
export function CostSimulator() {
  const [usage, setUsage] = useState<Usage>({ primaryVisits: 4, specialistVisits: 2, otherCareCents: 400000 });
  const [results, setResults] = useState<PlanResult[]>([]);
  const [bands, setBands] = useState<SensitivityBand[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/compare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(usage) })
      .then((r) => r.json())
      .then((d) => {
        setResults(d.comparison.results);
        setBands(d.sensitivity);
        const best = d.comparison.results[0];
        setMessage(`Lowest total cost: ${best.planName} at ${money(best.totalCostCents)} per year (sample data).`);
      })
      .catch(() => setMessage("Could not reach the API."));
  }, [usage]);

  const num = (label: string, key: keyof Usage, scale = 1) => (
    <label>
      {label}
      <input type="number" min={0} value={usage[key] / scale}
        onChange={(e) => setUsage({ ...usage, [key]: Math.max(0, Math.round(Number(e.target.value) * scale)) })} />
    </label>
  );

  return (
    <main>
      <h1>Health Plan Cost Simulator</h1>
      <p>Sample plans and sample usage only — a simplified model, not insurance advice.</p>
      <form aria-label="Expected care use">
        {num("Primary-care visits", "primaryVisits")}
        {num("Specialist visits", "specialistVisits")}
        {num("Other care subject to deductible ($)", "otherCareCents", 100)}
      </form>
      <p aria-live="polite">{message}</p>
      <table>
        <caption>True annual cost by sample plan, lowest first</caption>
        <thead><tr><th>Plan</th><th>Premium/yr</th><th>Copays</th><th>Deductible paid</th><th>Coinsurance</th><th>Out-of-pocket</th><th>Total cost</th><th>Worst case</th></tr></thead>
        <tbody>
          {results.map((r) => (
            <tr key={r.planId}>
              <th scope="row">{r.planName}{r.isBest ? " — lowest total" : ""}{r.hitOutOfPocketMax ? " (out-of-pocket max reached)" : ""}</th>
              <td>{money(r.annualPremiumCents)}</td><td>{money(r.copaysCents)}</td>
              <td>{money(r.deductiblePaidCents)}</td><td>{money(r.coinsuranceCents)}</td>
              <td>{money(r.outOfPocketCents)}</td><td>{money(r.totalCostCents)}</td><td>{money(r.worstCaseCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>When each plan wins</h2>
      <ul>
        {bands.map((b) => (
          <li key={b.fromOtherCareCents}>
            Other-care spending {money(b.fromOtherCareCents)}–{money(b.toOtherCareCents)}: {b.bestPlanId} is cheapest.
          </li>
        ))}
      </ul>
    </main>
  );
}
