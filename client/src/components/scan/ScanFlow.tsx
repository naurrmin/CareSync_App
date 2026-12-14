"use client";

/* ------------------------------------------------------------------ */
/* Live identity scanner — real camera, real OCR, real face detection. */
/* Three steps: Emirates ID front, back (MRZ), live face. No uploads.  */
/* ------------------------------------------------------------------ */

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  MRZ_WHITELIST,
  extractEidNumber,
  findIdInMrz,
  findMrzLines,
  formatEidDisplay,
  luhnValid,
  parseMrz,
  type MrzData,
} from "./engine";
import { ocrCanvas, loadOcrWorker } from "./ocr";
import { detectFace, loadFaceDetector, type FaceBox } from "./faceDetect";
import { SCAN_DEMO } from "./demo";

export type ScanResult = {
  eid: { digits: string; display: string; luhnOk: boolean };
  mrz: MrzData | null;
  name: string | null;
  dob: string | null;
  sex: "M" | "F" | "X" | null;
  nationality: string | null;
  expiry: string | null;
  facePhoto?: string | null;
  viaDemo: boolean;
};

type Step = "front" | "back" | "face";
type CamError = "permission" | "no-camera" | "busy" | "insecure" | "unknown" | null;

/* guide rectangle = exactly the region the OCR crops (fractions of the video) */
const CARD_RECT = { x: 0.12, y: 0.26, w: 0.76, h: 0.48 };
const FACE_RECT = { x: 0.235, y: 0.2, w: 0.53, h: 0.6 };

const STEPS: { id: Step; label: string; hint: string }[] = [
  { id: "front", label: "ID front", hint: "Hold the FRONT of your Emirates ID inside the frame. Fill the guide and avoid glare." },
  { id: "back", label: "ID back", hint: "Flip the card — BACK side up. Hold the whole card in the frame; the three lines must sit inside the marked band." },
  { id: "face", label: "Live face", hint: "Look straight into the camera. Keep your face inside the oval until it captures." },
];

/* the OCR band on the back step = bottom 62% of the card guide */
const MRZ_BAND = { x: CARD_RECT.x, y: CARD_RECT.y + CARD_RECT.h * 0.38, w: CARD_RECT.w, h: CARD_RECT.h * 0.62 };

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Crop a region of the video to a canvas, optionally enhancing for OCR. */
function grabRegion(
  video: HTMLVideoElement,
  rect: { x: number; y: number; w: number; h: number },
  outW: number,
  ocr: boolean
): HTMLCanvasElement {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const sx = rect.x * vw;
  const sy = rect.y * vh;
  const sw = Math.max(32, rect.w * vw);
  const sh = Math.max(24, rect.h * vh);
  const c = document.createElement("canvas");
  const scale = outW / sw;
  c.width = Math.round(outW);
  c.height = Math.round(sh * scale);
  const ctx = c.getContext("2d")!;
  if (ocr) ctx.filter = "grayscale(1) contrast(1.4) brightness(1.08)";
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}

function snapshot(video: HTMLVideoElement, maxWidth = 900): string {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const s = Math.min(1, maxWidth / vw);
  const c = document.createElement("canvas");
  c.width = Math.round(vw * s);
  c.height = Math.round(vh * s);
  c.getContext("2d")!.drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.72);
}

