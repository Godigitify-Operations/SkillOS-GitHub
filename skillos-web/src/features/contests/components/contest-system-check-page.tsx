"use client";

import { useCallback, useEffect, useState } from "react";
import { ContestNavButton } from "./contest-nav-button";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { FaChrome } from "react-icons/fa";
import { FluidArrowRight } from "@/components/ui/fluid-arrow";
import { StudentPortalShell } from "@/components/layout/student-portal-shell";
import { STUDENT_CONTESTS_PATH } from "@/lib/routes";

type CheckStatus = "checking" | "passed" | "warning";

interface SystemCheckRow {
  id: string;
  label: string;
  iconSrc: string;
  status: CheckStatus;
  statusText: string;
}

const INITIAL_ROWS: SystemCheckRow[] = [
  {
    id: "browser",
    label: "Browser compatibility",
    iconSrc: "/contests/system-check/icon-browser.svg",
    status: "checking",
    statusText: "Checking...",
  },
  {
    id: "camera",
    label: "Camera access",
    iconSrc: "/contests/system-check/icon-camera.svg",
    status: "checking",
    statusText: "Checking...",
  },
  {
    id: "microphone",
    label: "Microphone access",
    iconSrc: "/contests/system-check/icon-mic.svg",
    status: "checking",
    statusText: "Checking...",
  },
  {
    id: "internet",
    label: "Internet connection",
    iconSrc: "/contests/system-check/icon-network.svg",
    status: "checking",
    statusText: "Checking...",
  },
  {
    id: "screen",
    label: "Screen sharing",
    iconSrc: "/contests/system-check/icon-screen.svg",
    status: "checking",
    statusText: "Checking...",
  },
  {
    id: "proctoring",
    label: "Proctoring environment",
    iconSrc: "/contests/system-check/icon-proctoring.svg",
    status: "checking",
    statusText: "Checking...",
  },
];

function CornerWavesBackground() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed left-0 top-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M0 0H320C275 88 210 156 125 205C65 240 26 298 0 364V0Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M0 0H225C185 72 130 128 62 168C28 188 10 226 0 268V0Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 384 384"
        fill="none"
        className="pointer-events-none fixed bottom-0 right-0 z-0 size-[384px] opacity-40"
      >
        <path
          d="M384 384H64C109 296 174 228 259 179C319 144 358 86 384 20V384Z"
          fill="#E8EDFF"
          fillOpacity="0.55"
        />
        <path
          d="M384 384H159C199 312 254 256 322 216C356 196 374 158 384 116V384Z"
          fill="#D2DAFE"
          fillOpacity="0.45"
        />
      </svg>
    </>
  );
}

async function runEnvironmentChecks(): Promise<SystemCheckRow[]> {
  const browserSupported =
    typeof window !== "undefined" &&
    "localStorage" in window &&
    "fetch" in window;

  let cameraOk = false;
  let micOk = false;

  try {
    if (navigator.mediaDevices?.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      cameraOk = stream.getVideoTracks().length > 0;
      micOk = stream.getAudioTracks().length > 0;
      stream.getTracks().forEach((track) => track.stop());
    }
  } catch {
    cameraOk = false;
    micOk = false;
  }

  const online = typeof navigator !== "undefined" ? navigator.onLine : true;
  const connection = (
    navigator as Navigator & {
      connection?: { downlink?: number };
    }
  ).connection;
  const downlink = connection?.downlink;
  const networkText = !online
    ? "Offline"
    : downlink !== undefined
      ? `Stable (${Math.round(downlink)} Mbps)`
      : "Stable";

  const screenShareSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getDisplayMedia);

  const proctoringReady = browserSupported && online;

  return [
    {
      id: "browser",
      label: "Browser compatibility",
      iconSrc: "/contests/system-check/icon-browser.svg",
      status: browserSupported ? "passed" : "warning",
      statusText: browserSupported ? "Supported" : "Unsupported",
    },
    {
      id: "camera",
      label: "Camera access",
      iconSrc: "/contests/system-check/icon-camera.svg",
      status: cameraOk ? "passed" : "warning",
      statusText: cameraOk ? "Working" : "Permission needed",
    },
    {
      id: "microphone",
      label: "Microphone access",
      iconSrc: "/contests/system-check/icon-mic.svg",
      status: micOk ? "passed" : "warning",
      statusText: micOk ? "Working" : "Permission needed",
    },
    {
      id: "internet",
      label: "Internet connection",
      iconSrc: "/contests/system-check/icon-network.svg",
      status: online ? "passed" : "warning",
      statusText: networkText,
    },
    {
      id: "screen",
      label: "Screen sharing",
      iconSrc: "/contests/system-check/icon-screen.svg",
      status: screenShareSupported ? "passed" : "warning",
      statusText: screenShareSupported ? "Ready" : "Unavailable",
    },
    {
      id: "proctoring",
      label: "Proctoring environment",
      iconSrc: "/contests/system-check/icon-proctoring.svg",
      status: proctoringReady ? "passed" : "warning",
      statusText: proctoringReady ? "Good" : "Check network",
    },
  ];
}

