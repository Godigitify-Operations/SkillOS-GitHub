"use client"

import * as React from "react"
import { X, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

export interface DetailPanelProps<TData> {
  isOpen: boolean
  onClose: () => void
  position?: 'right' | 'bottom' | 'modal'
  width?: number | string
  data: TData | null
  renderContent: (data: TData) => React.ReactNode
  title?: string
  subtitle?: string
  onNext?: () => void
  onPrevious?: () => void
  currentIndex?: number
  totalCount?: number
  showNavigation?: boolean
}

export function DataTableDetailPanel<TData>({
  isOpen,
  onClose,
  position = 'right',
  width = 500,
  data,
  renderContent,
  title,
  subtitle,
  onNext,
  onPrevious,
  currentIndex,
  totalCount,
  showNavigation = true,
}: DetailPanelProps<TData>) {
  const panelRef = React.useRef<HTMLDivElement>(null)

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Focus trap
  React.useEffect(() => {
    if (isOpen && panelRef.current) {
      const focusableElements = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      const firstElement = focusableElements[0] as HTMLElement
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement

      const handleTabKey = (e: KeyboardEvent) => {
        if (e.key !== 'Tab') return

        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }

      window.addEventListener('keydown', handleTabKey)
      firstElement?.focus()

      return () => window.removeEventListener('keydown', handleTabKey)
    }
  }, [isOpen])

  if (!isOpen || !data) return null

  const widthStyle = typeof width === 'number' ? `${width}px` : width

  // Right drawer
  if (position === 'right') {
    return (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 z-50 animate-in fade-in"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Panel */}
        <div
          ref={panelRef}
          className={cn(
            "fixed top-0 right-0 h-full max-h-screen overflow-hidden bg-background z-50 shadow-lg",
            "animate-in slide-in-from-right duration-300",
            "flex flex-col"
          )}
          style={{ width: widthStyle }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-panel-title"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
            <div className="flex-1 min-w-0">
              {title && (
                <h2 id="detail-panel-title" className="text-lg font-semibold truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-sm text-muted-foreground truncate">{subtitle}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 ml-4"
              onClick={onClose}
              aria-label="Close detail panel"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <ScrollArea className="flex-1 min-h-0 px-6 py-4">
            {renderContent(data)}
          </ScrollArea>

          {/* Navigation Footer */}
          {showNavigation && (onNext || onPrevious) && (
            <div className="flex items-center justify-between px-6 py-4 border-t">
              <div className="text-sm text-muted-foreground">
                {currentIndex !== undefined && totalCount !== undefined && (
                  <span>
                    {currentIndex + 1} of {totalCount}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onPrevious}
                  disabled={!onPrevious}
                  aria-label="Previous item"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onNext}
                  disabled={!onNext}
                  aria-label="Next item"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </>
    )
  }

  // Bottom drawer
  if (position === 'bottom') {
    return (
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50 z-50 animate-in fade-in"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Panel */}
        <div
          ref={panelRef}
          className={cn(
            "fixed bottom-0 left-0 right-0 bg-background z-50 shadow-lg",
            "animate-in slide-in-from-bottom duration-300",
            "flex flex-col"
          )}
          style={{ height: widthStyle }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-panel-title"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
            <div className="flex-1 min-w-0">
              {title && (
                <h2 id="detail-panel-title" className="text-lg font-semibold truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-sm text-muted-foreground truncate">{subtitle}</p>
              )}
            </div>
            {showNavigation && (onNext || onPrevious) && (
              <div className="flex gap-2 mr-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onPrevious}
                  disabled={!onPrevious}
                  aria-label="Previous item"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onNext}
                  disabled={!onNext}
                  aria-label="Next item"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={onClose}
              aria-label="Close detail panel"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <ScrollArea className="flex-1 min-h-0 px-6 py-4">
            {renderContent(data)}
          </ScrollArea>
        </div>
      </>
    )
  }

  // Modal
  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 animate-in fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={panelRef}
        className={cn(
          "fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
          "bg-background z-50 shadow-lg rounded-lg",
          "animate-in zoom-in-95 duration-300",
          "flex flex-col max-h-[90vh]"
        )}
        style={{ width: widthStyle, maxWidth: '90vw' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-panel-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
          <div className="flex-1 min-w-0">
            {title && (
              <h2 id="detail-panel-title" className="text-lg font-semibold truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-sm text-muted-foreground truncate">{subtitle}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 ml-4"
            onClick={onClose}
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <ScrollArea className="flex-1 min-h-0 px-6 py-4">
          {renderContent(data)}
        </ScrollArea>

        {/* Navigation Footer */}
        {showNavigation && (onNext || onPrevious) && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              {currentIndex !== undefined && totalCount !== undefined && (
                <span>
                  {currentIndex + 1} of {totalCount}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onPrevious}
                disabled={!onPrevious}
                aria-label="Previous item"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onNext}
                disabled={!onNext}
                aria-label="Next item"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
