import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const css = fs.readFileSync(path.join(root, ".preview", "index.css"), "utf8");
const js = fs.readFileSync(path.join(root, ".preview", "app-inline.js"), "utf8");
let html = fs.readFileSync(path.join(root, ".preview", "index.html"), "utf8");

// Inline script/style blocks end at the first closing tag. Escape any that
// appear inside the bundled source before embedding it.
const safeCss = css.split("</style").join("<\\/style");
const safeJs = js.split("</script").join("<\\/script");

html = html.replace(
  '<link rel="stylesheet" href="/index.css" />',
  () => "<style>\n" + safeCss + "\n</style>"
);
html = html.replace(
  '<script type="module" src="/app.js"></script>',
  () => "<script>\n" + safeJs + "\n</script>"
);

// Preview only: freeze entrance animations so screenshots show final colors.
html = html.replace("</head>", '<style>*,*::before,*::after{animation:none!important;transition:none!important}</style>\n</head>');

fs.writeFileSync(path.join(root, ".preview", "inline.html"), html);
console.log("Wrote inline.html (" + html.length + " bytes)");