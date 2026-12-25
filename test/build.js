import { copyFile } from "node:fs/promises";
import esbuild from "esbuild";

const testDir = "./test/e2e";
const pagesDir = `${testDir}/pages`;
const distDir = `${testDir}/dist`;
const libsDir = `${distDir}/libs`;

await esbuild.build({
	entryPoints: [`${testDir}/libs/*.ts`],
	outdir: libsDir,
	logLevel: "info",
	format: "esm",
	bundle: true
});

await esbuild.build({
	entryPoints: [`${pagesDir}/**/*.page.ts`],
	outbase: pagesDir,
	outdir: `${distDir}/pages`,
	external: ["postprocessing", "three"],
	logLevel: "info",
	format: "esm",
	bundle: true
});

// Stage the library bundle.
await copyFile("./dist/index.js", `${libsDir}/postprocessing.js`);
