"use client";
import { useState } from "react";
import type { GalleryEntry } from "@/lib/eras";
import { REBORN } from "@/lib/reborn";
import { resultLabel, runProof, verdictText, type ProofReport, type PropertyResult } from "@/lib/proof";

interface ProofPanelProps {
  entry: GalleryEntry | null;
  specSource: "openai" | "demo";
}

type Phase = "idle" | "running" | "done" | "engine-error";

const glyph = (r: PropertyResult) => (r.state === "passed" ? "ok" : r.state === "failed" ? "bad" : "err");

/** Runs the reference core's properties in the browser. Only claims "verified" when every property really passed. */
export default function ProofPanel({ entry, specSource }: ProofPanelProps) {
  const core = entry ? REBORN[entry.id] : undefined;
  const [phase, setPhase] = useState<Phase>("idle");
  const [results, setResults] = useState<PropertyResult[]>([]);
  const [report, setReport] = useState<ProofReport | null>(null);
  const running = phase === "running";
  const source = specSource === "demo" ? "the offline demo" : "the model";

  if (!entry || !core) {
    return (
      <div className="proof">
        <p className="muted">Contract only, not run. The properties are written into the zip and run on your machine.</p>
      </div>
    );
  }

  async function run() {
    if (!core) return;
    setPhase("running");
    setResults([]);
    setReport(null);
    try {
      const r = await runProof(core, { onResult: (x) => setResults((prev) => [...prev, x]) });
      setReport(r);
      setPhase("done");
    } catch {
      setResults([]);
      setPhase("engine-error");
    }
  }

  const verdict = phase === "running" ? "Running…" : phase === "engine-error" ? "Could not load the test engine" : verdictText(report);

  return (
    <div className="proof">
      <h3>🧬 Proof of Resurrection</h3>
      <p className="muted">
        Behaviour survives the runtime. The list above came from {source}; this panel runs the reference core for {entry.name} with fast-check
        (100 runs, seed 42).
      </p>
      <p className="muted">Runs GhostWriter&apos;s reference implementation of this platform, not the code you pasted.</p>
      {specSource === "openai" && (
        <p className="muted">The property list above was written by the model and may differ from the properties run here.</p>
      )}
      <button onClick={run} disabled={running}>▶ Run proof</button>
      <div role="status" aria-live="polite" aria-busy={running} className="proof-results">
        <ul>
          {core.properties.map((p) => {
            const r = results.find((x) => x.id === p.id);
            return (
              <li key={p.id} className={r ? `proof-${glyph(r)}` : undefined}>
                <code>{p.id}</code> <span>{r ? resultLabel(r) : running ? "… waiting" : "Not run"}</span>
              </li>
            );
          })}
        </ul>
        <p className="proof-verdict"><b>{verdict}</b></p>
      </div>
    </div>
  );
}
