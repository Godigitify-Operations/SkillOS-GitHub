import Link from "next/link";

interface TitleCellProps {
  title: string;
  summary: string;
  /** Makes the title a link. Omit it when the viewer may not open the target. */
  href?: string;
}

/** A listing row's lead cell: the title and a one-line summary beneath it. The featured image is its own column. */
export function TitleCell({ title, summary, href }: TitleCellProps) {
  return (
    <div className="min-w-0">
      {href
        ? <Link href={href} className="block max-w-[17rem] truncate text-sm font-semibold text-foreground hover:underline">{title}</Link>
        : <span className="block max-w-[17rem] truncate text-sm font-semibold text-foreground">{title}</span>}
      <p className="mt-0.5 line-clamp-1 max-w-[17rem] whitespace-normal text-xs text-muted-foreground">{summary}</p>
    </div>
  );
}
