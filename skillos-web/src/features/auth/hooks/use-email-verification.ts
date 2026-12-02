"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  appSendVerificationCode,
  appVerifyCode,
} from "@/services/app-registration-api";
import { VerificationChannel, VerificationPurpose } from "@/services/types/enums";
import { ErrorCode, getErrorMessage, isApiError } from "@/services/errors";
import { AUTH_ERROR_COPY } from "../constants";

export interface EmailProof {
  token: string;
  destination: string;
  source: "code" | "google" | "github";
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
 * - Resetting proof if the user edits the verified email address or requests a new code
 */
export function useEmailVerification(options: UseEmailVerificationOptions = {}) {
  const [proof, setProof] = useState<EmailProof | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(RESEND_FALLBACK_SECONDS);
  const [otpSession, setOtpSession] = useState(0);
  const onAccountExistsRef = useRef(options.onAccountExists);

  useEffect(() => {
    onAccountExistsRef.current = options.onAccountExists;
  }, [options.onAccountExists]);

  const sendCode = useCallback(async (email: string): Promise<boolean> => {
    if (!email) return false;
    setIsSendingCode(true);

    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: email,
        purpose: VerificationPurpose.Registration,
      });

      // Clear any previous verified token state since a new code was issued
      setProof(null);
      setResendSeconds(secondsUntil(result.resendAvailableAt));
      setOtpSession((n) => n + 1);
      setIsDialogOpen(true);
      return true;
    } catch (error) {
      if (isApiError(error) && (error.code === ErrorCode.EmailAlreadyExists || error.isConflict)) {
        const message = getErrorMessage(error, AUTH_ERROR_COPY.AccountExists);
        onAccountExistsRef.current?.(message);
        return false;
      }
      toast.error(getErrorMessage(error, AUTH_ERROR_COPY.VerificationCodeSendFailed));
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
          purpose: VerificationPurpose.Registration,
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
        // Address already has an account (409 Conflict USER_002) - handled immediately
        if (isApiError(error) && (error.code === ErrorCode.EmailAlreadyExists || error.isConflict)) {
          const message = getErrorMessage(error, AUTH_ERROR_COPY.AccountExists);
          setIsDialogOpen(false);
          onAccountExistsRef.current?.(message);
          return message;
        }

        return getErrorMessage(error, AUTH_ERROR_COPY.VerificationCodeMismatch);
      }
    },
    [],
  );

  const resendCode = useCallback(async (email: string) => {
    try {
      const result = await appSendVerificationCode({
        channel: VerificationChannel.Email,
        destination: email,
        purpose: VerificationPurpose.Registration,
      });

      // Clear earlier proof because the previous code is superseded
      setProof(null);
      setResendSeconds(secondsUntil(result.resendAvailableAt));
      toast.success("We've sent you a new code.");
    } catch (error) {
      toast.error(getErrorMessage(error, AUTH_ERROR_COPY.VerificationCodeResendFailed));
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
