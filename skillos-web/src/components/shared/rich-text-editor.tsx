"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import CharacterCount from "@tiptap/extension-character-count";
import {
  Bold, Code2, FileText, ImagePlus, Info, Italic, Link2, List, ListChecks, ListOrdered, Maximize2, Minimize2, Quote, Table2, Underline, Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toEmbedUrl } from "@/lib/video-embed";
import { Callout, VideoEmbed } from "./rich-text-extensions";
import { RICH_TEXT_CONTENT_CLASSES } from "./rich-text-classes";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  className?: string;
  /** Uploads an image and resolves to its public URL. Without it the toolbar offers a URL prompt only. */
  uploadImage?: (file: File) => Promise<string>;
  onUploadBusyChange?: (busy: boolean) => void;
  ariaLabel?: string;
  /** Called once the editor exists, with the one action a parent may need: dropping an image into the content. */
  onReady?: (api: { insertImage: (url: string) => void }) => void;
  /** A smaller allow-list for short descriptions — no code blocks. */
  profile?: "article" | "compact";
  /** Optional title displayed in the full page mode header (e.g. the record name or article title). */
  title?: string;
}

function ToolButton({ label, onClick, active = false, disabled = false, children }: {
  label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keep the caret in the editor: a mousedown on a button would otherwise blur it and lose the selection.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-md text-foreground/80 transition-colors hover:bg-muted disabled:opacity-40 [&_svg]:size-4 cursor-pointer",
        active && "bg-brand-tint text-brand font-semibold shadow-2xs",
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;

/** Words in a plain-text run; the same rule as the API's read-time calculator (whitespace-separated). */
const wordsIn = (text: string) => text.split(/\s+/).filter(Boolean).length;

function blockType(editor: Editor): "paragraph" | "h2" | "h3" {
  if (editor.isActive("heading", { level: 2 })) return "h2";
  if (editor.isActive("heading", { level: 3 })) return "h3";
  return "paragraph";
}

export function RichTextEditor({
  value, onChange, className = "", uploadImage, onUploadBusyChange, ariaLabel = "Article body", onReady,
  profile = "article", title,
}: RichTextEditorProps) {
  const onChangeRef = useRef(onChange);
  const imageInput = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mediaDialogMode, setMediaDialogMode] = useState<"link" | "image" | "video" | null>(null);
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaDialogError, setMediaDialogError] = useState<string | null>(null);
  const [hasActiveLink, setHasActiveLink] = useState(false);

  useEffect(() => { onChangeRef.current = onChange; });

  useEffect(() => {
    if (!isFullscreen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !mediaDialogMode) {
        setIsFullscreen(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen, mediaDialogMode]);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      // The API sanitizer allows exactly what the toolbar below produces, so any StarterKit extension that emits
      // something else (strike, inline code, horizontal rule) stays off — its shortcuts and markdown input rules too.
      StarterKit.configure({
        link: false,
        heading: { levels: [2, 3] },
        strike: false,
        code: false,
        codeBlock: profile === "compact" ? false : undefined,
        horizontalRule: false,
      }),
      Link.configure({ openOnClick: false, autolink: true }),
      ...(profile === "article"
        ? [
            Image.configure({ allowBase64: false }),
            TableKit.configure({ table: { resizable: false } }),
            TaskList,
            TaskItem.configure({ nested: false }),
            Callout,
            VideoEmbed,
          ]
        : []),
      CharacterCount,
    ],
    content: value,
    onUpdate: ({ editor: current }) => onChangeRef.current(current.isEmpty ? "" : current.getHTML()),
    editorProps: {
      attributes: {
        "aria-label": ariaLabel,
        class: cn("min-h-64 p-4 outline-none", RICH_TEXT_CONTENT_CLASSES),
      },
    },
  });

  useEffect(() => {
    if (!editor || !onReady) return;
    onReady({ insertImage: (url: string) => { editor.chain().focus().setImage({ src: url }).run(); } });
  }, [editor, onReady]);

  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (current !== value) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  function openMediaDialog(mode: "link" | "image" | "video", initialValue = "", hasExistingLink = false) {
    setMediaDialogMode(mode);
    setMediaUrlInput(initialValue);
    setMediaDialogError(null);
    setHasActiveLink(hasExistingLink);
  }

  function closeMediaDialog() {
    setMediaDialogMode(null);
    setMediaUrlInput("");
    setMediaDialogError(null);
    setHasActiveLink(false);
  }

  function insertLink() {
    if (!editor) return;
    const current = (editor.getAttributes("link").href as string | undefined) ?? "";
    openMediaDialog("link", current, Boolean(current));
  }

  function insertImage() {
    if (!editor) return;
    if (uploadImage) { imageInput.current?.click(); return; }
    openMediaDialog("image");
  }

  function insertVideo() {
    if (!editor) return;
    openMediaDialog("video");
  }

  function handleMediaDialogSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editor || !mediaDialogMode) return;

    const trimmed = mediaUrlInput.trim();

    if (mediaDialogMode === "link") {
      if (!trimmed) {
        editor.chain().focus().unsetLink().run();
        closeMediaDialog();
        return;
      }
      if (!/^https?:\/\//i.test(trimmed)) {
        setMediaDialogError("Please enter a valid URL starting with http:// or https://.");
        return;
      }
      editor.chain().focus().setLink({ href: trimmed }).run();
      closeMediaDialog();
      return;
    }

    if (mediaDialogMode === "image") {
      if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
        setMediaDialogError("Please enter a valid image URL starting with http:// or https://.");
        return;
      }
      editor.chain().focus().setImage({ src: trimmed }).run();
      closeMediaDialog();
      return;
    }

    if (mediaDialogMode === "video") {
      if (!trimmed) {
        setMediaDialogError("Please paste a YouTube or Vimeo link.");
        return;
      }
      const embed = toEmbedUrl(trimmed);
      if (!embed) {
        setMediaDialogError("Paste a valid YouTube or Vimeo link. Other video sites can't be embedded.");
        return;
      }
      editor.chain().focus().insertContent({ type: "videoEmbed", attrs: { src: embed } }).run();
      closeMediaDialog();
    }
  }

  async function handleImage(file: File) {
    if (!editor || !uploadImage) return;
    setUploadError(null);
    setIsUploading(true);
    onUploadBusyChange?.(true);
    try {
      const url = await uploadImage(file);
      editor.chain().focus().setImage({ src: url }).run();
    } catch {
      setUploadError("Could not upload the image. Please try again.");
    } finally {
      setIsUploading(false);
      onUploadBusyChange?.(false);
      if (imageInput.current) imageInput.current.value = "";
    }
  }

  if (!editor) return <div className={cn(className, "min-h-80 rounded-lg border border-border bg-card")} />;

  const chain = () => editor.chain().focus();
  const selection = editor.state.selection;
  const selectedWords = selection.empty ? 0 : wordsIn(editor.state.doc.textBetween(selection.from, selection.to, " "));
  const totalWords = editor.storage.characterCount.words();
  const readTimeMinutes = Math.max(1, Math.ceil(totalWords / 200));

  return (
    <div
      className={cn(
        className,
        isFullscreen && "fixed inset-0 z-50 flex flex-col bg-background text-foreground"
      )}
    >
      {isFullscreen && (
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6 shadow-xs">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <FileText className="size-4" />
            </div>
            <h2 className="truncate text-sm font-semibold text-foreground">
              {title?.trim() ? title : (profile === "compact" ? "Description" : "Article Content")}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs text-muted-foreground">
              <span>{totalWords} words</span>
              <span className="text-border">•</span>
              <span>~{readTimeMinutes} min read</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFullscreen(false)}
              className="h-8 gap-1.5 px-3 text-xs"
            >
              <Minimize2 className="size-3.5" />
              <span>Exit Full Page</span>
              <kbd className="ml-1 hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                Esc
              </kbd>
            </Button>
          </div>
        </div>
      )}

      <div
        role="toolbar"
        aria-label="Text formatting"
        className={cn(
          "flex flex-wrap items-center gap-0.5 border border-border bg-muted/40 p-1.5 shrink-0",
          isFullscreen
            ? "sticky top-0 z-10 border-x-0 border-t-0 bg-background/95 px-4 sm:px-6 py-2 backdrop-blur shadow-xs"
            : "rounded-t-lg"
        )}
      >
        <Select
          value={blockType(editor)}
          onValueChange={(next) => {
            if (next === "paragraph") chain().setParagraph().run();
            else chain().setHeading({ level: next === "h2" ? 2 : 3 }).run();
          }}
          modal={false}
        >
          <SelectTrigger aria-label="Block type" className="h-8 data-[size=default]:h-8 w-32 rounded-md border-border bg-card px-2.5 text-xs font-semibold shadow-none">
            <SelectValue>
              {blockType(editor) === "h2"
                ? "Heading 2"
                : blockType(editor) === "h3"
                  ? "Heading 3"
                  : "Paragraph"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start" className="w-32" style={{ maxHeight: "200px" }}>
            <SelectItem value="paragraph">Paragraph</SelectItem>
            <SelectItem value="h2">Heading 2</SelectItem>
            <SelectItem value="h3">Heading 3</SelectItem>
          </SelectContent>
        </Select>
        <ToolButton label="Bold" active={editor.isActive("bold")} onClick={() => chain().toggleBold().run()}><Bold /></ToolButton>
        <ToolButton label="Italic" active={editor.isActive("italic")} onClick={() => chain().toggleItalic().run()}><Italic /></ToolButton>
        <ToolButton label="Underline" active={editor.isActive("underline")} onClick={() => chain().toggleUnderline().run()}><Underline /></ToolButton>
        <Divider />
        <ToolButton label="Bullet list" active={editor.isActive("bulletList")} onClick={() => chain().toggleBulletList().run()}><List /></ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => chain().toggleOrderedList().run()}><ListOrdered /></ToolButton>
        {profile === "article" && <ToolButton label="Task list" active={editor.isActive("taskList")} onClick={() => chain().toggleTaskList().run()}><ListChecks /></ToolButton>}
        <ToolButton label="Quote" active={editor.isActive("blockquote")} onClick={() => chain().toggleBlockquote().run()}><Quote /></ToolButton>
        <Divider />
        <ToolButton label="Link" active={editor.isActive("link")} onClick={insertLink}><Link2 /></ToolButton>
        {profile === "article" && <ToolButton label={uploadImage ? "Upload image" : "Insert image"} disabled={isUploading} onClick={insertImage}><ImagePlus /></ToolButton>}
        {profile === "article" && <ToolButton label="Embed YouTube or Vimeo video" onClick={insertVideo}><Video /></ToolButton>}
        {profile === "article" && <ToolButton label="Insert table" onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 /></ToolButton>}
        {profile === "article" && <ToolButton label="Code block" active={editor.isActive("codeBlock")} onClick={() => chain().toggleCodeBlock().run()}><Code2 /></ToolButton>}
        {profile === "article" && <ToolButton label="Call-out box" active={editor.isActive("callout")} onClick={() => chain().toggleWrap("callout").run()}><Info /></ToolButton>}
        <Divider />
        <ToolButton
          label={isFullscreen ? "Exit full page (Esc)" : "Full page"}
          active={isFullscreen}
          onClick={() => setIsFullscreen((prev) => !prev)}
        >
          {isFullscreen ? <Minimize2 /> : <Maximize2 />}
        </ToolButton>

        {profile === "article" && uploadImage && (
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Upload article image"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImage(file);
            }}
          />
        )}
      </div>

      {uploadError && <p role="alert" className="p-2 text-sm text-destructive">{uploadError}</p>}

      {isFullscreen ? (
        <div className="flex-1 overflow-y-auto bg-muted/20 p-4 sm:p-6 md:p-8">
          <div className="mx-auto max-w-4xl min-h-[calc(100vh-230px)] rounded-xl border border-border bg-card p-6 shadow-sm sm:p-10 focus-within:ring-2 focus-within:ring-primary/20 [&_.tiptap]:min-h-[calc(100vh-290px)] [&_.tiptap]:outline-none">
            <EditorContent editor={editor} />
          </div>
        </div>
      ) : (
        <EditorContent editor={editor} className="border-x border-border bg-card focus-within:ring-2 focus-within:ring-ring/50" />
      )}

      <div
        className={cn(
          "flex shrink-0 items-center justify-between border border-border text-xs text-muted-foreground",
          isFullscreen
            ? "border-x-0 border-b-0 bg-card px-4 py-2.5 sm:px-6 shadow-[0_-1px_3px_rgba(0,0,0,0.05)]"
            : "justify-end gap-6 rounded-b-lg bg-muted/30 px-4 py-2"
        )}
      >
        {isFullscreen && (
          <span className="flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium">Esc</kbd>
            <span>to exit full page view</span>
          </span>
        )}
        <div className="flex items-center gap-6">
          <span>Word count: {selectedWords}</span>
          <span>Total words: {totalWords}</span>
          {isFullscreen && (
            <span className="hidden sm:inline">Read time: ~{readTimeMinutes} min</span>
          )}
        </div>
      </div>

      <Dialog open={mediaDialogMode !== null} onOpenChange={(open) => !open && closeMediaDialog()}>
        <DialogContent className="sm:max-w-md z-[60]">
          <form onSubmit={handleMediaDialogSubmit} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>
                {mediaDialogMode === "link"
                  ? hasActiveLink
                    ? "Edit Link"
                    : "Insert Link"
                  : mediaDialogMode === "image"
                  ? "Insert Image"
                  : "Embed Video"}
              </DialogTitle>
              <DialogDescription>
                {mediaDialogMode === "link"
                  ? "Enter a web address (https://...) to link the selected text."
                  : mediaDialogMode === "image"
                  ? "Paste a direct image URL (https://...) to insert into the editor."
                  : "Paste a YouTube or Vimeo link to embed the video player."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rich-text-media-url" className="text-xs font-semibold text-foreground">
                {mediaDialogMode === "link"
                  ? "Link URL"
                  : mediaDialogMode === "image"
                  ? "Image URL"
                  : "YouTube or Vimeo URL"}
              </Label>
              <Input
                id="rich-text-media-url"
                type="text"
                autoFocus
                value={mediaUrlInput}
                onChange={(e) => {
                  setMediaUrlInput(e.target.value);
                  if (mediaDialogError) setMediaDialogError(null);
                }}
                placeholder={
                  mediaDialogMode === "link"
                    ? "https://example.com"
                    : mediaDialogMode === "image"
                    ? "https://example.com/image.png"
                    : "https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                }
                className="h-10 rounded-xl text-sm"
              />
              {mediaDialogError && (
                <p role="alert" className="text-xs text-destructive">
                  {mediaDialogError}
                </p>
              )}
            </div>

            <DialogFooter>
              {mediaDialogMode === "link" && hasActiveLink && (
                <Button
                  type="button"
                  variant="outline"
                  className="mr-auto text-destructive hover:text-destructive"
                  onClick={() => {
                    editor?.chain().focus().unsetLink().run();
                    closeMediaDialog();
                  }}
                >
                  Remove Link
                </Button>
              )}
              <Button type="button" variant="outline" onClick={closeMediaDialog}>
                Cancel
              </Button>
              <Button type="submit">
                {mediaDialogMode === "link"
                  ? "Apply Link"
                  : mediaDialogMode === "image"
                  ? "Insert Image"
                  : "Embed Video"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
