"use client"

import * as React from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  Trash2,
  HelpCircle,
  XCircle,
  Archive,
  RotateCcw,
} from "lucide-react"

export type DialogVariant = "info" | "warning" | "danger" | "success" | "confirm"

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  variant?: DialogVariant
  title: string
  description?: React.ReactNode
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel?: () => void
  showIcon?: boolean
  icon?: React.ReactNode
  loading?: boolean
  /** Keep the dialog open until its owner closes it, useful for async confirmations. */
  closeOnConfirm?: boolean
}

const variantConfig: Record<DialogVariant, {
  icon: React.ReactNode
  iconBgClass: string
  iconClass: string
  actionClass: string
  defaultConfirmText: string
}> = {
  info: {
    icon: <Info className="h-6 w-6" />,
    iconBgClass: "bg-blue-100 dark:bg-blue-900/30",
    iconClass: "text-blue-600 dark:text-blue-400",
    actionClass: "bg-blue-600 hover:bg-blue-700 text-white",
    defaultConfirmText: "OK"
  },
  warning: {
    icon: <AlertTriangle className="h-6 w-6" />,
    iconBgClass: "bg-amber-100 dark:bg-amber-900/30",
    iconClass: "text-amber-600 dark:text-amber-400",
    actionClass: "bg-amber-600 hover:bg-amber-700 text-white",
    defaultConfirmText: "Continue"
  },
  danger: {
    icon: <AlertTriangle className="h-6 w-6" />,
    iconBgClass: "bg-red-100 dark:bg-red-900/30",
    iconClass: "text-danger dark:text-red-400",
    actionClass: "bg-danger! hover:bg-danger-hover! text-white!",
    defaultConfirmText: "Delete"
  },
  success: {
    icon: <CheckCircle2 className="h-6 w-6" />,
    iconBgClass: "bg-green-100 dark:bg-green-900/30",
    iconClass: "text-green-600 dark:text-green-400",
    actionClass: "bg-green-600 hover:bg-green-700 text-white",
    defaultConfirmText: "OK"
  },
  confirm: {
    icon: <HelpCircle className="h-6 w-6" />,
    iconBgClass: "bg-slate-100 dark:bg-slate-800",
    iconClass: "text-slate-600 dark:text-slate-400",
    actionClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
    defaultConfirmText: "Confirm"
  }
}

