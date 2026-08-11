import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { context } from "esbuild";

const root = process.cwd();
const outputDirectory = path.join(root, "dist");
const watch = process.argv.includes("--watch");

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
await cp(path.join(root, "public"), outputDirectory, { recursive: true });

const manifest = JSON.parse(
  await readFile(path.join(root, "manifest.json"), "utf8"),
);
const packageJson = JSON.parse(
  await readFile(path.join(root, "package.json"), "utf8"),
);
manifest.version = packageJson.version;
await writeFile(
  path.join(outputDirectory, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

const buildContext = await context({
  entryPoints: {
    background: "src/background.ts",
    bridge: "src/bridge.ts",
    main: "src/main.ts",
    popup: "src/popup.ts",
  },
  bundle: true,
  entryNames: "[name]",
  format: "iife",
  outdir: outputDirectory,
  target: "chrome134",
  sourcemap: true,
  minify: !watch,
});

if (watch) {
  await buildContext.watch();
  console.log("Watching extension sources…");
} else {
  await buildContext.rebuild();
  await buildContext.dispose();
  console.log("Built unpacked extension in dist/");
}
