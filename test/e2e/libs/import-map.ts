const vendor = "./dist/libs/vendor.js";
const importMap = document.createElement("script");
importMap.type = "importmap";
importMap.textContent = JSON.stringify({
	imports: {
		postprocessing: "./dist/libs/postprocessing.js",
		three: vendor,
		"three/examples/jsm/loaders/GLTFLoader.js": vendor,
		"three/examples/jsm/loaders/LUT3dlLoader.js": vendor,
		"three/examples/jsm/loaders/LUTCubeLoader.js": vendor
	}
});

document.head.append(importMap);
