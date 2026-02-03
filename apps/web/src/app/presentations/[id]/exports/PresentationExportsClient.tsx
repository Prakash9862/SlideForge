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
  // --- data list (GET /api/exports) ---
  const [items, setItems] = useState<ExportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // --- create export (POST /api/exports/pptx) ---
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  // "un export est en cours" => on évite de spammer
  const hasLive = useMemo(
    () => items.some((x) => x.status === "queued" || x.status === "running"),
    [items],
  );

  // refresh = lit la liste des exports d’une présentation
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

  // createExport = déclenche un job PPTX (enqueue)
  const createExport = useCallback(async () => {
    try {
      setCreateErr(null);
      setCreating(true);

      const res = await fetch("/api/exports/pptx", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ presentationId }),
      });

      if (!res.ok) {
        // on tente de lire le JSON d’erreur si présent
        let detail = "";
        try {
          const j = (await res.json()) as { error?: string };
          if (j?.error) detail = `: ${j.error}`;
        } catch {
          // ignore si ce n’est pas du JSON
        }
        throw new Error(`HTTP ${res.status}${detail}`);
      }

      // on ne dépend pas du contenu, mais on pourrait afficher l’exportId
      // const data = (await res.json()) as { exportId: string };

      // refresh immédiat pour voir le job apparaître en "queued"
      await refresh();
    } catch (e) {
      setCreateErr(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setCreating(false);
    }
  }, [presentationId, refresh]);

  // polling
  useEffect(() => {
    refresh();

    if (!hasLive) return;

    const t = setInterval(refresh, 1500);
    return () => clearInterval(t);
  }, [refresh, hasLive]);

  return (
    <main className="space-y-6">
      <header className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold">Exports</h1>
            <p className="text-sm text-muted-foreground">
              Presentation: <span className="font-mono">{presentationId}</span>
              {hasLive ? " — polling…" : " — idle"}
            </p>
          </div>

          <button
            type="button"
            className="rounded-md border px-3 py-2 text-sm disabled:opacity-50"
            onClick={createExport}
            disabled={creating || hasLive}
            title={
              hasLive
                ? "An export is already running"
                : creating
                  ? "Creating export…"
                  : "Create a PPTX export"
            }
          >
            {creating ? "Creating…" : "Export PPTX"}
          </button>
        </div>
      </header>

      {loading ? <p className="text-sm">Loading…</p> : null}

      {/* erreurs de LIST */}
      {err ? (
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold">Error (list)</div>
          <div className="font-mono">{err}</div>
        </div>
      ) : null}

      {/* erreurs de CREATE */}
      {createErr ? (
        <div className="rounded-lg border p-3 text-sm">
          <div className="font-semibold">Error (create)</div>
          <div className="font-mono">{createErr}</div>
        </div>
      ) : null}

      <section className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-lg border p-4 text-sm">
            No exports yet. Click <span className="font-mono">Export PPTX</span>.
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
