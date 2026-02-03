import PresentationExportsClient from "./PresentationExportsClient";

export default async function PresentationExportsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PresentationExportsClient presentationId={id} />;
}
