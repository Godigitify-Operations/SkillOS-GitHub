import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const publicProctoring = path.join(root, "public", "proctoring");

const copies = [
  {
    src: path.join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm"),
    dest: path.join(publicProctoring, "wasm"),
  },
  {
    src: path.join(root, "node_modules", "@ricky0123", "vad-web", "dist"),
    dest: path.join(publicProctoring, "vad"),
  },
  {
    src: path.join(root, "node_modules", "onnxruntime-web", "dist"),
    dest: path.join(publicProctoring, "onnx"),
  },
];

for (const { src, dest } of copies) {
  if (!fs.existsSync(src)) {
    console.warn(`[copy-proctoring-assets] Missing source: ${src}`);
    continue;
  }
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
  console.log(`[copy-proctoring-assets] Copied ${path.relative(root, src)} -> ${path.relative(root, dest)}`);
}
