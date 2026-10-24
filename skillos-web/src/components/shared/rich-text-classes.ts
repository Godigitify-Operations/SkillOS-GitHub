/**
 * The classes that make the editor's HTML look like the page it will become. The stored markup carries no classes or
 * styles (the API sanitizer strips them), so every visual is a selector on an element or a `data-` marker here — and
 * the public article page needs the same rules, which is why they are exported.
 */
export const RICH_TEXT_CONTENT_CLASSES = [
  "leading-7 [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-semibold",
  "[&_p]:my-3 [&_a]:text-primary [&_a]:underline [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-lg",
  "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 [&_ul[data-type=taskList]_li]:flex [&_ul[data-type=taskList]_li]:items-start [&_ul[data-type=taskList]_li]:gap-2",
  "[&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
  "[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:p-2 [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:p-2",
  "[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-sm [&_pre]:text-slate-100 [&_code]:font-mono",
  "[&_div[data-callout]]:my-4 [&_div[data-callout]]:rounded-xl [&_div[data-callout]]:border [&_div[data-callout]]:border-blue-200 [&_div[data-callout]]:bg-blue-50 [&_div[data-callout]]:p-4",
  "[&_iframe]:my-4 [&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full [&_iframe]:rounded-lg",
].join(" ");
