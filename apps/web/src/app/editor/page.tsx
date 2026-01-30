"use client";

import { useState } from "react";
import type { Presentation } from "@slideforge/contracts";

const sample: Presentation = {
  title: "Untitled",
  slides: [{ id: "s1", type: "title", title: "SlideForge", subtitle: "Editor MVP" }],
};

export default function EditorPage() {
  const [deck, setDeck] = useState<Presentation>(sample);
  const [prompt, setPrompt] = useState("A pitch deck about SlideForge");

  async function generate() {
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const json = await res.json();
    setDeck(json.presentation);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Editor</h1>
        <p className="text-sm opacity-70">Contract-first deck editing (MVP).</p>
      </header>

      <section className="flex gap-4">
        <input
          className="w-full rounded border px-3 py-2"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the deck…"
        />
        <button className="rounded border px-4 py-2" onClick={generate}>
          Generate (stub)
        </button>
      </section>

      <section className="grid grid-cols-12 gap-6">
        <aside className="col-span-4 space-y-2 rounded border p-3">
          <div className="text-sm font-medium">Slides</div>
          <ol className="space-y-2">
            {deck.slides.map((s, i) => (
              <li key={s.id} className="rounded border p-2 text-sm">
                {i + 1}. {s.type} {s.title ? `— ${s.title}` : ""}
              </li>
            ))}
          </ol>
        </aside>

        <div className="col-span-8 rounded border p-6">
          <div className="text-lg font-semibold">{deck.title}</div>
          <pre className="mt-4 overflow-auto text-xs opacity-80">
            {JSON.stringify(deck, null, 2)}
          </pre>
        </div>
      </section>
    </main>
  );
}
