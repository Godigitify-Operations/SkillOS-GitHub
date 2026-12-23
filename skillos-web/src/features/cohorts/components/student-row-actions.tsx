"use client";

import { useState } from "react";
import {
  ArrowRightLeft,
  Hash,
  Mail,
  MoreHorizontal,
  ShieldX,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useMoveInstituteStudentBatch,
  useRemoveInstituteStudent,
  useResendInstituteStudentInvite,
  useRevokeInstituteStudentInvite,
  useUpdateInstituteStudentRollNumber,
} from "@/features/institute-students/data/mutations";
import { useInstituteBatches } from "@/features/institute-students/data/queries";
import { getErrorMessage } from "@/services/errors";

export interface StudentActionTarget {
  id: string;
  fullName: string;
  email: string;
  rollNumber?: string | null;
  cohortId?: string | null;
  status: string;
  isPendingInvite?: boolean;
}

interface StudentRowActionsProps {
  student: StudentActionTarget;
  onChanged?: () => void;
}

export function StudentRowActions({ student, onChanged }: StudentRowActionsProps) {
  const [rollOpen, setRollOpen] = useState(false);
  const [rollInput, setRollInput] = useState(student.rollNumber ?? "");
  const [moveOpen, setMoveOpen] = useState(false);
  const [targetCohortId, setTargetCohortId] = useState("");
  const [confirmType, setConfirmType] = useState<"revoke" | "remove" | null>(null);

  const { data: batchesData } = useInstituteBatches({ enabled: moveOpen });
  const updateRollMutation = useUpdateInstituteStudentRollNumber();
  const resendMutation = useResendInstituteStudentInvite();
  const revokeMutation = useRevokeInstituteStudentInvite();
  const removeMutation = useRemoveInstituteStudent();
  const moveMutation = useMoveInstituteStudentBatch();

  const normalizedStatus = student.status.toLowerCase();
  const canResend = normalizedStatus === "invited" || normalizedStatus === "expired";
  const canRevoke = normalizedStatus === "invited";

  const availableBatches = (batchesData?.batches ?? []).filter(
    (b) => b.id && b.id !== student.cohortId,
  );

  async function handleSaveRoll(e: React.FormEvent) {
    e.preventDefault();
    try {
      await updateRollMutation.mutateAsync({
        id: student.id,
        rollNumber: rollInput.trim() || null,
      });
      toast.success("Roll number updated.");
      setRollOpen(false);
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update roll number."));
    }
  }

  async function handleMoveBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!targetCohortId) return;
    try {
      await moveMutation.mutateAsync({ id: student.id, targetCohortId });
      toast.success(`${student.fullName} moved to the selected batch.`);
      setMoveOpen(false);
      setTargetCohortId("");
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to move student to batch."));
    }
  }

  async function handleResend() {
    try {
      await resendMutation.mutateAsync(student.id);
      toast.success(`Invitation resent to ${student.email}.`);
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to resend invitation."));
    }
  }

  async function handleConfirm() {
    if (!confirmType) return;
    try {
      if (confirmType === "revoke") {
        await revokeMutation.mutateAsync(student.id);
        toast.success(`Invitation for ${student.email} revoked.`);
      } else {
        await removeMutation.mutateAsync(student.id);
        toast.success(`${student.fullName} removed.`);
      }
      setConfirmType(null);
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err, "Action failed."));
    }
  }

  return (
    <>
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${student.fullName}`}
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-brand cursor-pointer"
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onClick={() => {
                setRollInput(student.rollNumber ?? "");
                setRollOpen(true);
              }}
            >
              <Hash className="mr-2 size-3.5" />
              {student.rollNumber ? "Edit Roll Number" : "Add Roll Number"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                setTargetCohortId("");
                setMoveOpen(true);
              }}
            >
              <ArrowRightLeft className="mr-2 size-3.5" />
              Move to Batch
            </DropdownMenuItem>
            {canResend && (
              <DropdownMenuItem onClick={() => void handleResend()}>
                <Mail className="mr-2 size-3.5" />
                Resend Invite
              </DropdownMenuItem>
            )}
            {canRevoke && (
              <DropdownMenuItem onClick={() => setConfirmType("revoke")}>
                <ShieldX className="mr-2 size-3.5" />
                Revoke Invite
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmType("remove")}
            >
              <Trash2 className="mr-2 size-3.5" />
              Remove
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={rollOpen} onOpenChange={setRollOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{student.rollNumber ? "Edit Roll Number" : "Add Roll Number"}</DialogTitle>
            <DialogDescription>
              Update the roll number for {student.fullName} ({student.email}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRoll} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`roll-${student.id}`}>Roll Number</Label>
              <Input
                id={`roll-${student.id}`}
                value={rollInput}
                onChange={(e) => setRollInput(e.target.value)}
                placeholder="e.g. 2026CS001"
                maxLength={64}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRollOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateRollMutation.isPending}>
                {updateRollMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move to Another Batch</DialogTitle>
            <DialogDescription>
              Select the target batch for {student.fullName} ({student.email}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleMoveBatch} className="space-y-4">
            <div className="space-y-2">
              <Label>Target Batch</Label>
              <Select value={targetCohortId} onValueChange={(v) => setTargetCohortId(v || "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a batch" />
                </SelectTrigger>
                <SelectContent>
                  {availableBatches.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No other active batches available.
                    </div>
                  ) : (
                    availableBatches.map((b) => (
                      <SelectItem key={b.id!} value={b.id!}>
                        {b.name} {b.code ? `(${b.code})` : ""}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMoveOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!targetCohortId || moveMutation.isPending}>
                {moveMutation.isPending ? "Moving..." : "Move Student"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {confirmType && (
        <ConfirmDialog
          open={Boolean(confirmType)}
          onOpenChange={(o) => !o && setConfirmType(null)}
          variant={confirmType === "remove" ? "danger" : "warning"}
          title={
            confirmType === "revoke"
              ? `Revoke invitation for "${student.fullName}"?`
              : `Remove "${student.fullName}"?`
          }
          description={
            confirmType === "revoke"
              ? "The invitation link will no longer work. You can resend it later if needed."
              : "This removes the student or invitation from your institute roster."
          }
          confirmText={confirmType === "revoke" ? "Revoke Invite" : "Remove"}
          loading={revokeMutation.isPending || removeMutation.isPending}
          closeOnConfirm
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}
