import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type LoadedModel = {
  root: THREE.Group;
  mixer?: THREE.AnimationMixer;
  animations: THREE.AnimationClip[];
  ok: boolean;
};

const loader = new GLTFLoader();

export async function loadModel(url: string, scale = 1, targetHeight?: number): Promise<LoadedModel> {
  try {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene || new THREE.Group();
    root.scale.setScalar(scale);

    if (targetHeight && targetHeight > 0) {
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0.0001) {
        const fitScale = targetHeight / size.y;
        root.scale.multiplyScalar(fitScale);
      }
    }

    let mixer: THREE.AnimationMixer | undefined;
    if (gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(root);
    }

    return { root, mixer, animations: gltf.animations, ok: true };
  } catch (error) {
    console.error(`[loadModel] Failed to load ${url}`, error);
    return { root: new THREE.Group(), animations: [], ok: false };
  }
}
