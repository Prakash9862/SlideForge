import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { getPresentation, listExportsByPresentationId } from "@slideforge/core";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{ id: string }>;
};

function formatDate(value: unknown): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-700">
      {status}
    </span>
  );
}

export default async function PresentationPage({ params }: PageProps) {
  if (!db) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 p-6">
        <h1 className="text-xl font-semibold">Server misconfigured</h1>
        <p className="text-sm text-gray-600">DATABASE_URL missing for web.</p>
      </main>
    );
  }

  const { id: presentationId } = await params;

  const pres = await getPresentation(db, presentationId);
  if (!pres) notFound();

  const exportsList = await listExportsByPresentationId(db, presentationId);

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{pres.title}</h1>
        <p className="text-sm text-gray-500">
          ID: <span className="font-mono">{pres.id}</span>
        </p>
      </header>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-medium">Exports</h2>
          <p className="text-xs text-gray-500">(lecture DB, aucun état inventé)</p>
        </div>

        {exportsList.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun export pour le moment.</p>
        ) : (
          <ul className="space-y-2">
            {exportsList.map((e) => (
              <li key={e.id} className="rounded border p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-mono">{e.id}</div>
                    <div className="mt-1 text-xs text-gray-500">
                      format: {e.format} • created: {formatDate(e.createdAt)}
                    </div>
                  </div>
                  <StatusPill status={String(e.status)} />
                </div>

                {e.status === "done" && e.resultUrl && (
                  <div className="mt-3">
                    <a className="underline" href={e.resultUrl}>
                      Télécharger
                    </a>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
