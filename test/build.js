import { copyFile } from "node:fs/promises";
import esbuild from "esbuild";

const outdir = "./test/e2e/pages/dist";
const libsDir = `${outdir}/libs`;

await esbuild.build({
	entryPoints: ["./test/e2e/libs/*.ts"],
	outdir: libsDir,
	logLevel: "info",
	format: "esm",
	bundle: true
});

await esbuild.build({
	entryPoints: ["./test/e2e/pages/*.ts"],
	outdir,
	external: ["postprocessing", "three"],
	logLevel: "info",
	format: "esm",
	bundle: true
});

// Stage the library bundle.
await copyFile("./dist/index.js", `${libsDir}/postprocessing.js`);
