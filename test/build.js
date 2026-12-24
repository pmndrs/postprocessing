import { glob } from "node:fs/promises";
import esbuild from "esbuild";

await esbuild.build({
	entryPoints: ["./test/e2e/libs/vendor.ts"],
	outdir: "./test/e2e/pages/dist/libs",
	logLevel: "info",
	format: "esm",
	bundle: true
});

await esbuild.build({
	entryPoints: await Array.fromAsync(glob("./test/e2e/pages/*.ts")),
	outdir: "./test/e2e/pages/dist",
	external: ["postprocessing", "three"],
	logLevel: "info",
	format: "esm",
	bundle: true
});
