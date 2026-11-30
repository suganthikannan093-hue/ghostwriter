"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import type { ResurrectResponse, Spec, Stack } from "@/lib/schema";
import { MAX_INPUT, MIN_INPUT } from "@/lib/schema";
import { allFiles, designMd, requirementsMd, tasksMd } from "@/lib/markdown";
import { bundleMd } from "@/lib/bundle";
import GalleryGrid from "./GalleryGrid";
import ProofPanel from "./ProofPanel";
import { eraClass, resolveEra, type Era, type GalleryEntry } from "@/lib/eras";
import { canCopy, defaultTab, loadedHint, DEFAULT_FORCE_DEMO, badgeText, isDemoActive, type Tab } from "@/lib/ui";

// Remaining quick-load sample: the gallery covers the dead platforms,
// so only the abandoned-idea sample stays here.
const SAMPLES: Record<string, { mode: "idea" | "legacy"; text: string }> = {
  "📓 Try an abandoned idea": {
    mode: "idea",
    text: "plant swap app??\n- neighbours list cuttings they have\n- map? or just zip code\n- 'trade' button, chat maybe\n- remind me to water lol\nstarted in 2019, never got past the login page",
  },
};

const TABS: Tab[] = ["requirements", "design", "tasks", "contract", "code", "before-after"];

function tabLabel(t: Tab): string {
  if (t === "code") return "Starter code";
  if (t === "contract") return "🧪 Contract";
  if (t === "before-after") return "⏪ Before / After ⏩";
  return `${t}.md`;
}

// ── AfterContent (the right half of BeforeAfterPanel) ────────────────────────

