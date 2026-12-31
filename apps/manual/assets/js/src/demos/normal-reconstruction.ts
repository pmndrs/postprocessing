import {
	DepthTexture,
	FloatType,
	MathUtils,
	MeshNormalMaterial,
	OrthographicCamera,
	PerspectiveCamera,
	Scene,
	WebGLRenderer,
	WebGLRenderTarget
} from "three";

import { BufferDebugPass, FrameGraph, GBuffer, NormalReconstructionPass } from "postprocessing";
import { Pane } from "tweakpane";
import { ControlMode, SpatialControls } from "spatial-controls";
import * as CornellBox from "../objects/CornellBox.js";
import * as Utils from "../utils/index.js";

window.addEventListener("load", () => {

	const renderer = new WebGLRenderer({ antialias: false });
	renderer.setPixelRatio(window.devicePixelRatio);
	renderer.debug.checkShaderErrors = Utils.isLocalhost;

	const camera = new PerspectiveCamera(50, 1, 0.1, 100);
	const orthographic = new OrthographicCamera(-1, 1, 1, -1, camera.near, camera.far);
	const controls = new SpatialControls(camera.position, camera.quaternion, renderer.domElement);
	controls.settings.general.mode = ControlMode.THIRD_PERSON;
	controls.settings.translation.enabled = false;
	controls.position.set(0, 0, 3);

	const scene = new Scene();
	scene.add(CornellBox.createEnvironment(), CornellBox.createActors());
	scene.overrideMaterial = new MeshNormalMaterial();

	// Reuse the same scene for the depth input and the geometry normal comparison.
	const depth = new WebGLRenderTarget(1, 1, {
		depthTexture: new DepthTexture(1, 1, FloatType)
	});

	const normals = new NormalReconstructionPass();
	normals.in.setBuffer(GBuffer.DEPTH, depth.depthTexture);

	const display = new BufferDebugPass(new Set([GBuffer.NORMAL]));
	display.viewSize = 0;
	display.read(normals);

	const frameGraph = new FrameGraph({ renderer });
	frameGraph.add(normals, display);
	frameGraph.output(display);
	display.bufferFocus = GBuffer.NORMAL;

	const container = document.getElementById("viewport")!;
	const pane = new Pane({ container: container.querySelector<HTMLElement>(".tp")! });
	const fpsGraph = Utils.createFPSGraph(pane);
	const settings = { reconstruct: true, orthographic: false };
	pane.addBinding(settings, "reconstruct", { label: "From depth" });
	pane.addBinding(settings, "orthographic", { label: "Orthographic" });

	/**
	 * Keeps both textures at the drawing buffer resolution.
	 */

	function onResize(): void {

		const width = container.clientWidth;
		const height = container.clientHeight;
		camera.aspect = width / height;
		camera.fov = Utils.calculateVerticalFoV(75, Math.max(camera.aspect, 16 / 9));
		camera.updateProjectionMatrix();
		orthographic.left = -camera.aspect;
		orthographic.right = camera.aspect;
		renderer.setSize(width, height);
		depth.setSize(renderer.domElement.width, renderer.domElement.height);

	}

	window.addEventListener("resize", onResize);
	onResize();

	/**
	 * Compares reconstructed normals with the normals supplied by the geometry.
	 */

	function render(timestamp: number): void {

		fpsGraph.begin();
		controls.update(timestamp);

		if(settings.orthographic) {

			// Match the perspective frustum at the orbit center.
			orthographic.position.copy(camera.position);
			orthographic.quaternion.copy(camera.quaternion);
			orthographic.zoom = 1 / (camera.position.length() * Math.tan(MathUtils.degToRad(camera.fov / 2)));
			orthographic.updateProjectionMatrix();

		}

		const view = settings.orthographic ? orthographic : camera;
		renderer.setRenderTarget(settings.reconstruct ? depth : null);
		renderer.clear();
		renderer.render(scene, view);

		if(settings.reconstruct) {

			normals.camera = view;
			frameGraph.render(timestamp);

		}

		fpsGraph.end();

	}

	const observer = new IntersectionObserver(
		(entries) => renderer.setAnimationLoop(entries[0].isIntersecting ? render : null),
		{ threshold: 0.75 }
	);

	container.prepend(renderer.domElement);
	observer.observe(container);

});
