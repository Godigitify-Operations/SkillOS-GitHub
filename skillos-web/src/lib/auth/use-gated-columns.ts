"use client";

import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { MenuType, PermissionType } from "@/services/types/enums";
import { useSession } from "./use-session";

/**
 * A table column that is only drawn for a user holding `requires` on the listing's menu. An array
 * means any one of them is enough. No `requires` means the column is always shown — the listing's own
 * page gate has already decided the user may see the rows.
 */
export type GatedColumn<T> = ColumnDef<T, unknown> & {
  requires?: PermissionType | readonly PermissionType[];
};

/**
 * Drops the columns the user is not permitted to see, so a listing declares its permissions next to
 * the column rather than filtering its own array by hand. The column is removed from the table
 * altogether — there is no empty header left behind.
 *
 * Pass a memoised `columns` array; the result is only recomputed when it, the menu or the user's
 * permissions change. Like every check under `lib/auth` this hides UI, it does not enforce anything.
 */
export function useGatedColumns<T>(menu: MenuType, columns: GatedColumn<T>[]): ColumnDef<T, unknown>[] {
  const { can } = useSession();

  return useMemo(
    () =>
      columns.filter(({ requires }) => {
        if (requires === undefined) return true;
        return (Array.isArray(requires) ? requires : [requires]).some((permission) => can(menu, permission));
      }),
    [columns, can, menu],
  );
}
