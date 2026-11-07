import esbuild from "esbuild";
import { glob } from "node:fs/promises";

await esbuild.build({
	entryPoints: ["./test/e2e/libs/vendor.ts"],
	outdir: "./test/e2e/pages/dist/libs",
	globalName: "VENDOR",
	logLevel: "info",
	format: "iife",
	bundle: true
});

await esbuild.build({
	entryPoints: await Array.fromAsync(glob("./test/e2e/pages/*.ts")),
	outdir: "./test/e2e/pages/dist",
	external: ["three"],
	logLevel: "info",
	format: "iife",
	bundle: true
});
