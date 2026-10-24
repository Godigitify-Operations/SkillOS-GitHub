"use client"

import { Package, SearchX, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from "@/components/ui/empty"

interface DataTableEmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  className?: string
}

/**
 * The data table's own "no rows" empty state, built on the shared `ui/empty`
 * primitives rather than a bespoke layout.
 */
export function DataTableEmptyState({
  icon: Icon = Package,
  title,
  description,
  action,
  className,
}: DataTableEmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && (
        <EmptyContent>
          <Button onClick={action.onClick} variant="outline">
            {action.label}
          </Button>
        </EmptyContent>
      )}
    </Empty>
  )
}

/**
 * Naive English plural trim for default empty-state copy.
 * "items" → "item", "documents" → "document". Irregulars need `title` /
 * `description` / `actionLabel` overrides.
 */
function singularNoun(entityName: string): string {
  return entityName.endsWith("s") && !entityName.endsWith("ss")
    ? entityName.slice(0, -1)
    : entityName
}

export interface NoDataEmptyStateProps {
  /**
   * Plural entity noun used to build default copy: `No {entityName} yet`.
   * Pass `"documents"`, not `"No documents yet"`.
   *
   * @example
   * <NoDataEmptyState entityName="documents" description="Upload a file to get started." />
   */
  entityName?: string
  /** Heading used as-is. When omitted, defaults to `No {entityName} yet`. */
  title?: string
  /**
   * Description used as-is. When omitted, defaults to a verb-neutral
   * "adding" sentence so upload and create surfaces are both reasonable.
   */
  description?: string
  /** Action button label. When omitted, defaults to `Add {singular}`. */
  actionLabel?: string
  onAdd?: () => void
}

/**
 * Preset empty state for a table or list with no rows.
 *
 * @example
 * ```tsx
 * <NoDataEmptyState
 *   entityName="documents"
 *   description="Upload a file to get started."
 *   actionLabel="Upload"
 *   onAdd={openUpload}
 * />
 * ```
 */
export function NoDataEmptyState({
  entityName = "items",
  title,
  description,
  actionLabel,
  onAdd,
}: NoDataEmptyStateProps) {
  const singular = singularNoun(entityName)
  return (
    <DataTableEmptyState
      icon={Package}
      title={title ?? `No ${entityName} yet`}
      description={
        description ?? `Get started by adding your first ${singular}.`
      }
      action={
        onAdd
          ? { label: actionLabel ?? `Add ${singular}`, onClick: onAdd }
          : undefined
      }
    />
  )
}

export function NoResultsEmptyState({
  searchTerm,
  onClear,
}: {
  searchTerm?: string
  onClear?: () => void
}) {
  return (
    <DataTableEmptyState
      icon={SearchX}
      title="No results found"
      description={
        searchTerm
          ? `No items match "${searchTerm}". Try adjusting your search or filters.`
          : "Try adjusting your search or filters to find what you're looking for."
      }
      action={onClear ? { label: "Clear filters", onClick: onClear } : undefined}
    />
  )
}
