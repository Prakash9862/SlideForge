"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type ExportItem = {
  id: string;
  presentationId: string;
  status: "queued" | "running" | "done" | "failed";
  resultUrl: string | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
};

function badge(status: ExportItem["status"]) {
  switch (status) {
    case "queued":
      return "queued";
    case "running":
      return "running";
    case "done":
      return "done";
    case "failed":
      return "failed";
  }
}

export default function PresentationExportsClient({ presentationId }: { presentationId: string }) {
  const [items, setItems] = useState<ExportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const hasLive = useMemo(
    () => items.some((x) => x.status === "queued" || x.status === "running"),
    [items],
  );

  const refresh = useCallback(async () => {
    try {
      setErr(null);

      const res = await fetch(`/api/exports?presentationId=${presentationId}`, {
        cache: "no-store",
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = (await res.json()) as { items: ExportItem[] };
      setItems(data.items ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [presentationId]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 1500);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold">Exports</h1>
        <p className="text-sm text-muted-foreground">
          Presentation: <span className="font-mono">{presentationId}</span>
          {hasLive ? " — polling…" : " — idle"}
        </p>
      </header>

      {loading ? <p className="text-sm">Loading…</p> : null}

      {err ? (
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold">Error</div>
          <div className="font-mono">{err}</div>
        </div>
      ) : null}

      <section className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-lg border p-4 text-sm">
            No exports yet. Create one via <span className="font-mono">POST /api/exports/pptx</span>
            .
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((x) => (
              <li key={x.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{badge(x.status)}</span>
                      <span className="text-xs text-muted-foreground font-mono truncate">
                        {x.id}
                      </span>
                    </div>

                    <div className="mt-1 text-xs text-muted-foreground">
                      created: {new Date(x.createdAt).toLocaleString()}
                      {" · "}
                      updated: {new Date(x.updatedAt).toLocaleString()}
                    </div>

                    {x.status === "failed" && x.error ? (
                      <div className="mt-2 text-xs font-mono whitespace-pre-wrap">{x.error}</div>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {x.status === "done" ? (
                      <a className="text-sm underline" href={`/api/exports/${x.id}/download`}>
                        Download
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
