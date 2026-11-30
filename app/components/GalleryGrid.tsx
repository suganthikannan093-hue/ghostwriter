"use client";
import { GALLERY, type GalleryEntry } from "@/lib/eras";

interface GalleryGridProps {
  onSelect: (entry: GalleryEntry) => void;
}

export default function GalleryGrid({ onSelect }: GalleryGridProps) {
  function handleKey(e: React.KeyboardEvent, entry: GalleryEntry) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(entry);
    }
  }

  return (
    <section className="gallery-section" aria-label="Platform Graveyard">
      <h2 className="gallery-heading">
        <span aria-hidden="true">🪦</span> Platform Graveyard
      </h2>
      <p className="gallery-sub">Click a card to load the remains of a shut-down platform.</p>
      <div className="gallery-grid">
        {GALLERY.map((entry) => (
          <div
            key={entry.id}
            className="gallery-card"
            role="button"
            tabIndex={0}
            aria-label={`${entry.name}, ${entry.born}–${entry.died}. ${entry.causeOfDeath}`}
            onClick={() => onSelect(entry)}
            onKeyDown={(e) => handleKey(e, entry)}
          >
            <div className="gallery-card-top">
              <span className="gallery-card-name">{entry.name}</span>
              <span className="era-badge">{entry.eraTag}</span>
            </div>
            <div className="gallery-card-era">{entry.born}–{entry.died}</div>
            <div className="gallery-card-cause">{entry.causeOfDeath}</div>
            <pre className="gallery-card-snippet" aria-hidden="true">
              {entry.snippet.split("\n").slice(0, 5).join("\n")}
            </pre>
          </div>
        ))}
      </div>
    </section>
  );
}
