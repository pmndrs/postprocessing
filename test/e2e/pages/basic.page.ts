import { WebGLRenderer } from "three";

const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
const renderer = new WebGLRenderer({ canvas });
renderer.setClearColor(0xffffff);
renderer.clear();
canvas.dataset.ready = "true";