function AfterContent({ res }: { res: ResurrectResponse }) {
  const { spec } = res;
  const stackLine = spec.steering.tech.split("\n").find((l) => l.trim()) ?? spec.steering.tech;
  const tasks = spec.tasks.slice(0, 3);
  const filePaths = spec.files.map((f) => f.path);

  return (
    <div className="after-panel">
      <div className="after-section">
        <h3>⚡ Modern Stack</h3>
        <div className="after-stack">{stackLine.replace(/^[-*]\s*/, "")}</div>
      </div>
      <div className="after-section">
        <h3>✅ First Tasks</h3>
        <ul className="after-checklist">
          {tasks.map((task, i) => (
            <li key={i}>
              <span className="cb">☐</span>
              <span>{task.title}</span>
            </li>
          ))}
        </ul>
      </div>
      {spec.afterlife.length > 0 && (
        <div className="after-section">
          <h3>☁️ AWS afterlife</h3>
          <ul className="after-checklist">
            {spec.afterlife.map((m) => (
              <li key={m.componentId}>
                <span>{m.deadComponent} <span aria-hidden="true">→</span><span className="sr-only"> becomes </span> {m.awsService}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="after-section">
        <h3>📂 Generated Files</h3>
        <ul className="after-filetree">
          {filePaths.map((p) => (
            <li key={p} className={p.startsWith(".kiro") ? "kiro" : undefined}>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ── ContractPanel ─────────────────────────────────────────────────────────────

function ContractPanel({ spec, source, match, onRequirement }: {
  spec: Spec; source: "openai" | "demo"; match: GalleryEntry | null; onRequirement: () => void;
}) {
  if (spec.properties.length === 0) {
    return <p className="muted">No contract extracted for this resurrection.</p>;
  }
  return (
    <div className="contract">
      <ol className="contract-list">
        {spec.properties.map((p) => (
          <li key={p.id}>
            <h3>{p.title}</h3>
            <p>{p.statement}</p>
            <p className="muted">
              Validates:{" "}
              {p.requirements.map((r, i) => (
                <span key={r}>
                  {i > 0 && ", "}
                  <button className="reqlink" onClick={onRequirement} aria-label={`Requirement ${r}, open requirements.md`}>
                    {r}
                  </button>
                </span>
              ))}
            </p>
          </li>
        ))}
      </ol>
      <ProofPanel entry={match} specSource={source} />
    </div>
  );
}

// ── BeforeAfterPanel ──────────────────────────────────────────────────────────

function BeforeAfterPanel({ text, era, res }: { text: string; era: Era; res: ResurrectResponse }) {
  return (
    <div className="ba-panel">
      <div className={`ba-before ${eraClass(era)}`}>
        <div className="before-label" aria-hidden="true">💀 Dead Remains</div>
        <pre>{text}</pre>
      </div>
      <div className="ba-divider" aria-hidden="true">➤</div>
      <AfterContent res={res} />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function GhostWriter() {
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"idea" | "legacy">("legacy"); // Dead tech is default
  const [stack, setStack] = useState<Stack>("nextjs");
  const [resultStack, setResultStack] = useState<Stack>("nextjs");
  const [runId, setRunId] = useState(0);
  const [serverDemo, setServerDemo] = useState<boolean | null>(null);
  const [forceDemo, setForceDemo] = useState(DEFAULT_FORCE_DEMO);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<ResurrectResponse | null>(null);
  const [tab, setTab] = useState<Tab>("requirements");
  const [file, setFile] = useState("");
  const [loadedName, setLoadedName] = useState("");

  // Task 4: era state and input snapshot
  const [era, setEra] = useState<Era>("generic");
  const [inputSnapshot, setInputSnapshot] = useState("");
  const [galleryMatch, setGalleryMatch] = useState<GalleryEntry | null>(null);

  // Ref for the tablist — used for arrow-key focus management
  const tablistRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/resurrect")
      .then((r) => r.json())
      .then((j) => setServerDemo(j.demo))
      .catch(() => setServerDemo(true));
  }, []);

  const files = useMemo(() => (res ? allFiles(res.spec, resultStack) : {}), [res, resultStack]);
  const paths = useMemo(
    () =>
      Object.keys(files).sort((a, b) =>
        a.startsWith(".kiro") === b.startsWith(".kiro")
          ? a.localeCompare(b)
          : a.startsWith(".kiro")
          ? -1
          : 1
      ),
    [files]
  );

  function handleGallerySelect(entry: GalleryEntry) {
    if (!entry.snippet) return; // defensive: ignore empty snippets
    setText(entry.snippet);
    setMode("legacy");
    setLoadedName(entry.name);
    // Scroll the input panel into view, then focus the textarea for keyboard users
    setTimeout(() => {
      const notes = document.getElementById("notes");
      notes?.scrollIntoView({ behavior: "smooth" });
      notes?.focus();
    }, 50);
  }

  async function go() {
    // Task 4: capture snapshot before fetch
    const snapshot = text;
    const runMode = mode; // mode in effect at click time
    setLoadedName("");
    setLoading(true);
    setErr("");
    try {
      const r = await fetch("/api/resurrect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: snapshot, mode: runMode, stack, demo: forceDemo }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);

      // A gallery match wins; otherwise idea mode is generic and legacy mode uses detectEra
      const { era: detectedEra, match: matched } = resolveEra(snapshot, runMode);

      setRes(j);
      setResultStack(stack);
      setRunId((n) => n + 1); // a new resurrection resets any proof results
      setEra(detectedEra);
      setInputSnapshot(snapshot);
      setGalleryMatch(matched);
      setTab(defaultTab(matched));
      setFile(Object.keys(allFiles(j.spec, stack)).find((p) => !p.startsWith(".kiro")) ?? "");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  async function download() {
    if (!res) return;
    const zip = new JSZip();
    const root = zip.folder(res.spec.slug)!;
    for (const [p, c] of Object.entries(files)) root.file(p, c);
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${res.spec.slug}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function downloadBundle() {
    if (!res) return;
    const blob = new Blob([bundleMd(res.spec)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${res.spec.slug}-bundle.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Task 6: keyboard navigation for the tab row (ARIA tabs pattern)
  function handleTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    // Only operate on the visible tabs
    const visibleTabs = res ? TABS : (["requirements", "design", "tasks", "code"] as Tab[]);
    const count = visibleTabs.length;
    let next = currentIndex;

    if (e.key === "ArrowRight") {
      e.preventDefault();
      next = (currentIndex + 1) % count;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      next = (currentIndex - 1 + count) % count;
    } else if (e.key === "Home") {
      e.preventDefault();
      next = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      next = count - 1;
    } else {
      return; // let Enter/Space fall through to onClick
    }

    setTab(visibleTabs[next]);
    // Move DOM focus to the newly selected tab button
    const buttons = tablistRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }

  const demoActive = isDemoActive(forceDemo, serverDemo);
  const doc = res
    ? tab === "requirements"
      ? requirementsMd(res.spec)
      : tab === "design"
      ? designMd(res.spec)
      : tasksMd(res.spec)
    : "";

  // Tabs available when a result exists
  const activeTabs: Tab[] = res
    ? TABS
    : (["requirements", "design", "tasks", "code"] as Tab[]);

  return (
    <div className="wrap">
      <header className="top">
        <div className="logo" aria-hidden="true">👻</div>
        <div>
          <h1>Ghost<span>Writer</span></h1>
          <p className="sub">The afterlife of sunset platforms.</p>
          <p className="sub2">Paste what&apos;s left of a sunset platform. Get a Kiro spec, a behavioural contract, a runnable starter and an AWS migration plan.</p>
        </div>
        {serverDemo !== null && (
          <span className={`badge ${demoActive ? "demo" : "live"}`}>
            {badgeText(forceDemo, serverDemo)}
          </span>
        )}
      </header>

      {/* Dead Tech Graveyard gallery — above the input panel */}
      <GalleryGrid onSelect={handleGallerySelect} />

      <div className="grid">
        <section className="panel" aria-label="Input">
          <label>What are we resurrecting?</label>
          <div className="seg">
            <button className={mode === "idea" ? "on" : ""} onClick={() => setMode("idea")}>
              📓 Abandoned idea
            </button>
            <button className={mode === "legacy" ? "on" : ""} onClick={() => setMode("legacy")}>
              💾 Dead tech
            </button>
          </div>
          <label htmlFor="notes">Paste the remains</label>
          <textarea
            id="notes"
            value={text}
            onChange={(e) => { setText(e.target.value); setLoadedName(""); }}
            placeholder="Old notes, a README you never finished, a snippet of Flash/Perl/jQuery…"
            maxLength={MAX_INPUT}
          />
          <div className={`counter ${text.length > MAX_INPUT * 0.9 ? "warn" : ""}`}>
            <span>{text.length} / {MAX_INPUT} characters</span>
            <span>{text.trim().length >= MIN_INPUT ? "✓" : `${MIN_INPUT - text.trim().length} to go`}</span>
          </div>
          {text.trim().length < MIN_INPUT && text.length > 0 && (
            <p className="hint warn">
              Add at least {MIN_INPUT - text.trim().length} more character{MIN_INPUT - text.trim().length === 1 ? "" : "s"} to resurrect this idea.
            </p>
          )}
          {text.length > MAX_INPUT && (
            <p className="hint warn">Input is too long — trim it to {MAX_INPUT} characters or fewer.</p>
          )}
          {text.trim().length >= MIN_INPUT && text.length <= MAX_INPUT && (
            <p className="hint ok">Ready to summon.</p>
          )}
          <p className="samples-label">Or try an abandoned idea:</p>
          <div className="row">
            {Object.entries(SAMPLES).map(([k, v]) => (
              <button key={k} onClick={() => { setText(v.text); setMode(v.mode); }}>
                {k}
              </button>
            ))}
          </div>
          <label htmlFor="stack">Starter stack</label>
          <select id="stack" value={stack} onChange={(e) => setStack(e.target.value as Stack)}>
            <option value="nextjs">Next.js + TypeScript</option>
            <option value="node-cli">Node.js CLI (TypeScript)</option>
            <option value="python-fastapi">Python FastAPI</option>
            <option value="aws-sam">AWS serverless: Lambda + DynamoDB + HTTP API (SAM)</option>
          </select>
          {serverDemo === false && (
            <label style={{ textTransform: "none", letterSpacing: 0 }}>
              <input
                type="checkbox"
                checked={forceDemo}
                onChange={(e) => setForceDemo(e.target.checked)}
              />{" "}
              Use offline demo mode (no API call)
            </label>
          )}
          <button
            className="primary"
            onClick={go}
            disabled={loading || text.trim().length < MIN_INPUT || text.length > MAX_INPUT}
          >
            {loading ? <><span className="spin">🕯️</span> Summoning…</> : "⚡ Resurrect"}
          </button>
          {loadedName && <p className="hint ok" role="status">{loadedHint(loadedName)}</p>}
          {err && <p className="err" role="alert">{err}</p>}
          <p className="muted">
            Output is a Kiro-ready project: <code>.kiro/specs</code>, <code>.kiro/steering</code>, a hook, and starter code.
          </p>
        </section>

        <section className="panel" aria-label="Result">
          {!res ? (
            <div className="empty">
              <div className="big">🪦</div>
              <p>Nothing has risen yet. Paste some remains and press <b>Resurrect</b>.</p>
            </div>
          ) : (
            <>
              {/* Task 5: tombstone header with era class + RIP years */}
              <div className={`tomb ${eraClass(era)}`}>
                <h2>{res.spec.projectName}</h2>
                <div>{res.spec.tagline}</div>
                {/* Task 6: RIP years — only the ✝ symbol is decorative; year range is readable by AT */}
                {galleryMatch && (
                  <div className="era-rip">
                    <span aria-hidden="true">✝ </span>RIP {galleryMatch.born}–{galleryMatch.died}
                  </div>
                )}
                {/* Task 5: epitaph */}
                <p className="epi">⚰️ {res.spec.epitaph}</p>
                <div className="muted">
                  {res.source === "demo" ? "Demo mode (offline template)" : `Generated by ${res.model}`}
                  {" · "}{(res.ms / 1000).toFixed(1)}s · {res.spec.stories.length} requirements · {res.spec.tasks.length} tasks · {paths.length} files
                </div>
                <div className="row">
                  <button onClick={download}>⬇️ Download {res.spec.slug}.zip</button>
                  {canCopy(tab) && (
                    <button onClick={() => navigator.clipboard?.writeText(doc || files[file] || "").catch(() => {})}>📋 Copy current</button>
                  )}
                  <button onClick={downloadBundle}>📄 Download bundle (.md)</button>
                </div>
              </div>

              {/* Task 6: tab row with ARIA tabs + arrow-key navigation */}
              <div className="tabs" role="tablist" ref={tablistRef}>
                {activeTabs.map((t, i) => (
                  <button
                    key={t}
                    id={`tab-${t}`}
                    role="tab"
                    aria-controls="result-panel"
                    aria-selected={tab === t}
                    tabIndex={tab === t ? 0 : -1}
                    className={tab === t ? "on" : ""}
                    onClick={() => setTab(t)}
                    onKeyDown={(e) => handleTabKeyDown(e, i)}
                  >
                    {tabLabel(t)}
                  </button>
                ))}
              </div>

              {/* Tab panels */}
              <div role="tabpanel" id="result-panel" aria-labelledby={`tab-${tab}`}>
              {tab === "before-after" ? (
                /* Task 4: combined Before/After panel */
                <BeforeAfterPanel text={inputSnapshot} era={era} res={res} />
              ) : tab === "contract" ? (
                <ContractPanel
                  key={runId}
                  spec={res.spec}
                  source={res.source}
                  match={galleryMatch}
                  onRequirement={() => setTab("requirements")}
                />
              ) : tab !== "code" ? (
                <pre className="doc">{doc}</pre>
              ) : (
                <div className="code">
                  <div className="tree">
                    {paths.map((p) => (
                      <button key={p} className={file === p ? "on" : ""} onClick={() => setFile(p)}>
                        {p.startsWith(".kiro") ? <span className="k">{p}</span> : p}
                      </button>
                    ))}
                  </div>
                  <pre className="doc">{files[file] ?? "Select a file"}</pre>
                </div>
              )}
              </div>
            </>
          )}
        </section>
      </div>
      <footer>
        Built with Kiro specs, steering &amp; hooks · MIT licensed · GhostWriter never stores your notes.
      </footer>
    </div>
  );
}
