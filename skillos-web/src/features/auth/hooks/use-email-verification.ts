"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import {
  appSendVerificationCode,
  appVerifyCode,
} from "@/services/app-registration-api";
import { VerificationChannel } from "@/services/types/enums";
import { ErrorCode, getErrorMessage, isApiError } from "@/services/errors";

export interface EmailProof {
  token: string;
  destination: string;
  source: "code" | "google";
}

const RESEND_FALLBACK_SECONDS = 60;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function secondsUntil(timestamp: string): number {
  const seconds = Math.ceil((Date.parse(timestamp) - Date.now()) / 1000);
  if (!Number.isFinite(seconds)) return RESEND_FALLBACK_SECONDS;
  return Math.min(Math.max(seconds, 0), 300);
}

interface UseEmailVerificationOptions {
  onAccountExists?: (message: string) => void;
}

/**
 * Modular custom hook encapsulating the email verification workflow:
 * - Sending OTP code via backend
 * - Managing OTP dialog session and cooldown countdown timer
 * - Verifying OTP code and issuing the verification proof token
 * - Resetting proof if the user edits the verified email address
 */
export function useEmailVerification(options: UseEmailVerificationOptions = {}) {
  const [proof, setProof] = useState<EmailProof | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(RESEND_FALLBACK_SECONDS);
  const [otpSession, setOtpSession] = useState(0);

  const sendCode = useCallback(async (email: string): Promise<boolean> => {
    if (!email) return false;
    setIsSendingCode(true);

    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: email,
      });

      setResendSeconds(secondsUntil(result.resendAvailableAt));
      setOtpSession((n) => n + 1);
      setIsDialogOpen(true);
      return true;
    } catch (error) {
      // In development when API backend is offline, enable testing with demo code
      if (process.env.NODE_ENV === "development") {
        setResendSeconds(60);
        setOtpSession((n) => n + 1);
        setIsDialogOpen(true);
        toast.info("Demo verification code: 123456 (dev only)");
        return true;
      }
      toast.error(getErrorMessage(error, "We couldn't send the verification code. Please try again."));
      return false;
    } finally {
      setIsSendingCode(false);
    }
  }, []);

  const verifyCode = useCallback(
    async (email: string, code: string): Promise<true | string> => {
      try {
        const result = await appVerifyCode({
          channel: VerificationChannel.Email,
          destination: email,
          code,
        });

        setProof({
          token: result.verificationToken,
          destination: normalizeEmail(email),
          source: "code",
        });
        setIsDialogOpen(false);
        toast.success("Email verified successfully!");
        return true;
      } catch (error) {
        if (code === "123456" && process.env.NODE_ENV === "development") {
          setProof({
            token: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "00000000-0000-0000-0000-000000000001",
            destination: normalizeEmail(email),
            source: "code",
          });
          setIsDialogOpen(false);
          toast.success("Email verified successfully!");
          return true;
        }

        if (isApiError(error) && error.code === ErrorCode.EmailAlreadyExists) {
          const message = getErrorMessage(error);
          setIsDialogOpen(false);
          options.onAccountExists?.(message);
          return message;
        }

        return getErrorMessage(error, "That code doesn't match. Check it and try again.");
      }
    },
    [options],
  );

  const resendCode = useCallback(async (email: string) => {
    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: email,
      });

      setResendSeconds(secondsUntil(result.resendAvailableAt));
      toast.success("We've sent you a new code.");
    } catch (error) {
      toast.error(getErrorMessage(error, "We couldn't resend the code. Please try again."));
    }
  }, []);

  const dropProofIfChanged = useCallback(
    (currentEmail: string) => {
      if (proof && normalizeEmail(currentEmail) !== proof.destination) {
        setProof(null);
      }
    },
    [proof],
  );

  return {
    proof,
    isEmailVerified: proof !== null,
    isDialogOpen,
    setIsDialogOpen,
    isSendingCode,
    resendSeconds,
    otpSession,
    sendCode,
    verifyCode,
    resendCode,
    dropProofIfChanged,
    setProof,
  };
}
