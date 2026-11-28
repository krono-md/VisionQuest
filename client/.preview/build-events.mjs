import fs from "node:fs";
import path from "node:path";
import { compile } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const root = process.cwd();
const src = path.join(root, "src");
const css = fs.readFileSync(path.join(src, "index.css"), "utf8");

const compiler = await compile(css, {
  base: src,
  onDependency() {},
});

const scanner = new Scanner({
  sources: [
    { base: src, pattern: "pages/events.jsx", negated: false },
    { base: src, pattern: "components/app-shell.jsx", negated: false },
    { base: src, pattern: "components/event-dialog.jsx", negated: false },
    { base: src, pattern: "components/notifications-dialog.jsx", negated: false },
    { base: src, pattern: "components/profile-dialog.jsx", negated: false },
    { base: src, pattern: "components/ui/dialog.jsx", negated: false },
    { base: src, pattern: "components/ui/dropdown-menu.jsx", negated: false },
    { base: src, pattern: "components/ui/button.jsx", negated: false },
  ],
});

const candidates = scanner.scan();
const output = compiler.build(candidates);
fs.writeFileSync(path.join(root, ".preview", "events.css"), output);
console.log("Scanned " + candidates.length + " candidates; wrote " + output.length + " bytes.");
