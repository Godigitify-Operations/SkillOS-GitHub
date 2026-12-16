"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api/client";

export type MediaPermissionStatus =
  | "idle"
  | "requesting"
  | "active"
  | "denied"
  | "stopped";

export type FaceDetectionStatus =
  | "idle"
  | "initializing"
  | "ok"
  | "no_face"
  | "multiple_faces"
  | "unavailable";

export type VadDetectionStatus = "idle" | "initializing" | "active" | "unavailable";

export interface ProctoringAlertEntry {
  id: string;
  signal: string;
  detail: string;
  severity: string;
  detectedAt: string;
}

export interface UseAutomatedProctoringOptions {
  slug: string;
  contestId?: string;
  enabled: boolean;
  fullScreenEnforcement: boolean;
  disableClipboard?: boolean;
  tabSwitchLimit: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  getDraftsSnapshot?: () => Record<string, string>;
  onAutoSubmit: () => void;
}

export interface AutomatedProctoringState {
  isStarted: boolean;
  isStarting: boolean;
  cameraStatus: MediaPermissionStatus;
  micStatus: MediaPermissionStatus;
  screenStatus: MediaPermissionStatus;
  isFullscreen: boolean;
  pageVisible: boolean;
  recordingActive: boolean;
  uploadedChunks: number;
  failedChunks: number;
  faceCount: number | null;
  faceStatus: FaceDetectionStatus;
  vadStatus: VadDetectionStatus;
  speechActive: boolean;
  violationCount: number;
  tabSwitchLimit: number;
  audioAlertCount: number;
  multiFaceAlertCount: number;
  autoSubmitTriggered: boolean;
  testCancelled: boolean;
  cancellationReason: string | null;
  recentAlerts: ProctoringAlertEntry[];
  startProctoring: () => Promise<void>;
  reenterFullscreen: () => Promise<boolean>;
  restartScreenShare: () => Promise<boolean>;
  stopProctoring: () => void;
}

const CHUNK_TIMESLICE_MS = 10_000;
const FACE_CHECK_INTERVAL_MS = 2_000;
const CLIENT_SIGNAL_COOLDOWN_MS = 6_000;
const AUDIO_SIGNAL_COOLDOWN_MS = 15_000;
export const MAX_PROCTORING_VIOLATIONS = 2;
const MIN_SPEECH_RMS = 0.024;
const MIN_CLEAR_SPEECH_DURATION_MS = 450;
function pickSupportedMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