export function ContestSystemCheckPage({ slug }: { slug: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<SystemCheckRow[]>(INITIAL_ROWS);
  const [isNavigating, setIsNavigating] = useState(false);

  const executeChecks = useCallback(async () => {
    return runEnvironmentChecks();
  }, []);

  useEffect(() => {
    let active = true;
    void executeChecks().then((result) => {
      if (active) setRows(result);
    });
    return () => {
      active = false;
    };
  }, [executeChecks]);

  const handleRerun = () => {
    setRows(INITIAL_ROWS);
    void executeChecks().then(setRows);
  };

  const isChecking = rows.some((r) => r.status === "checking");
  const hasWarnings = rows.some((r) => r.status === "warning");

  const handleContinue = () => {
    router.push(`/contests/${encodeURIComponent(slug)}/waiting-room`);
  };

  return (
    <StudentPortalShell brandHref={STUDENT_CONTESTS_PATH}>
      <div className="relative flex min-h-[calc(100vh-84px)] flex-col justify-center bg-[#F8FAFC] text-[#0F172A]">
        <CornerWavesBackground />

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col items-center px-4 py-5 sm:px-6 lg:py-6">
          {/* Hero */}
          <div className="mb-5 flex flex-col items-center text-center">
            <div className="mb-2 flex size-11 items-center justify-center rounded-[14px] border border-[#D6DFFF] bg-[#D6DFFF]">
              <img
                src="/contests/system-check/icon-hero-check.svg"
                alt=""
                className="size-5 object-contain"
              />
            </div>

            <h1 className="text-[30px] font-bold leading-[38px] tracking-[-0.0208em] text-[#0F172A] lg:text-[34px] lg:leading-[42px]">
              System <span className="text-[#3546CA]">Check</span>
            </h1>

            <p className="mt-1 text-[13.5px] font-normal leading-[20px] text-[#475569]">
              Let&apos;s make sure your system is ready for a smooth test experience.
            </p>
          </div>

          {/* Section - Two-Column Grid */}
          <div className="grid w-full max-w-[1024px] grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            {/* Left Column: Checklist */}
            <article className="flex flex-col justify-center rounded-[16px] border border-[#E2E8F0] bg-white px-6 py-2 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
              <div className="divide-y divide-[#E2E8F0]">
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[#E8EDFF]">
                        {row.id === "browser" ? (
                          <FaChrome
                            className="size-[18px] text-[#3546CA]"
                            aria-hidden="true"
                          />
                        ) : (
                          <img
                            src={row.iconSrc}
                            alt=""
                            className="size-[18px] object-contain"
                          />
                        )}
                      </div>
                      <span className="text-[14px] font-semibold leading-[20px] text-[#0F172A]">
                        {row.label}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {row.status === "checking" ? (
                        <Loader2 className="size-5 animate-spin text-[#3546CA]" />
                      ) : row.status === "passed" ? (
                        <span className="flex size-5 items-center justify-center rounded-full bg-[#16A34A]">
                          <img
                            src="/contests/system-check/icon-status-pass.svg"
                            alt=""
                            className="size-3 object-contain"
                          />
                        </span>
                      ) : (
                        <AlertCircle className="size-5 text-[#D97706]" />
                      )}
                      <span className="text-[13.5px] font-normal leading-[20px] text-[#0F172A]">
                        {row.statusText}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* Right Column: Illustration & Tip */}
            <article className="flex flex-col items-center justify-between rounded-[16px] border border-[#E2E8F0] bg-white p-6 shadow-[0px_4px_24px_-4px_rgba(15,23,42,0.06)]">
              <div className="flex flex-col items-center">
                <img
                  src="/contests/system-check/laptop-check-passed.svg"
                  alt="System check status illustration"
                  className="mb-3 h-[168px] w-auto rounded-[12px] object-contain"
                />

                <h2 className="mb-1.5 text-center text-[22px] font-semibold leading-[30px] tracking-[-0.0104em] text-[#0F172A] lg:text-[24px] lg:leading-[32px]">
                  {isChecking ? (
                    <>
                      Checking your <span className="text-[#3546CA]">system...</span>
                    </>
                  ) : hasWarnings ? (
                    <>
                      Action needed on{" "}
                      <span className="text-[#3546CA]">permissions</span>
                    </>
                  ) : (
                    <>
                      All systems are{" "}
                      <span className="text-[#3546CA]">good to go!</span>
                    </>
                  )}
                </h2>

                <p className="max-w-[380px] text-center text-[13.5px] font-normal leading-[20px] text-[#475569]">
                  {hasWarnings && !isChecking
                    ? "Grant camera & microphone access in your browser if prompted, then re-run the check."
                    : "Your system meets all the requirements for a secure testing experience."}
                </p>

                {hasWarnings && !isChecking && (
                  <button
                    type="button"
                    onClick={handleRerun}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#D6DFFF] bg-[#E8EDFF]/70 px-3 py-1 text-[12px] font-medium text-[#3546CA] transition-colors hover:bg-[#E8EDFF]"
                  >
                    <RefreshCw className="size-3.5" />
                    Re-run Check
                  </button>
                )}
              </div>

              <div className="mt-4 flex w-full items-start gap-3 rounded-[12px] border border-[#D6DFFF] bg-[#E8EDFF]/60 p-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3E8FF]">
                  <img
                    src="/contests/system-check/icon-tip.svg"
                    alt=""
                    className="size-[18px] object-contain"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[14px] font-semibold leading-[20px] text-[#0F172A]">
                    Tip
                  </span>
                  <p className="text-[12.5px] font-normal leading-[18px] text-[#475569]">
                    Use a laptop/desktop, keep a stable internet connection and sit in a well-lit environment.
                  </p>
                </div>
              </div>
            </article>
          </div>

          {/* Bottom Actions */}
          <div className="mt-5 flex w-full max-w-[500px] items-center gap-6">
            <ContestNavButton
              href={`/contests/${encodeURIComponent(slug)}`}
              className="inline-flex h-[44px] w-[148px] shrink-0 items-center justify-center rounded-[10px] border border-[#3546CA] bg-white px-6 text-[14px] font-semibold leading-[20px] text-[#3546CA] transition-colors hover:bg-[#E8EDFF]"
            >
              Back
            </ContestNavButton>

            <button
              type="button"
              disabled={isChecking || isNavigating}
              onClick={() => {
                setIsNavigating(true);
                handleContinue();
              }}
              className="group inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#3546CA] px-8 text-[14px] font-semibold leading-[20px] text-white transition-colors hover:bg-[#2c3bb0] disabled:opacity-60"
            >
              {isNavigating && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>{isNavigating ? "Loading..." : "Continue"}</span>
              {!isNavigating && <FluidArrowRight className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </StudentPortalShell>
  );
}
