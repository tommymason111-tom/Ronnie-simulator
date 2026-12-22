// LEWIS'S DOGS: the small black one (short legs, long body, a white bib, his blue and white rope) and the lanky curly
// one (a golden cockapoo, long red-brown ears, a tweed collar). They live in Lewis's garden (place `garden`).
// Behind a switch until the owner approves them: sessionStorage rs_gardendogs = '1'. Off, nothing here runs or downloads.
//
// The models: tools/dogs/build.py makes assets/dogs/black.glb and curly.glb from code (shapes, coat, pictures, bones).
// Each is one skinned mesh and one material, so one draw a dog (and one into the sun's shadows); a lighter shape far away
// on the same bones. The colour picture; the surface-detail picture, with how rough it is in its blue; how metal (the
// buckle, the bone tag) in the points' alpha.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const DOGS_ON = (() => { try { return sessionStorage.getItem('rs_gardendogs') === '1'; } catch (e) { return false; } })();
const VER = 1;      // (bump when assets/dogs/*.glb change: the downloads' cache-buster)
const ASSET = new URL('../assets/dogs/', import.meta.url).href;

// ---------------------------------------------------------------------------------------------- the models
function coatMat(map, normalMap) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: 1, metalness: 0 }); m.name = 'dog';
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader
    .replace('#include <color_fragment>', '')
    .replace('#include <roughnessmap_fragment>', 'vec4 dogN = texture2D( normalMap, vNormalMapUv ); float roughnessFactor = dogN.b;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 1.0 - vColor.a;')
    .replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3( dogN.xy * 2.0 - 1.0, 0.0 ); mapN.z = sqrt( max( 0.0, 1.0 - dot( mapN.xy, mapN.xy ) ) ); normal = normalize( tbn * mapN );'); };
  m.customProgramCacheKey = () => 'dog'; return m;
}
/** one dog's model: { root (the bones), near, far, bones: name -> Bone, mat }, standing at the origin facing +z */
export async function loadDog(name) {
  const res = await fetch(ASSET + name + '.glb?v=' + VER); if (!res.ok) throw new Error('dog ' + name + ' ' + res.status);
  const g = await new GLTFLoader().parseAsync(await res.arrayBuffer(), ASSET), grp = g.scene, out = { name, group: new THREE.Group(), bones: {} }; let mat = null;
  grp.traverse(o => { if (o.isBone) out.bones[o.name] = o;
    if (o.isSkinnedMesh) { const old = o.material; if (!mat) { mat = coatMat(old.map, old.normalMap); mat.map.anisotropy = mat.normalMap.anisotropy = 4; } o.material = mat; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.shad = true; out[o.name] = o; } });
  out.group.name = 'dog ' + name; out.group.add(...grp.children.slice()); out.far.visible = false; out.far.skeleton = out.near.skeleton; out.mat = mat; return out;
}