export function useAutomatedProctoring({
  slug,
  contestId,
  enabled,
  fullScreenEnforcement,
  disableClipboard = false,
  tabSwitchLimit,
  videoRef,
  getDraftsSnapshot,
  onAutoSubmit,
}: UseAutomatedProctoringOptions): AutomatedProctoringState {

  const [isStarted, setIsStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<MediaPermissionStatus>("idle");
  const [micStatus, setMicStatus] = useState<MediaPermissionStatus>("idle");
  const [screenStatus, setScreenStatus] = useState<MediaPermissionStatus>("idle");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [recordingActive, setRecordingActive] = useState(false);
  const [uploadedChunks, setUploadedChunks] = useState(0);
  const [failedChunks, setFailedChunks] = useState(0);
  const [faceCount, setFaceCount] = useState<number | null>(null);
  const [faceStatus, setFaceStatus] = useState<FaceDetectionStatus>("idle");
  const [vadStatus, setVadStatus] = useState<VadDetectionStatus>("idle");
  const [speechActive, setSpeechActive] = useState(false);
  const [violationCount, setViolationCount] = useState(0);
  const [audioAlertCount, setAudioAlertCount] = useState(0);
  const [multiFaceAlertCount, setMultiFaceAlertCount] = useState(0);
  const [autoSubmitTriggered, setAutoSubmitTriggered] = useState(false);
  const [testCancelled, setTestCancelled] = useState(false);
  const [cancellationReason, setCancellationReason] = useState<string | null>(null);
  const [recentAlerts, setRecentAlerts] = useState<ProctoringAlertEntry[]>([]);

  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraRecorderRef = useRef<MediaRecorder | null>(null);
  const screenRecorderRef = useRef<MediaRecorder | null>(null);
  const cameraChunkIdxRef = useRef(0);
  const screenChunkIdxRef = useRef(0);
  const faceTimerRef = useRef<number | null>(null);
  const faceDetectorRef = useRef<{ detectForVideo: (v: HTMLVideoElement, t: number) => { detections?: unknown[] }; close?: () => void } | null>(null);
  const objectDetectorRef = useRef<{ detectForVideo: (v: HTMLVideoElement, t: number) => { detections?: Array<{ categories?: Array<{ categoryName?: string; score?: number }> }> }; close?: () => void } | null>(null);
  const vadRef = useRef<{ destroy?: () => void; pause?: () => Promise<void> } | null>(null);
  const lastSignalAtRef = useRef<Record<string, number>>({});
  const missingFaceStreakRef = useRef(0);
  const multipleFaceStreakRef = useRef(0);
  const phoneStreakRef = useRef(0);
  const audioCountRef = useRef(0);
  const clearSpeechDurationRef = useRef(0);
  const multiFaceCountRef = useRef(0);
  const autoSubmittedRef = useRef(false);
  const cancelledRef = useRef(false);
  const isMountedRef = useRef(true);
  const isStartedRef = useRef(false);

  useEffect(() => {
    isStartedRef.current = isStarted;
  }, [isStarted]);

  const getDraftsSnapshotRef = useRef(getDraftsSnapshot);
  useEffect(() => {
    getDraftsSnapshotRef.current = getDraftsSnapshot;
  }, [getDraftsSnapshot]);

  const onAutoSubmitRef = useRef(onAutoSubmit);
  useEffect(() => {
    onAutoSubmitRef.current = onAutoSubmit;
  }, [onAutoSubmit]);

  const stopProctoringRef = useRef<() => void>(() => {});

  const triggerCancellation = useCallback((reason: string) => {
    if (cancelledRef.current) return;
    cancelledRef.current = true;
    setTestCancelled(true);
    setCancellationReason(reason);
    toast.error(reason);
    stopProctoringRef.current();
    if (typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  const reportIntegritySignal = useCallback(
    async (signal: string, detail: string, showToast = true) => {
      if (!enabled || cancelledRef.current) return;

      const cooldownKey =
        signal === "visibility_hidden" ||
        signal === "window_blur" ||
        signal === "tab_switch"
          ? "tab_focus"
          : signal;
      const now = Date.now();
      const lastSent = lastSignalAtRef.current[cooldownKey] ?? 0;
      const cooldownMs = signal === "speech_detected"
        ? AUDIO_SIGNAL_COOLDOWN_MS
        : CLIENT_SIGNAL_COOLDOWN_MS;
      if (now - lastSent < cooldownMs) {
        return;
      }
      lastSignalAtRef.current[cooldownKey] = now;

      if (signal === "speech_detected") {
        audioCountRef.current += 1;
        setAudioAlertCount(audioCountRef.current);
      } else if (signal === "multiple_faces_detected") {
        multiFaceCountRef.current += 1;
        setMultiFaceAlertCount(multiFaceCountRef.current);
      }

      if (showToast) {
        toast.warning(`Proctoring rule: ${detail}`);
      }

      try {
        const isStrikeSignal =
          tabSwitchLimit > 0 &&
          (signal === "visibility_hidden" ||
            signal === "window_blur" ||
            signal === "fullscreen_exit");
        const drafts = isStrikeSignal ? getDraftsSnapshotRef.current?.() : undefined;
        const res = await api.learnerContests.recordIntegrityEvent(slug, {
          signal,
          detail,
          contestId,
          ...(drafts && Object.keys(drafts).length > 0 ? { drafts } : {}),
        });
        const alert = res.data;
        if (!isMountedRef.current) return;

        setViolationCount((prev) => Math.max(prev, alert.tabSwitches ?? prev));
        if (typeof alert.audioAlertsCount === "number") {
          audioCountRef.current = Math.max(audioCountRef.current, alert.audioAlertsCount);
          setAudioAlertCount(audioCountRef.current);
        }
        if (typeof alert.multiFaceAlertsCount === "number") {
          multiFaceCountRef.current = Math.max(
            multiFaceCountRef.current,
            alert.multiFaceAlertsCount,
          );
          setMultiFaceAlertCount(multiFaceCountRef.current);
        }

        setRecentAlerts((prev) => [
          {
            id: alert.id,
            signal: alert.signal,
            detail: alert.detail,
            severity: alert.severity,
            detectedAt: alert.detectedAt,
          },
          ...prev.slice(0, 4),
        ]);

        if (alert.testCancelled) {
          triggerCancellation(
            alert.cancellationReason ||
              "Test cancelled due to repeated automated proctoring violations.",
          );
          return;
        }

        if (alert.autoSubmitTriggered && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          setAutoSubmitTriggered(true);
          toast.error(
            "Automated proctoring limit reached. Submitting your contest responses now.",
          );
          onAutoSubmitRef.current();
        }
      } catch {
        // Keep local tracking if API is temporarily unreachable (e.g. preview mode)
      }
    },
    [contestId, enabled, slug, tabSwitchLimit, triggerCancellation],
  );

  const uploadChunk = useCallback(
    async (blob: Blob, mediaType: "camera" | "screen", chunkIndex: number) => {
      if (!blob || blob.size === 0 || !enabled) return;
      try {
        await api.learnerContests.uploadProctoringChunk(slug, {
          chunkIndex,
          mediaType,
          file: blob,
          contestId,
        });
        if (isMountedRef.current) {
          setUploadedChunks((c) => c + 1);
        }
      } catch {
        if (isMountedRef.current) {
          setFailedChunks((c) => c + 1);
        }
      }
    },
    [contestId, enabled, slug],
  );

  const startChunkedRecorder = useCallback(
    (stream: MediaStream, mediaType: "camera" | "screen") => {
      if (typeof MediaRecorder === "undefined") return null;

      const mimeType = pickSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 350_000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          const idx =
            mediaType === "camera"
              ? cameraChunkIdxRef.current++
              : screenChunkIdxRef.current++;
          void uploadChunk(event.data, mediaType, idx);
        }
      };

      recorder.onstart = () => {
        if (isMountedRef.current) setRecordingActive(true);
      };

      recorder.onerror = () => {
        if (isMountedRef.current && mediaType === "camera") {
          setRecordingActive(false);
        }
      };

      recorder.start(CHUNK_TIMESLICE_MS);
      return recorder;
    },
    [uploadChunk],
  );

  const initFaceDetection = useCallback(async () => {
    setFaceStatus("initializing");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "/proctoring/wasm",
      );
      const detector = await vision.FaceDetector.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "/proctoring/models/blaze_face_short_range.tflite",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        minDetectionConfidence: 0.58,
      });

      if (!isMountedRef.current) {
        detector.close?.();
        return;
      }

      faceDetectorRef.current = detector;
      try {
        objectDetectorRef.current = await vision.ObjectDetector.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: "/proctoring/models/efficientdet_lite0.tflite",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          scoreThreshold: 0.65,
          maxResults: 10,
        });
      } catch {
        // Phone detection is unavailable in this browser; face detection remains active.
      }
      setFaceStatus("ok");

      if (faceTimerRef.current !== null) {
        window.clearInterval(faceTimerRef.current);
      }
      faceTimerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        const activeDetector = faceDetectorRef.current;
        if (!video || !activeDetector || video.readyState < 2) return;

        try {
          const result = activeDetector.detectForVideo(video, performance.now());
          const count = result.detections?.length ?? 0;
          setFaceCount(count);

          if (count === 0) {
            missingFaceStreakRef.current += 1;
            multipleFaceStreakRef.current = 0;
            setFaceStatus("no_face");
            if (missingFaceStreakRef.current >= 3) {
              void reportIntegritySignal(
                "no_face_detected",
                "No face detected in camera frame",
              );
            }
          } else if (count > 1) {
            missingFaceStreakRef.current = 0;
            multipleFaceStreakRef.current += 1;
            setFaceStatus("multiple_faces");
            if (multipleFaceStreakRef.current >= 2) {
              void reportIntegritySignal(
                "multiple_faces_detected",
                `Multiple people detected in camera frame (${count})`,
              );
            }
          } else {
            missingFaceStreakRef.current = 0;
            multipleFaceStreakRef.current = 0;
            setFaceStatus("ok");
          }
          const objectResult = objectDetectorRef.current?.detectForVideo(video, performance.now());
          const phoneDetected = objectResult?.detections?.some((detection) =>
            detection.categories?.some((category) =>
              category.categoryName?.toLowerCase() === "cell phone" && (category.score ?? 0) >= 0.62,
            ),
          );
          if (phoneDetected) {
            phoneStreakRef.current += 1;
            if (phoneStreakRef.current >= 2) {
              void reportIntegritySignal("phone_detected", "A phone was detected in camera frame");
            }
          } else {
            phoneStreakRef.current = 0;
          }
        } catch {
          // Ignore transient frame decode errors
        }
      }, FACE_CHECK_INTERVAL_MS);
    } catch {
      if (isMountedRef.current) {
        setFaceStatus("unavailable");
      }
    }
  }, [reportIntegritySignal]);

  const initSpeechDetection = useCallback(
    async (micStream: MediaStream) => {
      setVadStatus("initializing");
      try {
        const { MicVAD } = await import("@ricky0123/vad-web");
        const vad = await MicVAD.new({
          model: "legacy",
          // Keep requiring sustained speech while allowing slightly quieter voice activity through.
          positiveSpeechThreshold: 0.66,
          negativeSpeechThreshold: 0.5,
          minSpeechMs: 900,
          baseAssetPath: "/proctoring/vad/",
          onnxWASMBasePath: "/proctoring/onnx/",
          getStream: async () => micStream,
          pauseStream: async () => {},
          resumeStream: async () => micStream,
          startOnLoad: true,
          onFrameProcessed: (probabilities, frame) => {
            let sumSquares = 0;
            for (let i = 0; i < frame.length; i++) {
              sumSquares += frame[i] * frame[i];
            }
            const rms = Math.sqrt(sumSquares / frame.length);
            if (probabilities.isSpeech >= 0.66 && rms >= MIN_SPEECH_RMS) {
              clearSpeechDurationRef.current += (frame.length / 16_000) * 1_000;
            } else if (probabilities.isSpeech < 0.5) {
              clearSpeechDurationRef.current = 0;
            }
          },
          onSpeechRealStart: () => {
            if (!isMountedRef.current) return;
            if (clearSpeechDurationRef.current < MIN_CLEAR_SPEECH_DURATION_MS) return;
            setSpeechActive(true);
            void reportIntegritySignal(
              "speech_detected",
              "Voice / speech activity detected during proctored session",
            );
          },
          onSpeechEnd: () => {
            clearSpeechDurationRef.current = 0;
            if (isMountedRef.current) {
              setSpeechActive(false);
            }
          },
          onVADMisfire: () => {
            clearSpeechDurationRef.current = 0;
            if (isMountedRef.current) {
              setSpeechActive(false);
            }
          },
        });

        if (!isMountedRef.current) {
          vad.destroy?.();
          return;
        }

        vadRef.current = vad;
        setVadStatus("active");
      } catch {
        if (isMountedRef.current) {
          setVadStatus("unavailable");
        }
      }
    },
    [reportIntegritySignal],
  );

  const requestScreenShare = useCallback(async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenStatus("denied");
      return false;
    }
    setScreenStatus("requesting");
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      screenStreamRef.current?.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = screenStream;
      setScreenStatus("active");

      const videoTrack = screenStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          if (!isMountedRef.current) return;
          setScreenStatus("stopped");
          if (screenRecorderRef.current?.state === "recording") {
            screenRecorderRef.current.stop();
          }
          void reportIntegritySignal(
            "screen_share_stopped",
            "Screen sharing was stopped during the contest",
          );
        };
      }

      screenRecorderRef.current = startChunkedRecorder(screenStream, "screen");
      return true;
    } catch {
      setScreenStatus("denied");
      return false;
    }
  }, [reportIntegritySignal, startChunkedRecorder]);

  const reenterFullscreen = useCallback(async (showToast = true): Promise<boolean> => {
    if (typeof document === "undefined") return false;
    if (document.fullscreenElement) return true;
    if (document.fullscreenEnabled === false || !document.documentElement.requestFullscreen) {
      if (showToast) {
        toast.error("Fullscreen is unavailable here. Open the contest in a supported browser tab.");
      }
      return false;
    }
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
      return true;
    } catch {
      if (showToast) {
        toast.error("Fullscreen was blocked. Allow fullscreen for this site, then try again.");
      }
      return false;
    }
  }, []);

  const stopProctoring = useCallback(() => {
    if (faceTimerRef.current !== null) {
      window.clearInterval(faceTimerRef.current);
      faceTimerRef.current = null;
    }
    faceDetectorRef.current?.close?.();
    faceDetectorRef.current = null;
    objectDetectorRef.current?.close?.();
    objectDetectorRef.current = null;

    vadRef.current?.destroy?.();
    vadRef.current = null;

    if (cameraRecorderRef.current?.state === "recording") {
      cameraRecorderRef.current.stop();
    }
    cameraRecorderRef.current = null;

    if (screenRecorderRef.current?.state === "recording") {
      screenRecorderRef.current.stop();
    }
    screenRecorderRef.current = null;

    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;

    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;

    setRecordingActive(false);
  }, []);

  const startProctoring = useCallback(async () => {
    if (isStarting || isStarted) return;
    setIsStarting(true);

    try {
      const wasAlreadyFullscreen =
        typeof document !== "undefined" && Boolean(document.fullscreenElement);
      setCameraStatus("requesting");
      setMicStatus("requesting");

      const resetFailedStart = () => {
        stopProctoring();
        setCameraStatus("idle");
        setMicStatus("idle");
        setScreenStatus("idle");
        if (!wasAlreadyFullscreen && typeof document !== "undefined" && document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      };

      // Request fullscreen first while the start-button gesture is still active. Opening the
      // screen picker first can consume or suspend that activation in some browsers.
      const fullscreenPromise = fullScreenEnforcement
        ? reenterFullscreen(false)
        : Promise.resolve(true);
      const screenSharePromise = requestScreenShare();
      let mediaRequest: Promise<MediaStream | null> = Promise.resolve(null);
      if (navigator.mediaDevices?.getUserMedia) {
        mediaRequest = navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: true,
        }).catch(() => null);
      }

      const [screenOk, fsOk, mediaStream] = await Promise.all([
        screenSharePromise,
        fullscreenPromise,
        mediaRequest,
      ]);

      const hasVideo = Boolean(mediaStream && mediaStream.getVideoTracks().length > 0);
      const hasAudio = Boolean(mediaStream && mediaStream.getAudioTracks().length > 0);

      if (!mediaStream || !hasVideo || !hasAudio) {
        mediaStream?.getTracks().forEach((t) => t.stop());
        resetFailedStart();
        setCameraStatus(hasVideo ? "idle" : "denied");
        setMicStatus(hasAudio ? "idle" : "denied");
        if (!hasVideo) {
          void reportIntegritySignal("camera_denied", "Camera permission was denied");
        }
        if (!hasAudio) {
          void reportIntegritySignal("mic_denied", "Microphone permission was denied");
        }
        toast.error("Camera and microphone access are required to start the contest.");
        return;
      }

      cameraStreamRef.current = mediaStream;
      setCameraStatus("active");
      setMicStatus("active");

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      mediaStream.getVideoTracks().forEach((track) => {
        track.onended = () => {
          if (!isMountedRef.current) return;
          setCameraStatus("stopped");
          void reportIntegritySignal(
            "camera_stopped",
            "Camera feed was stopped during the contest",
          );
        };
      });

      mediaStream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          if (!isMountedRef.current) return;
          setMicStatus("stopped");
          void reportIntegritySignal(
            "mic_stopped",
            "Microphone feed was stopped during the contest",
          );
        };
      });

      if (!screenOk) {
        resetFailedStart();
        toast.error("Screen sharing is required to start the contest.");
        return;
      }

      if (fullScreenEnforcement && !fsOk && !document.fullscreenElement) {
        const fullscreenAfterScreenPick = await reenterFullscreen(false);
        if (!fullscreenAfterScreenPick) {
          resetFailedStart();
          toast.error("Fullscreen could not start automatically. Please allow fullscreen and try again.");
          return;
        }
      }

      cameraRecorderRef.current = startChunkedRecorder(mediaStream, "camera");
      void initFaceDetection();
      const audioOnlyStream = new MediaStream(mediaStream.getAudioTracks());
      void initSpeechDetection(audioOnlyStream);

      setIsStarted(true);
    } finally {
      setIsStarting(false);
    }
  }, [
    fullScreenEnforcement,
    initFaceDetection,
    initSpeechDetection,
    isStarted,
    isStarting,
    reenterFullscreen,
    reportIntegritySignal,
    requestScreenShare,
    startChunkedRecorder,
    stopProctoring,
    videoRef,
  ]);

  // Browser event listeners: page hidden/visible, window blur, fullscreen exit, clipboard lock
  useEffect(() => {
    if (!enabled) return;

    const handleVisibilityChange = () => {
      const visible = document.visibilityState === "visible";
      setPageVisible(visible);
      if (!visible && isStartedRef.current) {
        void reportIntegritySignal(
          "visibility_hidden",
          "Browser tab hidden or switched away from contest",
        );
      }
    };

    const handleWindowBlur = () => {
      if (isStartedRef.current) {
        void reportIntegritySignal(
          "window_blur",
          "Contest window lost focus",
        );
      }
    };

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs && fullScreenEnforcement && isStartedRef.current) {
        void reportIntegritySignal(
          "fullscreen_exit",
          "Exited required fullscreen mode",
        );
      }
    };

    const handleClipboard = (e: ClipboardEvent) => {
      e.preventDefault();
      if (isStartedRef.current) {
        void reportIntegritySignal(
          "clipboard_paste",
          `Clipboard ${e.type} blocked by proctoring rules`,
        );
      } else {
        toast.warning("Copy/paste is disabled for this proctored contest.");
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleKeyGuard = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isPrintScreen =
        key === "printscreen" || key === "print screen" || e.code === "PrintScreen";
      const isMacScreenshot =
        e.metaKey &&
        e.shiftKey &&
        (["3", "4", "5", "6"].includes(key) ||
          ["Digit3", "Digit4", "Digit5", "Digit6"].includes(e.code));
      const isWinSnip = (e.metaKey || e.ctrlKey) && e.shiftKey && key === "s";

      if (isPrintScreen || isMacScreenshot || isWinSnip) {
        e.preventDefault();
        try {
          void navigator.clipboard?.writeText?.("");
        } catch {
          // Ignore clipboard permissions
        }
        if (isStartedRef.current) {
          void reportIntegritySignal(
            "screenshot_attempt",
            "Screenshot shortcut detected and flagged by proctoring rules",
          );
        } else {
          toast.warning("Screenshot shortcuts are monitored and flagged during this contest.");
        }
        return;
      }

      if (disableClipboard && (e.ctrlKey || e.metaKey) && (key === "c" || key === "v" || key === "x")) {
        e.preventDefault();
        if (isStartedRef.current) {
          void reportIntegritySignal(
            "clipboard_paste",
            "Copy/paste shortcut blocked by proctoring rules",
          );
        } else {
          toast.warning("Copy/paste is disabled for this proctored contest.");
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    if (disableClipboard) {
      document.addEventListener("paste", handleClipboard);
      document.addEventListener("copy", handleClipboard);
      document.addEventListener("cut", handleClipboard);
      document.addEventListener("contextmenu", handleContextMenu);
    }
    window.addEventListener("keydown", handleKeyGuard, true);
    window.addEventListener("keyup", handleKeyGuard, true);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (disableClipboard) {
        document.removeEventListener("paste", handleClipboard);
        document.removeEventListener("copy", handleClipboard);
        document.removeEventListener("cut", handleClipboard);
        document.removeEventListener("contextmenu", handleContextMenu);
      }
      window.removeEventListener("keydown", handleKeyGuard, true);
      window.removeEventListener("keyup", handleKeyGuard, true);
    };
  }, [disableClipboard, enabled, fullScreenEnforcement, reportIntegritySignal]);

  // Keep stopProctoringRef synced and clean up on unmount
  useEffect(() => {
    stopProctoringRef.current = stopProctoring;
  }, [stopProctoring]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopProctoring();
    };
  }, [stopProctoring]);

  return {
    isStarted,
    isStarting,
    cameraStatus,
    micStatus,
    screenStatus,
    isFullscreen,
    pageVisible,
    recordingActive,
    uploadedChunks,
    failedChunks,
    faceCount,
    faceStatus,
    vadStatus,
    speechActive,
    violationCount,
    tabSwitchLimit,
    audioAlertCount,
    multiFaceAlertCount,
    autoSubmitTriggered,
    testCancelled,
    cancellationReason,
    recentAlerts,
    startProctoring,
    reenterFullscreen,
    restartScreenShare: requestScreenShare,
    stopProctoring,
  };
}