function classifyCamError(e: unknown): CamError {
  if (typeof window !== "undefined" && !window.isSecureContext) return "insecure";
  const name = (e as { name?: string })?.name ?? "";
  if (["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(name)) return "permission";
  if (["NotFoundError", "DevicesNotFoundError", "OverconstrainedError"].includes(name)) return "no-camera";
  if (["NotReadableError", "TrackStartError", "AbortError"].includes(name)) return "busy";
  return "unknown";
}

const CAM_ERRORS: Record<string, { title: string; body: string }> = {
  permission: {
    title: "Camera access was blocked",
    body: "Allow camera access for this site in your browser's address bar, then try again. The scan is live-only — nothing can be uploaded.",
  },
  "no-camera": {
    title: "No usable camera found",
    body: "We couldn't open a camera on this device. The ID scan needs a live camera — try another device.",
  },
  busy: {
    title: "Camera is busy",
    body: "Another app is using the camera. Close it and press retry.",
  },
  insecure: {
    title: "Camera needs a secure connection",
    body: "Browsers only allow camera access on HTTPS. Open this site over HTTPS and try again.",
  },
  unknown: {
    title: "Couldn't start the camera",
    body: "Something went wrong opening the camera. Press retry — if it persists, reload the page.",
  },
};

export default function ScanFlow({
  onComplete,
  compact = false,
  allowDemo = true,
}: {
  onComplete: (r: ScanResult) => void;
  compact?: boolean;
  allowDemo?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopToken = useRef(0);
  const mounted = useRef(true);
  const autoAdvTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);
  const frontDigitsRef = useRef<string | null>(null);

  const [started, setStarted] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const step = STEPS[stepIdx].id;

  const [camError, setCamError] = useState<CamError>(null);
  const [engineMsg, setEngineMsg] = useState<string | null>(null);
  const [engineFailed, setEngineFailed] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [attemptsUi, setAttemptsUi] = useState(0);
  const [flash, setFlash] = useState(false);

  type FrontFound = { digits: string; display: string; luhnOk: boolean; photo: string | null };
  const [front, setFront] = useState<FrontFound | null>(null);
  const [back, setBack] = useState<{ data: MrzData; photo: string | null; matches: boolean } | null>(null);
  const [mismatchPanel, setMismatchPanel] = useState(false);

  const [faceCountdown, setFaceCountdown] = useState<number | null>(null);
  const [faceBox, setFaceBox] = useState<FaceBox | null>(null);
  const [faceLostMsg, setFaceLostMsg] = useState(false);
  const [facePhoto, setFacePhoto] = useState<string | null>(null);
  const [viaDemo, setViaDemo] = useState(false);

  /* ------------------ camera plumbing ------------------ */

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const openCamera = useCallback(async (mode: "environment" | "user"): Promise<boolean> => {
    if (streamRef.current) return true;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCamError("insecure");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 960 } },
      });
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => {});
      }
      setCamError(null);
      return true;
    } catch (e) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        streamRef.current = stream;
        const v = videoRef.current;
        if (v) {
          v.srcObject = stream;
          await v.play().catch(() => {});
        }
        setCamError(null);
        return true;
      } catch {
        setCamError(classifyCamError(e));
        return false;
      }
    }
  }, []);

  /* ------------------ card scan (front / back) ------------------ */

  const runCardStep = useCallback(
    async (which: "front" | "back") => {
      const token = ++loopToken.current;
      const valueCounts = new Map<string, number>();
      let mismatchCount = 0;
      setCandidate(null);
      setScanning(false);
      setEngineFailed(false);
      setEngineMsg(null);
      setMismatchPanel(false);
      setAttemptsUi(0);

      const ok = await openCamera("environment");
      if (token !== loopToken.current || !ok) return;

      try {
        await loadOcrWorker((s) => setEngineMsg(s));
        if (token !== loopToken.current) return;
      } catch {
        setEngineFailed(true);
        return;
      }
      setEngineMsg(null);
      setScanning(true);

      while (token === loopToken.current && mounted.current) {
        const v = videoRef.current;
        if (!v || v.readyState < 2 || !v.videoWidth) {
          await sleep(250);
          continue;
        }
        const rect =
          which === "front"
            ? CARD_RECT
            : { x: CARD_RECT.x, y: CARD_RECT.y + CARD_RECT.h * 0.38, w: CARD_RECT.w, h: CARD_RECT.h * 0.62 };
        let text = "";
        try {
          const canvas = grabRegion(v, rect, 760, true);
          text = await ocrCanvas(canvas, which === "back" ? MRZ_WHITELIST : null);
        } catch {
          setEngineFailed(true);
          return;
        }
        if (token !== loopToken.current) return;

        setAttemptsUi((n) => n + 1);

        let digits: string | null = null;
        let mrz: MrzData | null = null;
        let lines: string[] | null = null;
        if (which === "front") {
          digits = extractEidNumber(text);
        } else {
          lines = findMrzLines(text);
          mrz = lines ? parseMrz(lines) : null;
          // front/back cross validation: a fuzzy window match against the
          // front reading repairs a single misread digit; a Luhn-valid window
          // is authoritative on its own
          digits = lines ? (findIdInMrz(lines, frontDigitsRef.current) ?? mrz?.idDigits ?? null) : null;
        }

        if (digits) {
          setCandidate(formatEidDisplay(digits));
          const luhnOk = luhnValid(digits);
          const seen = (valueCounts.get(digits) ?? 0) + 1;
          valueCounts.set(digits, seen);
          const need = luhnOk ? 2 : 5;
          const enough = seen >= need;

          if (which === "front") {
            if (enough) {
              setFlash(true);
              setTimeout(() => setFlash(false), 520);
              setScanning(false);
              setFront({ digits, display: formatEidDisplay(digits), luhnOk, photo: snapshot(v) });
              return;
            }
          } else {
            const ref = frontDigitsRef.current;
            const matches = ref ? digits === ref : true;
            if (!matches) mismatchCount++;
            // the MRZ must yield a usable record, not just any 15 digits:
            // a parsed birth date or a holder-name line is the floor (a
            // blurred digit-to-digit DOB misread must not block the capture)
            const structOk = !!mrz && !!(mrz.dob || mrz.surname);
            // two independent reads agreeing (front + this back window) is
            // already consensus — a handheld camera jitters, so waiting for
            // an exact same-string repeat would never fire on real cards
            const frontMatched = !!ref && digits === ref;
            const confirmed = enough || (frontMatched && structOk);
            if (confirmed && structOk && matches) {
              setFlash(true);
              setTimeout(() => setFlash(false), 520);
              setScanning(false);
              setBack({ data: mrz!, photo: snapshot(v), matches: true });
              return;
            }
            if (mismatchCount > 16) {
              setScanning(false);
              setMismatchPanel(true);
              return;
            }
          }
        } else if (which === "back" && mrz && (mrz.dob || mrz.surname)) {
          setCandidate("MRZ lines detected — aligning…");
        }
        await sleep(110);
      }
    },
    [openCamera]
  );

  /* ------------------ face scan ------------------ */

  const runFaceStep = useCallback(async () => {
    const token = ++loopToken.current;
    let stable = 0;
    let countdownEnd: number | null = null;
    setFaceBox(null);
    setFaceCountdown(null);
    setFaceLostMsg(false);
    setCandidate(null);
    setScanning(false);
    setEngineFailed(false);
    setEngineMsg(null);

    stopStream(); // switch to the front-facing camera
    const ok = await openCamera("user");
    if (token !== loopToken.current || !ok) return;

    try {
      await loadFaceDetector((s) => setEngineMsg(s));
      if (token !== loopToken.current) return;
    } catch {
      setEngineFailed(true);
      return;
    }
    setEngineMsg(null);
    setScanning(true);

    while (token === loopToken.current && mounted.current) {
      const v = videoRef.current;
      if (!v || v.readyState < 2 || !v.videoWidth) {
        await sleep(200);
        continue;
      }
      let hit: Awaited<ReturnType<typeof detectFace>> = null;
      try {
        hit = await detectFace(v);
      } catch {
        setEngineFailed(true);
        return;
      }
      if (token !== loopToken.current) return;

      let okFace = false;
      if (hit) {
        const vw = v.videoWidth || 640;
        const vh = v.videoHeight || 480;
        const cx = (hit.box.x + hit.box.w / 2) / vw;
        const cy = (hit.box.y + hit.box.h / 2) / vh;
        const wFrac = hit.box.w / vw;
        const hFrac = hit.box.h / vh;
        const centered = Math.abs(cx - 0.5) < 0.18 && Math.abs(cy - 0.5) < 0.24;
        const sized = wFrac > 0.13 && wFrac < 0.9 && hFrac > 0.1;
        okFace = centered && sized;
      }
      if (okFace && hit) {
        stable++;
        setFaceBox(hit.box);
      } else {
        stable = 0;
        setFaceBox(null);
      }

      if (stable < 8) {
        if (countdownEnd != null) {
          // lost the face mid-countdown
          countdownEnd = null;
          setFaceCountdown(null);
          setFaceLostMsg(true);
        }
        await sleep(90);
        continue;
      }

      if (countdownEnd == null) {
        countdownEnd = Date.now() + 2040;
        setFaceLostMsg(false);
        setFaceCountdown(3);
      } else {
        const remain = countdownEnd - Date.now();
        if (remain <= 0) {
          // capture
          setFlash(true);
          setTimeout(() => setFlash(false), 520);
          setFacePhoto(snapshot(v, 720));
          setFaceCountdown(null);
          setScanning(false);
          return;
        }
        const n = Math.max(1, Math.ceil(remain / 680));
        setFaceCountdown((prev) => (prev === n ? prev : n));
      }
      await sleep(80);
    }
  }, [openCamera, stopStream]);

  /* ------------------ orchestration ------------------ */

  const startStep = useCallback(
    (idx: number) => {
      setStepIdx(idx);
      setCamError(null);
    },
    []
  );

  // launch the engine for the active step (single source of truth)
  useEffect(() => {
    if (!started) return;
    const s = STEPS[stepIdx].id;
    if (s === "front" && !front) void runCardStep("front");
    else if (s === "back" && !back) void runCardStep("back");
    else if (s === "face" && !facePhoto) void runFaceStep();
  }, [started, stepIdx, front, back, facePhoto, runCardStep, runFaceStep]);

  // ?step= resume (also used by automated verification runs)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("step");
    const idx = STEPS.findIndex((s) => s.id === q);
    if (idx > 0) {
      setStarted(true);
      setStepIdx(idx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      loopToken.current++;
      if (autoAdvTimer.current) clearTimeout(autoAdvTimer.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  // keep the front reading in a ref for the back-step cross-check
  useEffect(() => {
    if (front) frontDigitsRef.current = front.digits;
  }, [front]);

  // auto-advance once a card step has its result
  useEffect(() => {
    if (!started) return;
    if (step === "front" && front) {
      const t = setTimeout(() => startStep(1), 1900);
      return () => clearTimeout(t);
    }
    if (step === "back" && back) {
      const t = setTimeout(() => startStep(2), 1900);
      return () => clearTimeout(t);
    }
  }, [started, step, front, back, startStep]);

  // fire onComplete once the face is captured
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    if (!facePhoto || completedRef.current) return;
    completedRef.current = true;
    const eidDigits = back?.data.idDigits ?? front?.digits ?? SCAN_DEMO.eidDigits;
    const mrz = back?.data ?? null;
    const name = mrz
      ? `${mrz.givenNames} ${mrz.surname}`.replace(/\s+/g, " ").trim() || null
      : viaDemo
        ? SCAN_DEMO.name
        : null;
    onCompleteRef.current({
      eid: { digits: eidDigits, display: formatEidDisplay(eidDigits), luhnOk: luhnValid(eidDigits) },
      mrz,
      name,
      dob: mrz?.dob ?? (viaDemo ? SCAN_DEMO.dob : null),
      sex: mrz?.sex ?? (viaDemo ? SCAN_DEMO.sex : null),
      nationality: mrz?.nationality ?? (viaDemo ? SCAN_DEMO.nationality : null),
      expiry: mrz?.expiry ?? (viaDemo ? SCAN_DEMO.expiry : null),
      facePhoto,
      viaDemo,
    });
  }, [facePhoto, back, front, viaDemo]);

  /* ------------------ demo path ------------------ */

  function useDemo() {
    loopToken.current++;
    stopStream();
    setViaDemo(true);
    setFront({
      digits: SCAN_DEMO.eidDigits,
      display: formatEidDisplay(SCAN_DEMO.eidDigits),
      luhnOk: luhnValid(SCAN_DEMO.eidDigits),
      photo: null,
    });
    setBack({ data: SCAN_DEMO.mrz, photo: null, matches: true });
    setFacePhoto(null);
    setFaceCountdown(null);
    setStarted(true);
    setStepIdx(2); // the face step still scans live
  }

  function restart() {
    loopToken.current++;
    stopStream();
    completedRef.current = false;
    frontDigitsRef.current = null;
    setStarted(false);
    setStepIdx(0);
    setFront(null);
    setBack(null);
    setFacePhoto(null);
    setViaDemo(false);
    setCandidate(null);
    setFaceBox(null);
    setFaceCountdown(null);
    setMismatchPanel(false);
    setEngineFailed(false);
    setCamError(null);
  }

  /* ------------------ render ------------------ */

  const stepDone = {
    front: !!front,
    back: !!back,
    face: !!facePhoto,
  };
  const found =
    (step === "front" && front) || (step === "back" && back) || (step === "face" && facePhoto) || null;

  return (
    <div className={compact ? "" : ""}>
      {/* step chips */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        {STEPS.map((s, i) => {
          const done = stepDone[s.id];
          const active = i === stepIdx;
          return (
            <div
              key={s.id}
              className={`flex items-center justify-center gap-1.5 rounded-sm border px-1.5 py-2 font-mono text-[9.5px] uppercase tracking-[0.06em] transition-colors sm:text-[10.5px] ${
                done
                  ? "border-eggplant-600/30 bg-eggplant-600/10 text-eggplant-600"
                  : active
                    ? "border-eggplant-700 bg-eggplant-950 text-beige-100"
                    : "border-eggplant-200/70 bg-eggplant-50 text-eggplant-400"
              }`}
            >
              {done ? (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
              ) : (
                <span className={active ? "text-blush-300" : ""}>{i + 1}</span>
              )}
              <span className="truncate">{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* viewfinder */}
      <div className="overflow-hidden rounded-md border border-eggplant-900 bg-plum-grad shadow-card">
        <div className="flex min-h-[230px] items-center justify-center bg-eggplant-950/50 sm:min-h-[300px]">
          <div className="relative inline-block">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="block max-h-[60vh] w-auto max-w-full"
              aria-label="Live camera preview"
            />
            <div className="pointer-events-none absolute inset-0">
              {step !== "face" ? (
                <div
                  className="absolute rounded-[10px]"
                  style={{
                    left: `${CARD_RECT.x * 100}%`,
                    top: `${CARD_RECT.y * 100}%`,
                    width: `${CARD_RECT.w * 100}%`,
                    height: `${CARD_RECT.h * 100}%`,
                  }}
                >
                  {["border-l-2 border-t-2 rounded-tl-lg", "border-r-2 border-t-2 rounded-tr-lg", "border-l-2 border-b-2 rounded-bl-lg", "border-r-2 border-b-2 rounded-br-lg"].map(
                    (pos, i) => (
                      <span
                        key={i}
                        className={`absolute h-5 w-5 border-beige-100/90 sm:h-6 sm:w-6 ${pos} ${
                          found ? "border-blush-300" : ""
                        }`}
                      />
                    )
                  )}
                  {scanning && !found && (
                    <div className="absolute inset-x-2 animate-scan-line">
                      <div className="h-[3px] w-full rounded-full bg-blush-200 shadow-[0_0_16px_rgba(220,198,212,0.9)]" />
                    </div>
                  )}
                  {/* the dashed inner band shows where the OCR actually reads
                      on the back step — the three MRZ lines must sit there */}
                  {step === "back" && (
                    <div
                      className="absolute left-0 right-0 flex items-start justify-center"
                      style={{
                        top: `${(MRZ_BAND.y - CARD_RECT.y) / CARD_RECT.h * 100}%`,
                        height: `${MRZ_BAND.h / CARD_RECT.h * 100}%`,
                      }}
                    >
                      <div className="absolute inset-0 rounded-[6px] border-2 border-dashed border-beige-100/50" />
                      <span className="absolute -top-4 rounded-sm bg-eggplant-950/80 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] text-beige-200/90">
                        3 lines here
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className="absolute rounded-[50%] border-2 border-beige-100/60"
                  style={{
                    left: `${FACE_RECT.x * 100}%`,
                    top: `${FACE_RECT.y * 100}%`,
                    width: `${FACE_RECT.w * 100}%`,
                    height: `${FACE_RECT.h * 100}%`,
                  }}
                />
              )}
              {faceBox && step === "face" && (
                <motion.div
                  initial={false}
                  className="absolute rounded-[18%] border-2 border-blush-300"
                  style={{
                    left: `${faceBox.x / (videoRef.current?.videoWidth || 1) * 100}%`,
                    top: `${faceBox.y / (videoRef.current?.videoHeight || 1) * 100}%`,
                    width: `${faceBox.w / (videoRef.current?.videoWidth || 1) * 100}%`,
                    height: `${faceBox.h / (videoRef.current?.videoHeight || 1) * 100}%`,
                  }}
                />
              )}

              {faceCountdown != null && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.span
                    key={faceCountdown}
                    initial={{ scale: 1.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-display text-[4.5rem] font-light text-beige-50 drop-shadow-[0_2px_18px_rgba(0,0,0,0.65)]"
                  >
                    {faceCountdown}
                  </motion.span>
                </div>
              )}

              {flash && (
                <motion.div
                  initial={{ opacity: 0.9 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.55 }}
                  className="absolute inset-0 bg-beige-100"
                />
              )}
            </div>
          </div>
        </div>

        {/* live status bar */}
        <div className="flex min-h-[38px] flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-eggplant-900/70 bg-eggplant-950 px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-beige-200/80 sm:text-[10.5px]">
          <span className="flex items-center gap-2">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${scanning ? "animate-ping bg-blush-300" : found ? "bg-blush-300" : "bg-eggplant-600"}`} />
            <span className="truncate">
              {found
                ? "Captured"
                : engineMsg
                  ? engineMsg
                  : scanning
                    ? `${STEPS[stepIdx].label} · live`
                    : camError || engineFailed
                      ? "Paused"
                      : started
                        ? "Starting camera…"
                        : "Ready"}
            </span>
          </span>
          {candidate && !found && <span className="truncate text-blush-200">Reading: {candidate}</span>}
          {scanning && !candidate && !found && attemptsUi > 6 && (
            <span className="text-beige-200/50">Fill the frame · avoid glare</span>
          )}
          {faceLostMsg && step === "face" && <span className="text-blush-300">Hold still — face lost</span>}
        </div>
      </div>

      <p className="mt-3 text-center text-[12.5px] leading-relaxed text-eggplant-400">
        {STEPS[stepIdx].hint}
      </p>

      {/* error / decision panels */}
      <AnimatePresence>
        {camError && (
          <motion.div key="cam-err" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-4 rounded-sm border border-blush-600/30 bg-blush-600/10 p-4">
            <p className="text-[13.5px] font-bold text-blush-600">{CAM_ERRORS[camError].title}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-eggplant-500">{CAM_ERRORS[camError].body}</p>
            <button onClick={() => { setCamError(null); startStep(stepIdx); }} className="btn-primary mt-4 !py-2.5 text-[12px]">
              Retry camera
            </button>
          </motion.div>
        )}
        {engineFailed && !camError && (
          <motion.div key="eng-err" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-4 rounded-sm border border-blush-600/30 bg-blush-600/10 p-4">
            <p className="text-[13.5px] font-bold text-blush-600">The scanner could not load</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-eggplant-500">
              The card and face readers load from the web when the scan starts. Check the connection and retry.
            </p>
            <button onClick={() => { setEngineFailed(false); startStep(stepIdx); }} className="btn-primary mt-4 !py-2.5 text-[12px]">
              Retry scanner
            </button>
          </motion.div>
        )}
        {mismatchPanel && (
          <motion.div key="mis" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-4 rounded-sm border border-blush-600/30 bg-blush-600/10 p-4">
            <p className="text-[13.5px] font-bold text-blush-600">Front and back numbers disagree</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-eggplant-500">
              The front read <span className="font-mono">{front?.display}</span> while the back MRZ reads{" "}
              <span className="font-mono">{candidate}</span>. Clean the card and re-scan — or continue with the
              back (MRZ) reading.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button onClick={() => { setMismatchPanel(false); startStep(1); }} className="btn-primary !py-2.5 text-[12px]">
                Re-scan the back
              </button>
              <button onClick={restart} className="btn-ghost !py-2.5 text-[12px]">
                Start over
              </button>
              {back == null && (
                <button
                  onClick={() => {
                    setMismatchPanel(false);
                    // adopt the back reading and continue to the face step
                    if (front && candidate) {
                      const digits = candidate.replace(/\D/g, "");
                      frontDigitsRef.current = digits;
                      setFront({ ...front, digits, display: formatEidDisplay(digits), luhnOk: luhnValid(digits) });
                    }
                    setStepIdx(2);
                  }}
                  className="btn-ghost !py-2.5 text-[12px]"
                >
                  Continue with back reading
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* step result panel */}
      <AnimatePresence mode="wait">
        {found && (
          <motion.div
            key={step + "-result"}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="mt-5 rounded-md border border-eggplant-200/80 bg-white/90 p-5 shadow-card sm:p-6"
          >
            {step === "front" && front && (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="order-2 min-w-0 flex-1 sm:order-1">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-eggplant-400">
                    <CheckBadge /> Front captured
                  </p>
                  <p className="mt-3 break-all font-display text-[1.4rem] font-semibold tracking-wide text-eggplant-800 sm:text-[1.55rem]">
                    {front.display}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Tick ok={front.luhnOk} label={front.luhnOk ? "Luhn ✓" : "Luhn n/a"} />
                    <Tick ok label="15-digit ✓" />
                  </div>
                  <button onClick={() => startStep(1)} className="btn-primary mt-5 !py-2.5 text-[12px]">
                    Continue to the back
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>
                </div>
                {front.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={front.photo} alt="Captured Emirates ID front" className="order-1 h-24 w-auto rounded-sm border border-eggplant-200/70 object-cover shadow-card sm:order-2 sm:h-32" />
                )}
              </div>
            )}

            {step === "back" && back && (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="order-2 min-w-0 flex-1 sm:order-1">
                  <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-eggplant-400">
                    <CheckBadge /> Back captured · MRZ parsed
                  </p>
                  <div className="mt-3 space-y-1.5">
                    {[
                      ["Name", `${back.data.givenNames} ${back.data.surname}`.trim() || "—"],
                      ["DOB", back.data.dob ?? "—"],
                      ["Sex", back.data.sex ?? "—"],
                      ["Nationality", back.data.nationality || "—"],
                      ["Expiry", back.data.expiry ?? "—"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.1em] text-eggplant-400">
                        <span className="shrink-0">{k}</span>
                        <span className="truncate text-right text-[11.5px] normal-case tracking-normal text-eggplant-700">{v}</span>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2 border-t border-eggplant-200/60 pt-2.5">
                      <Tick ok={back.matches} label="matches front" />
                      <Tick ok={back.data.dobCheckOk} label="DOB digit" />
                      <Tick ok={back.data.expiryCheckOk} label="expiry digit" />
                      <Tick ok={back.data.compositeOk} label="composite" />
                    </div>
                  </div>
                  <button onClick={() => startStep(2)} className="btn-primary mt-5 !py-2.5 text-[12px]">
                    Continue to face scan
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>
                </div>
                {back.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={back.photo} alt="Captured Emirates ID back" className="order-1 h-24 w-auto rounded-sm border border-eggplant-200/70 object-cover shadow-card sm:order-2 sm:h-32" />
                )}
              </div>
            )}

            {step === "face" && facePhoto && (
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={facePhoto} alt="Captured live face photo" className="h-24 w-24 shrink-0 rounded-full border-2 border-eggplant-600 object-cover shadow-card sm:h-28 sm:w-28" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-eggplant-400 sm:justify-start">
                    <CheckBadge /> Live face captured
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-eggplant-500">
                    Your face was detected in the live feed and captured straight from the camera — identity
                    verification complete.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* intro / start */}
      {!started && (
        <div className="mt-5 rounded-md border border-eggplant-200/80 bg-white/90 p-5 shadow-card sm:p-6">
          <p className="text-[13.5px] leading-relaxed text-eggplant-500">
            {compact ? (
              <>
                A <strong className="font-semibold text-eggplant-700">live camera scan</strong> — Emirates ID
                front, back, then your face. Uploads are disabled; the camera is the only way in.
              </>
            ) : (
              <>
                This is a <strong className="font-semibold text-eggplant-700">live camera scan</strong>. The
                front and back of your Emirates ID are read by on-device OCR — MRZ check digits included — then
                your face is detected live. Photo uploads are disabled on purpose: the camera is the only way in.
              </>
            )}
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            <button
              onClick={() => {
                setStarted(true);
                startStep(0);
              }}
              className="btn-primary w-full"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7l-7 5 7 5V7z" /><rect x="1" y="5" width="15" height="14" rx="2" /></svg>
              Start the live scan
            </button>
            {allowDemo && (
              <button onClick={useDemo} className="btn-ghost w-full !py-2.5 text-[12px]">
                No card with you? Load the demo patient
              </button>
            )}
          </div>
          <p className="mt-3 text-center text-[11.5px] text-eggplant-300">
            Frames are processed on your device and never stored.
          </p>
        </div>
      )}

      {/* restart */}
      {started && (front || back || facePhoto) && (
        <button
          onClick={restart}
          className="mx-auto mt-4 block text-center font-mono text-[10.5px] uppercase tracking-[0.1em] text-eggplant-400 underline decoration-eggplant-200 underline-offset-4 hover:text-eggplant-600"
        >
          Restart the scan
        </button>
      )}
    </div>
  );
}

function CheckBadge() {
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-eggplant-600 text-beige-50">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
    </span>
  );
}

function Tick({ ok, label }: { ok: boolean | null; label: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] ${
        ok === null
          ? "bg-eggplant-100/60 text-eggplant-400"
          : ok
            ? "bg-eggplant-600/10 text-eggplant-600"
            : "bg-blush-600/10 text-blush-600"
      }`}
    >
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        {ok === false ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M20 6 9 17l-5-5" />}
      </svg>
      {label}
    </span>
  );
}
