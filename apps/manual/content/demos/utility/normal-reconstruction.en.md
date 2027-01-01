---
layout: single
collection: sections
title: Normal Reconstruction
draft: false
menu:
  demos:
    parent: utility
script: normal-reconstruction
---

# Normal Reconstruction

Rotate the scene and toggle **From depth** to compare reconstructed normals with the geometry normals. Switch between perspective and orthographic projection with **Orthographic**.

Look at the edges of the boxes and the shading on the sphere. Depth captures the visible surface of each triangle, so the reconstructed normals cannot reproduce smooth vertex normals or normal maps.

`NormalReconstructionPass` reads the depth texture of a scene and estimates a view-space normal at each pixel. At a silhouette, sampling across the edge can tilt the normal towards a different surface. The shader compares how well the depth samples on each side predict the center depth and uses the better side along each axis.

To reconstruct normals from a Three.js render target, attach a depth texture at the drawing buffer resolution. Connect the reconstruction pass to a consumer before selecting the normal buffer for display.

```ts
const { width, height } = renderer.domElement;
const input = new WebGLRenderTarget(width, height, {
  depthTexture: new DepthTexture(width, height, FloatType)
});

const normals = new NormalReconstructionPass();
normals.camera = camera;
normals.in.setBuffer(GBuffer.DEPTH, input.depthTexture);

const debug = new BufferDebugPass(new Set([GBuffer.NORMAL]));
debug.viewSize = 0;
debug.read(normals);

const graph = new FrameGraph({ renderer });
graph.add(normals, debug);
graph.output(debug);
debug.bufferFocus = GBuffer.NORMAL;

// Each frame
renderer.setRenderTarget(input);
renderer.clear();
renderer.render(scene, camera);
graph.render();
```

Use the same camera that produced the depth texture. Resize `input` when the drawing buffer changes. The pass manages its own output and exposes it through `normals.texture` in the same two-channel format as the [geometry buffer]({{< relref "gbuffer/#normals" >}}). This requires support for rendering to half-float textures.

## External Resources

* [Accurate Normal Reconstruction from Depth Buffer](https://atyuwen.github.io/posts/normal-reconstruction/)
