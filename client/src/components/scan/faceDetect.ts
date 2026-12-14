/* MediaPipe FaceLandmarker — real on-device face detection.
 * All assets are self-hosted from /public: the wasm runtime and the model
 * file ship with the app, so the scanner has no third-party CDN dependency.
 * The npm package is loaded as a lazy webpack chunk (scan-time only).
 *
 * Robustness: some mobile GPUs crash mid-run (not at creation). The detector
 * then rebuilds itself on the CPU delegate and keeps going. */

import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import type { FaceBox, FaceHit } from "./faceTypes";

export type { FaceBox, FaceHit };

const WASM_PATH = "/mediapipe/wasm";
const MODEL_PATH = "/models/face_landmarker.task";

type Landmark = { x: number; y: number; z: number };
type LandmarkerResult = { faceLandmarks?: Landmark[][] };

let landmarkerPromise: Promise<FaceLandmarker> | null = null;
let delegate: "GPU" | "CPU" = "GPU";

async function buildLandmarker(
  onStatus: (s: string) => void,
  which: "GPU" | "CPU"
): Promise<FaceLandmarker> {
  const vision = await import("@mediapipe/tasks-vision");
  const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH);
  return (await vision.FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_PATH, delegate: which },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false,
  })) as FaceLandmarker;
}

export function loadFaceDetector(onStatus?: (s: string) => void): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      onStatus?.("Loading the face reader…");
      try {
        delegate = "GPU";
        return await buildLandmarker(onStatus ?? (() => {}), "GPU");
      } catch {
        onStatus?.("Switching to a slower face reader…");
        delegate = "CPU";
        return await buildLandmarker(onStatus ?? (() => {}), "CPU");
      }
    })();
    landmarkerPromise.catch(() => {
      landmarkerPromise = null;
    });
  }
  return landmarkerPromise;
}

/** One detection pass on the current video frame (VIDEO mode). Recovers from
 *  a mid-run GPU crash by rebuilding the detector on the CPU delegate once. */
export async function detectFace(
  video: HTMLVideoElement,
  onStatus?: (s: string) => void
): Promise<FaceHit | null> {
  let landmarker = await loadFaceDetector(onStatus);
  let res: LandmarkerResult | undefined;
  try {
    res = (await landmarker.detectForVideo(video, performance.now())) as unknown as LandmarkerResult;
  } catch {
    if (delegate === "GPU") {
      // the GPU delegate died mid-run — rebuild on the CPU and retry once
      onStatus?.("Switching to a slower face reader…");
      delegate = "CPU";
      try {
        await landmarker.close();
      } catch {
        /* already dead */
      }
      landmarkerPromise = null;
      landmarker = await loadFaceDetector(onStatus);
      res = (await landmarker.detectForVideo(video, performance.now())) as unknown as LandmarkerResult;
    } else {
      throw new Error("the face reader hit a problem");
    }
  }
  const lm = res?.faceLandmarks?.[0];
  if (!lm || lm.length < 100) return null;

  const vw = video.videoWidth || 1;
  const vh = video.videoHeight || 1;
  let minX = 1,
    maxX = 0,
    minY = 1,
    maxY = 0;
  for (const p of lm) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  // tighten the box to the core face (landmarks include some forehead slack)
  const pad = 0.04;
  const box: FaceBox = {
    x: Math.max(0, (minX - pad) * vw),
    y: Math.max(0, (minY - pad) * vh),
    w: Math.min(vw, (maxX - minX + 2 * pad) * vw),
    h: Math.min(vh, (maxY - minY + 2 * pad) * vh),
  };
  return { box, score: 1 };
}
