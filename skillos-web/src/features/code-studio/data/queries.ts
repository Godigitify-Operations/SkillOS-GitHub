"use client";

import { useMutation } from "@tanstack/react-query";
import { api } from "@/api/client";
import type {
  CodeStudioExecuteRequest,
  CodeStudioRunRequest,
} from "@/services/code-studio-api";

export function useRunCode() {
  return useMutation({
    mutationFn: async (payload: CodeStudioRunRequest) => {
      const res = await api.codeStudio.run(payload);
      return res.data;
    },
  });
}

export function useExecuteCode() {
  return useMutation({
    mutationFn: async (payload: CodeStudioExecuteRequest) => {
      const res = await api.codeStudio.execute(payload);
      return res.data;
    },
  });
}
