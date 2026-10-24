import { mergeAttributes, Node } from "@tiptap/core";

/**
 * A highlighted call-out box that holds any blocks. Serialised as `<div data-callout>`; the API sanitizer allows
 * exactly that attribute, so the marker survives and the styling stays in CSS rather than in stored markup.
 */
export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "" }), 0];
  },
});

/**
 * A YouTube or Vimeo player. Its `src` is always an embed URL produced by `toEmbedUrl`, and the API sanitizer
 * strips any iframe whose source is not one of those hosts — so this node cannot be used to load anything else,
 * even if the stored HTML is edited by hand.
 */
export const VideoEmbed = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return { src: { default: null } };
  },

  parseHTML() {
    return [{ tag: "iframe[src]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["iframe", mergeAttributes({ width: "560", height: "315", allowfullscreen: "allowfullscreen", loading: "lazy" }, { src: HTMLAttributes.src })];
  },
});
