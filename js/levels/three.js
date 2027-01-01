// three.js as the levels use it: all of it as it is, but the makers of shapes can give a stand-in instead (standin.js), when the place is one that's been saved ready made. A level's file says
//   import * as THREE from './three.js';      import { mergeGeometries } from './three.js';
import * as T from 'three';
import { mergeGeometries as merged } from 'three/addons/utils/BufferGeometryUtils.js';
import { maker, together } from './standin.js';
export * from 'three';
const m = (k) => maker(T[k], k);
export const BoxGeometry = m('BoxGeometry'), CylinderGeometry = m('CylinderGeometry'), SphereGeometry = m('SphereGeometry'), TorusGeometry = m('TorusGeometry'), PlaneGeometry = m('PlaneGeometry'), ConeGeometry = m('ConeGeometry'),
  CircleGeometry = m('CircleGeometry'), TubeGeometry = m('TubeGeometry'), LatheGeometry = m('LatheGeometry'), ExtrudeGeometry = m('ExtrudeGeometry'), ShapeGeometry = m('ShapeGeometry'), IcosahedronGeometry = m('IcosahedronGeometry'),
  CapsuleGeometry = m('CapsuleGeometry'), TetrahedronGeometry = m('TetrahedronGeometry'), RingGeometry = m('RingGeometry'), OctahedronGeometry = m('OctahedronGeometry'), DodecahedronGeometry = m('DodecahedronGeometry');
export const mergeGeometries = (list, groups = false) => together(list, () => merged(list, groups));
export const box = (w, h, d) => new BoxGeometry(w, h, d), cyl = (rt, rb, h, seg = 16) => new CylinderGeometry(rt, rb, h, seg), sph = (r, ws = 12, hs = 8) => new SphereGeometry(r, ws, hs);      // (geo.js's)
