import fs from "node:fs/promises";
import path from "node:path";
import PptxGenJSModule from "pptxgenjs";

const PptxGenJS =
  (PptxGenJSModule as unknown as { default: typeof PptxGenJSModule }).default ?? PptxGenJSModule;

type Params = {
  exportId: string;
  presentationId: string;
  exportsDir: string;
};

/**
 * Génère un PPTX réel sur disque.
 * Retourne le chemin absolu du fichier.
 */
export async function generatePptxToFile(params: Params): Promise<string> {
  const { exportId, presentationId, exportsDir } = params;

  // Dossier de sortie (garantie)
  await fs.mkdir(exportsDir, { recursive: true });

  // Nom de fichier stable
  const filename = `${presentationId}__${exportId}.pptx`;
  const outPath = path.resolve(exportsDir, filename);

  // PPTX minimal, mais réel
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";

  const slide = pptx.addSlide();
  slide.addText("SlideForge export", { x: 0.6, y: 0.6, w: 12, h: 1, fontSize: 32 });
  slide.addText(`presentationId: ${presentationId}`, {
    x: 0.6,
    y: 1.7,
    w: 12,
    h: 0.6,
    fontSize: 14,
  });
  slide.addText(`exportId: ${exportId}`, { x: 0.6, y: 2.3, w: 12, h: 0.6, fontSize: 14 });

  // Écrit sur disque
  await pptx.writeFile({ fileName: outPath });

  return outPath;
}
