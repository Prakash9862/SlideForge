import PptxGenJSImport from "pptxgenjs";
import "./run";

type PptxConstructor = new () => {
  addSlide: () => {
    addText: (text: string, opts: Record<string, unknown>) => void;
  };
  writeFile: (opts: { fileName: string }) => Promise<unknown>;
};

const PptxGenJS = ((PptxGenJSImport as unknown as { default?: PptxConstructor }).default ??
  (PptxGenJSImport as unknown as PptxConstructor)) satisfies PptxConstructor;

async function main() {
  const pptx = new PptxGenJS();

  const slide = pptx.addSlide();
  slide.addText("SlideForge worker ✅", { x: 1, y: 1, w: 8, h: 1 });

  await pptx.writeFile({ fileName: "test.pptx" });
  console.warn("✅ PPTX generated: test.pptx");
}

main().catch((err) => {
  console.error("❌ Worker error:", err);
  process.exitCode = 1;
});
