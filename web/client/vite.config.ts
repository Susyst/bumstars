import { defineConfig, type Plugin } from "vite";

/** Puts scripts and styles inside the page, so that one HTML file is the whole game and opens with a double-click. */
const oneFile = (): Plugin => ({
  name: "one-file",
  enforce: "post",
  generateBundle(_options, bundle) {
    const page = Object.values(bundle).find((file) => file.fileName.endsWith(".html"));
    if (page?.type !== "asset") return;
    let html = String(page.source), scripts = "";
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === "chunk") scripts += `<script type="module">${file.code.replaceAll("__VITE_PRELOAD__", "void 0").replaceAll("</script", "<\\/script")}</script>`;
      else if (name.endsWith(".css")) html = html.replace("</head>", () => `<style>${file.source}</style></head>`);
      else continue;
      delete bundle[name];
    }
    page.source = html.replace(/<(script|link)[^>]*(src|href)="[^"]*\.(js|css)"[^>]*>(<\/script>)?/g, "").replace("</body>", () => `${scripts}</body>`);
  },
});

export default defineConfig(({ mode }) => {
  const offline = mode === "offline";
  return {
    base: "./",
    define: { __OFFLINE__: JSON.stringify(offline) },
    server: { port: 5173, proxy: { "/api": "http://localhost:2567", "/rooms": { target: "http://localhost:2567", ws: true, rewrite: (path: string) => path.replace(/^\/rooms/, "") } } },
    build: {
      target: "es2022", chunkSizeWarningLimit: 5000,
      ...(offline ? { outDir: "dist-offline", assetsInlineLimit: 1e9, cssCodeSplit: false, rollupOptions: { output: { inlineDynamicImports: true } } } : {}),
    },
    plugins: offline ? [oneFile()] : [],
  };
});
