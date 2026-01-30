import Link from "next/link";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">SlideForge</h1>
      <p className="opacity-80">Monorepo baseline + contracts + DB scaffold + generate stub.</p>
      <div className="flex gap-3">
        <Link className="rounded border px-4 py-2" href="/editor">
          Open Editor
        </Link>
      </div>
    </main>
  );
}
