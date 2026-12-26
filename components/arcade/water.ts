import * as T from "three";
export function water(scene: T.Scene) {
  const time = { value: 0 };
  const plane = new T.Mesh(
    new T.PlaneGeometry(48, 16),
    new T.ShaderMaterial({
      uniforms: { time },
      depthWrite: false,
      vertexShader: `
   varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
      fragmentShader: `
   varying vec2 p;
   uniform float time;
   void main(){
    float depth=clamp((p.y+3.)*.167,0.,1.);
    float x=(p.x+1.)/(6.-p.y);
    float r=sin(24.*x+time*.33)+sin(51.*x-time*.52)+sin(79.*x+time*.27);
    float glow=exp(-.066*dot(p-vec2(-1.,3.5),p-vec2(-1.,3.5)));
    vec3 c=mix(vec3(.012,.042,.101),vec3(.045,.38,.51),depth*depth);
    c+=vec3(.17,.45,.5)*glow*(.68+.095*r);
    c+=vec3(.1,.4,.5)*pow(depth,12.)*(.67+.14*sin(p.x*3.+sin(time*.43+p.x*1.6)));
    gl_FragColor=vec4(c,1.);
   }
  `,
    }),
  );
  plane.position.z = -6;
  plane.renderOrder = -5;
  scene.add(plane);
  const vertices = [];
  for (let i = 0; i < 360; i++)
    vertices.push(
      Math.random() * 19 - 9.5,
      Math.random() * 12 - 6,
      Math.random() * 5 - 4.9,
    );
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  const points = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.026,
      opacity: 0.39,
      transparent: true,
      color: 0xdafdff,
    }),
  );
  scene.add(points);
  return (t: number) => {
    time.value = t;
    points.position.y = Math.sin(t * 0.087) * 2.9;
    points.position.x = Math.cos(t * 0.13) * 0.48;
  };
}
