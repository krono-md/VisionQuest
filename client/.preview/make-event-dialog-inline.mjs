import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const css = fs.readFileSync(path.join(root, ".preview", "events.min.css"), "utf8");
const js = fs.readFileSync(path.join(root, ".preview", "app-event-dialog.js"), "utf8");
let html = fs.readFileSync(path.join(root, ".preview", "index-event-dialog.html"), "utf8");

const safeCss = css.split("</style").join("<\\/style");
const safeJs = js.split("</script").join("<\\/script");

html = html.replace(
  "</head>",
  () => "<style>\n" + safeCss + "\n</style>\n<style>*,*::before,*::after{animation:none!important;transition:none!important}</style>\n</head>"
);
html = html.replace(
  '<script type="module" src="/app-event-dialog.js"></script>',
  () => "<script>\n" + safeJs + "\n</script>"
);

fs.writeFileSync(path.join(root, ".preview", "inline-event-dialog.html"), html);
console.log("Wrote inline-event-dialog.html (" + html.length + " bytes)");
