import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const webDir = join(process.cwd(), "dist", "client");

const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#14231f" />
    <title>中国耳游</title>
    <link rel="manifest" href="./manifest.webmanifest" />
    <link rel="icon" href="./favicon.svg" />
    <link rel="stylesheet" href="./styles.css?v=20260825-full-library-audio" />
  </head>
  <body>
    <div id="app" class="app-shell"></div>
    <script src="./app.js?v=20260825-full-library-audio"></script>
  </body>
</html>
`;

await mkdir(webDir, { recursive: true });
await writeFile(join(webDir, "index.html"), html, "utf8");
