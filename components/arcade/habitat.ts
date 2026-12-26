import * as T from "three";

// A continuous, camera-facing slate floor. The same light projects legs, feelers
// and the moving snake onto it, so contact points follow the creature.
export function habitat(
  scene: T.Scene,
  gl: T.WebGLRenderer,
  light: T.DirectionalLight,
  snake = false,
) {
  const surface = new T.MeshStandardMaterial({
    color: 0x50615a,
    roughness: 0.87,
  });
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 floorUv;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n floorUv=position.xy;",
      );
    shader.fragmentShader =
      `
 varying vec2 floorUv;
 float hashStone(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float stone(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hashStone(i),hashStone(i+vec2(1,0)),f.x),mix(hashStone(i+vec2(0,1)),hashStone(i+vec2(1)),f.x),f.y);}
 ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec2 q=floorUv;
 float l=stone(q*1.3)*.49+stone(q*4.)*.26+stone(q*12.)*.16+stone(q*31.)*.09;
 float grain=stone(q*89.);
 float edge=abs(l-.52);
 float shade=(.18+.56*l+.14*grain)*(.53+.47*smoothstep(.001,.027,edge));
 float beam=pow(max(0.,sin(q.x*2.1+q.y*1.84+l)),6.);
 vec3 slate=mix(vec3(.019,.031,.045),vec3(.095,.128,.095),smoothstep(.31,.77,l));
 diffuseColor.rgb=slate*shade*(1.+.4*beam)*(.36+.64*exp(-.15*dot(q,q)));
 `,
      );
  };
  const bed = new T.Mesh(new T.PlaneGeometry(56, 10), surface);
  bed.position.z = snake ? -0.29 : -1.03;
  bed.receiveShadow = true;
  scene.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  scene.add(bed);
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFSoftShadowMap;
  light.castShadow = true;
  light.position.set(-3, 5, 10);
  Object.assign(light.shadow.camera, {
    left: -7,
    right: 7,
    bottom: -6,
    top: 6,
    near: 0.4,
    far: 24,
  });
  light.shadow.camera.updateProjectionMatrix();
  const size = matchMedia("(pointer:coarse)").matches ? 384 : 768;
  light.shadow.mapSize.set(size, size);
  light.shadow.bias = -0.0006;
  light.shadow.normalBias = 0.017;
  return () => light.shadow.dispose();
}
