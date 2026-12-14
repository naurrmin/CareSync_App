/* Tesseract.js loader — real OCR, fully self-hosted from /public/tesseract:
 * the UMD build, worker, wasm core and the English language data all ship
 * with the app. Nothing loads from a third-party CDN. Only pulled in when a
 * scan actually starts. */

const TESS_BASE = "/tesseract";

type TesseractWorker = {
  setParameters: (p: Record<string, string>) => Promise<unknown>;
  recognize: (image: HTMLCanvasElement) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
};

declare global {
  interface Window {
    Tesseract?: {
      createWorker: (
        lang: string,
        oem: number,
        opts: Record<string, unknown>
      ) => Promise<TesseractWorker>;
    };
  }
}

function injectScript(): Promise<void> {
  if (typeof document === "undefined") return Promise.reject(new Error("no document"));
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-ocr="1"]`);
    if (existing && window.Tesseract) return resolve();
    const s = document.createElement("script");
    s.src = `${TESS_BASE}/tesseract.min.js`;
    s.async = true;
    s.dataset.ocr = "1";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the card reader (network blocked?)"));
    document.head.appendChild(s);
  });
}

let workerPromise: Promise<TesseractWorker> | null = null;
let lastWhitelist: string | null = null;

export function ocrReady(): boolean {
  return !!workerPromise;
}

export function loadOcrWorker(onStatus?: (s: string) => void): Promise<TesseractWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      onStatus?.("Loading the card reader…");
      await injectScript();
      const T = window.Tesseract;
      if (!T) throw new Error("The card reader failed to start");
      const worker = await T.createWorker("eng", 1, {
        workerPath: `${TESS_BASE}/worker.min.js`,
        corePath: `${TESS_BASE}/core`,
        langPath: `${TESS_BASE}/lang`,
        logger: (m: { status?: string; progress?: number }) => {
          if (m?.status === "recognizing text") onStatus?.("Reading the card…");
        },
      });
      await worker.setParameters({
        tessedit_pageseg_mode: "6", // assume a single uniform block of text
        preserve_interword_spaces: "1",
      });
      lastWhitelist = null;
      return worker;
    })();
    // allow a retry if loading was momentarily unsuccessful
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

/** Recognize a canvas; whitelist is applied only when it changes. */
export async function ocrCanvas(
  canvas: HTMLCanvasElement,
  whitelist: string | null
): Promise<string> {
  const worker = await loadOcrWorker();
  if (whitelist !== lastWhitelist) {
    await worker.setParameters({ tessedit_char_whitelist: whitelist ?? "" });
    lastWhitelist = whitelist;
  }
  const { data } = await worker.recognize(canvas);
  return data.text ?? "";
}