export function ConfirmDialog({
  open,
  onOpenChange,
  variant = "confirm",
  title,
  description,
  confirmText,
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  showIcon = true,
  icon,
  loading = false,
  closeOnConfirm = true,
}: ConfirmDialogProps) {
  const config = variantConfig[variant]
  const displayIcon = icon ?? config.icon
  const displayConfirmText = confirmText ?? config.defaultConfirmText

  const handleConfirm = () => {
    onConfirm()
    if (closeOnConfirm && !loading) {
      onOpenChange(false)
    }
  }

  const handleCancel = () => {
    onCancel?.()
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        className="w-[calc(100%-2rem)] max-w-[480px]! gap-0 rounded-3xl p-6 sm:p-7"
        style={{ maxWidth: "480px" }}
      >
        <AlertDialogHeader className="block text-left">
          <div className="flex items-start gap-4">
            {showIcon && (
              <div className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                config.iconBgClass
              )}>
                <div
                  className={config.iconClass}
                  style={variant === "danger" ? { color: "#ca0019" } : undefined}
                >
                  {displayIcon}
                </div>
              </div>
            )}
            <div className="min-w-0 flex-1">
              <AlertDialogTitle
                className="text-lg font-bold leading-snug"
                style={variant === "danger" ? { color: "#ca0019" } : undefined}
              >
                {title}
              </AlertDialogTitle>
              {description && (
                <AlertDialogDescription className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </AlertDialogDescription>
              )}
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mx-0 mb-0 mt-6 flex-row justify-end gap-3 border-t-0 bg-transparent p-0">
          <AlertDialogCancel
            onClick={handleCancel}
            disabled={loading}
            className="h-10 rounded-full px-6 text-[15px] font-semibold"
          >
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={loading}
            className={cn("h-10 rounded-full px-6 text-[15px] font-semibold", config.actionClass)}
            style={variant === "danger" ? { backgroundColor: "#ca0019", color: "#ffffff" } : undefined}
          >
            {loading && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
            {loading ? "Please wait..." : displayConfirmText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Convenience components for common use cases

interface MessageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  variant?: "info" | "warning" | "success" | "error"
  title: string
  description?: string
  buttonText?: string
  onClose?: () => void
  showIcon?: boolean
}

export function MessageDialog({
  open,
  onOpenChange,
  variant = "info",
  title,
  description,
  buttonText = "OK",
  onClose,
  showIcon = true
}: MessageDialogProps) {
  const variantMap: Record<string, DialogVariant> = {
    info: "info",
    warning: "warning",
    success: "success",
    error: "danger"
  }

  const iconMap: Record<string, React.ReactNode> = {
    error: <XCircle className="h-6 w-6" />
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            {showIcon && (
              <div className={cn(
                "flex-shrink-0 rounded-full p-3",
                variantConfig[variantMap[variant]].iconBgClass
              )}>
                <div className={variantConfig[variantMap[variant]].iconClass}>
                  {iconMap[variant] ?? variantConfig[variantMap[variant]].icon}
                </div>
              </div>
            )}
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold">
                {title}
              </AlertDialogTitle>
              {description && (
                <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                  {description}
                </AlertDialogDescription>
              )}
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6 sm:justify-center">
          <AlertDialogAction
            onClick={() => {
              onClose?.()
              onOpenChange(false)
            }}
            className={variantConfig[variantMap[variant]].actionClass}
          >
            {buttonText}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Delete confirmation preset
interface DeleteConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName?: string
  description?: string
  confirmText?: string
  onConfirm: () => void
  onCancel?: () => void
  loading?: boolean
  closeOnConfirm?: boolean
}

export function DeleteConfirmDialog({
  open,
  onOpenChange,
  title = "Delete Item",
  itemName,
  description,
  confirmText = "Delete",
  onConfirm,
  onCancel,
  loading = false,
  closeOnConfirm = true
}: DeleteConfirmDialogProps) {
  const defaultDescription = itemName
    ? `Are you sure you want to delete "${itemName}"? This action cannot be undone.`
    : description ?? "Are you sure you want to delete this item? This action cannot be undone."

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      variant="danger"
      title={title}
      description={defaultDescription}
      confirmText={confirmText}
      onConfirm={onConfirm}
      onCancel={onCancel}
      loading={loading}
      closeOnConfirm={closeOnConfirm}
    />
  )
}

// Unsaved changes warning preset
interface UnsavedChangesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave?: () => void
  onDiscard: () => void
  onCancel?: () => void
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onSave,
  onDiscard,
  onCancel
}: UnsavedChangesDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-full p-3 bg-amber-100 dark:bg-amber-900/30">
              <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold">
                Unsaved Changes
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                You have unsaved changes. What would you like to do?
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6 flex-col sm:flex-row gap-2">
          <AlertDialogCancel
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onDiscard()
              onOpenChange(false)
            }}
            className="bg-slate-600 hover:bg-slate-700 text-white"
          >
            Discard Changes
          </AlertDialogAction>
          {onSave && (
            <AlertDialogAction
              onClick={() => {
                onSave()
                onOpenChange(false)
              }}
              className="bg-primary hover:bg-primary/90"
            >
              Save Changes
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Archive confirmation dialog
interface ArchiveConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName?: string
  description?: string
  onConfirm: () => void
  onCancel?: () => void
  loading?: boolean
}

export function ArchiveConfirmDialog({
  open,
  onOpenChange,
  title = "Archive Item",
  itemName,
  description,
  onConfirm,
  onCancel,
  loading = false
}: ArchiveConfirmDialogProps) {
  const defaultDescription = itemName
    ? `Are you sure you want to archive "${itemName}"? Archived items can be restored later.`
    : description ?? "Are you sure you want to archive this item? Archived items can be restored later."

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-full p-3 bg-amber-100 dark:bg-amber-900/30">
              <Archive className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                {defaultDescription}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6">
          <AlertDialogCancel
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
            disabled={loading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm()
              if (!loading) {
                onOpenChange(false)
              }
            }}
            disabled={loading}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            {loading ? "Archiving..." : "Archive"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Soft delete (move to trash) confirmation dialog
interface SoftDeleteConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName?: string
  description?: string
  onConfirm: () => void
  onCancel?: () => void
  loading?: boolean
}

export function SoftDeleteConfirmDialog({
  open,
  onOpenChange,
  title = "Move to Trash",
  itemName,
  description,
  onConfirm,
  onCancel,
  loading = false
}: SoftDeleteConfirmDialogProps) {
  const defaultDescription = itemName
    ? `Are you sure you want to move "${itemName}" to trash? You can restore it later from the trash.`
    : description ?? "Are you sure you want to move this item to trash? You can restore it later."

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-full p-3 bg-red-100 dark:bg-red-900/30">
              <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                {defaultDescription}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6">
          <AlertDialogCancel
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
            disabled={loading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm()
              if (!loading) {
                onOpenChange(false)
              }
            }}
            disabled={loading}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {loading ? "Moving..." : "Move to Trash"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Permanent delete confirmation dialog (double confirmation)
interface PermanentDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName?: string
  description?: string
  onConfirm: () => void
  onCancel?: () => void
  loading?: boolean
}

export function PermanentDeleteDialog({
  open,
  onOpenChange,
  title = "Permanently Delete",
  itemName,
  description,
  onConfirm,
  onCancel,
  loading = false
}: PermanentDeleteDialogProps) {
  const [confirmText, setConfirmText] = React.useState("")

  const defaultDescription = itemName
    ? `This will permanently delete "${itemName}". This action cannot be undone.`
    : description ?? "This will permanently delete this item. This action cannot be undone."

  const isConfirmed = confirmText.toLowerCase() === "delete"

  const handleClose = (open: boolean) => {
    if (!open) {
      setConfirmText("")
    }
    onOpenChange(open)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleClose}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-full p-3 bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold text-red-600 dark:text-red-400">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                {defaultDescription}
              </AlertDialogDescription>
              <div className="mt-4">
                <label className="text-xs font-medium text-foreground">
                  Type &quot;delete&quot; to confirm:
                </label>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="delete"
                  className="mt-1 w-full px-3 py-2 text-xs border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={loading}
                />
              </div>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6">
          <AlertDialogCancel
            onClick={() => {
              setConfirmText("")
              onCancel?.()
              handleClose(false)
            }}
            disabled={loading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm()
              if (!loading) {
                setConfirmText("")
                handleClose(false)
              }
            }}
            disabled={!isConfirmed || loading}
            className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
          >
            {loading ? "Deleting..." : "Permanently Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

// Restore confirmation dialog
interface RestoreConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  itemName?: string
  description?: string
  onConfirm: () => void
  onCancel?: () => void
  loading?: boolean
}

export function RestoreConfirmDialog({
  open,
  onOpenChange,
  title = "Restore Item",
  itemName,
  description,
  onConfirm,
  onCancel,
  loading = false
}: RestoreConfirmDialogProps) {
  const defaultDescription = itemName
    ? `Restore "${itemName}" to its previous active state?`
    : description ?? "Restore this item to its previous active state?"

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 rounded-full p-3 bg-green-100 dark:bg-green-900/30">
              <RotateCcw className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="flex-1 pt-1">
              <AlertDialogTitle className="text-lg font-semibold">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm text-muted-foreground">
                {defaultDescription}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-4 sm:mt-6">
          <AlertDialogCancel
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
            disabled={loading}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onConfirm()
              if (!loading) {
                onOpenChange(false)
              }
            }}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {loading ? "Restoring..." : "Restore"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
