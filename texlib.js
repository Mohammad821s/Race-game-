import * as T from "three";

// Photographed surfaces from Poly Haven (CC0, tour/tex). They are laid on in world space
// (triplanar), so any mesh, instanced or not, picks them up with no UVs and no seams.
const cache = new Map();
function load(name, color) {
  const key = name + color;
  if (!cache.has(key)) {
    const t = new T.TextureLoader().load("tour/tex/" + name + (color ? "_diff.webp" : "_nor.webp"));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (color) t.colorSpace = T.SRGBColorSpace;
    cache.set(key, t);
  }
  return cache.get(key);
}

export function surface(material, name, scale = 0.35, bump = 0.8, mask = "1.") {
  const diff = load(name, true), nor = load(name, false);
  material.customProgramCacheKey = () => "tri-" + name;
  const prior = material.onBeforeCompile;
  material.onBeforeCompile = (sh, r) => {
    prior?.call(material, sh, r);
    sh.uniforms.triDiff = { value: diff };
    sh.uniforms.triNor = { value: nor };
    sh.vertexShader = "varying vec3 triPos;varying vec3 triNormal;\n" + sh.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
 vec4 triW = vec4(transformed, 1.);
 vec3 triN = objectNormal;
 #ifdef USE_INSTANCING
  triW = instanceMatrix * triW; triN = mat3(instanceMatrix) * triN;
 #endif
 triPos = (modelMatrix * triW).xyz; triNormal = normalize(mat3(modelMatrix) * triN);`,
    );
    sh.fragmentShader = `uniform sampler2D triDiff, triNor;varying vec3 triPos;varying vec3 triNormal;\n` + sh.fragmentShader
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
 vec3 triW = pow(abs(triNormal) / max(length(triNormal), 1e-4), vec3(4.)); triW += 1e-4; triW /= triW.x + triW.y + triW.z;
 vec3 tp = triPos * ${scale.toFixed(3)};
 vec3 triC = texture2D(triDiff, tp.zy).rgb * triW.x + texture2D(triDiff, tp.xz).rgb * triW.y + texture2D(triDiff, tp.xy).rgb * triW.z;
 vec3 triAvg = textureLod(triDiff, vec2(.5), 12.).rgb;
 float triMask = ${mask};
 vec3 triK = pow(clamp(triC / max(triAvg, vec3(.05)), 0., 2.5), vec3(1.6));
 diffuseColor.rgb *= mix(vec3(1.), triK, triMask);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 {
  vec3 nx = texture2D(triNor, tp.zy).xyz * 2. - 1., ny = texture2D(triNor, tp.xz).xyz * 2. - 1., nz = texture2D(triNor, tp.xy).xyz * 2. - 1.;
  vec3 wn = triNormal / max(length(triNormal), 1e-4);
  vec3 bent = wn + triMask * ${bump.toFixed(2)} * (triW.x * vec3(0., nx.y, nx.x) * sign(wn.x) + triW.y * vec3(ny.x, 0., ny.y) + triW.z * vec3(nz.x, nz.y, 0.));
  if (length(bent) > 1e-3 && !any(isnan(bent))) normal = normalize((viewMatrix * vec4(normalize(bent), 0.)).xyz);
 }`,
      );
  };
  material.needsUpdate = true;
  return material;
}
