import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const css = fs.readFileSync(path.join(root, ".preview", "profile.min.css"), "utf8");
const js = fs.readFileSync(path.join(root, ".preview", "app-profile.js"), "utf8");
let html = fs.readFileSync(path.join(root, ".preview", "index-profile.html"), "utf8");

const safeCss = css.split("</style").join("<\\/style");
const safeJs = js.split("</script").join("<\\/script");

html = html.replace(
  "</head>",
  () => "<style>\n" + safeCss + "\n</style>\n<style>*,*::before,*::after{animation:none!important;transition:none!important}</style>\n</head>"
);
html = html.replace(
  '<script type="module" src="/app-profile.js"></script>',
  () => "<script>\n" + safeJs + "\n</script>"
);

fs.writeFileSync(path.join(root, ".preview", "inline-profile.html"), html);
console.log("Wrote inline-profile.html (" + html.length + " bytes)");
