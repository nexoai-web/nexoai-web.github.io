import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSM } from "three/addons/csm/CSM.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

const canvas = (w, h) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });
const V = (...a) => new T.Vector3(...a),
  C = (x) => new T.Color(x);
const small = () => innerWidth < 700 || navigator.deviceMemory < 4;
function random(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
export { plan, register, show, render, graph };
