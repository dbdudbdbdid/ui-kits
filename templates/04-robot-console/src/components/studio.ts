import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { ThemePack, RobotCapabilities } from "@/services/contracts";
import { mount, lengthAt } from "@/services/kinematics";

// Orthographic ground. Screen derivatives keep the grid and gauge marks sharp at any zoom.
const fragmentShader = `
 varying vec3 world;
 uniform vec3 ink;
 uniform vec3 paper;
 uniform float instrument;
 uniform float atelier;
 float lines(vec2 p){
   vec2 a=abs(fract(p-.5)-.5)/max(fwidth(p),vec2(.00001));
   return 1.-min(min(a.x,a.y),1.);
 }
 void main(){
   vec2 p=world.xy;
   float d=length(p);
   float major=lines(p/500.);
   float minor=lines(p/100.);
   float fine=lines(p/20.)*(1.-smoothstep(2.,7.,length(fwidth(p))));
   float weight=(.08+.15*atelier)*minor+(.13+.18*atelier)*major;
   if(instrument>.5){
     float tick=(1.-smoothstep(6.,12.,min(abs(p.x),abs(p.y))))*lines(p/50.);
     float ring=abs(fract(d/500.-.5)-.5)*500.;
     float a=atan(p.y,p.x);
     float mark=(1.-smoothstep(.022,.047,abs(fract(a*57.29578/5.-.5)-.5)))*(1.-smoothstep(14.,22.,ring));
     weight=.08*minor+.20*major+.05*fine+.6*tick+.35*mark;
   }
   float fade=1.-smoothstep(450.,instrument>.5?4400.:atelier>.5?2800.:2210.,d);
   vec3 base=paper*(1.+(1.-atelier)*(.82-.6*instrument)*fade);
   float ao=exp(-dot(p/vec2(530.,423.),p/vec2(530.,423.))*1.6);
   gl_FragColor=vec4(mix(base,ink,min(1.,weight*fade))*(1.-ao*(.62-.44*atelier)),1.);
   #include <colorspace_fragment>
 }
`;
export function studio(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  cap: RobotCapabilities,
) {
  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const reflection = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene.environment = reflection.texture;
  const paper = new T.Color(),
    ink = new T.Color();
  scene.background = paper;
  const uniforms = {
    ink: { value: ink },
    paper: { value: paper },
    instrument: { value: 0 },
    atelier: { value: 0 },
  };
  const ground = new T.Mesh(
    new T.PlaneGeometry(60000, 60000),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader,
      toneMapped: false,
    }),
  );
  ground.position.z = -2;
  scene.add(ground);
  const shell = new T.Group();
  scene.add(shell);
  const wire = new T.LineDashedMaterial({
    color: 0x86afbf,
    transparent: true,
    opacity: 0.55,
    dashSize: 12,
    gapSize: 8,
    depthWrite: false,
    toneMapped: false,
  });
  for (const [i, arm] of cap.arms.entries()) {
    const [x, y, z] = mount(arm, !!cap.base?.enabled, i, cap.arms.length);
    const radius = arm.joints
      .slice(1)
      .reduce((sum, _, j) => sum + lengthAt(arm, j + 1), 0);
    const yaw = ((arm.mountYaw ?? 0) * Math.PI) / 180;
    for (const tilt of [0, Math.PI / 2]) {
      const points = Array.from({ length: 121 }, (_, k) => {
        const a = (k / 120 - 0.5) * 2.4;
        const v = new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        v.applyAxisAngle(new T.Vector3(1, 0, 0), tilt).applyAxisAngle(
          new T.Vector3(0, 0, 1),
          yaw,
        );
        return v.add(new T.Vector3(x, y, z + lengthAt(arm, 0)));
      });
      const arc = new T.Line(
        new T.BufferGeometry().setFromPoints(points),
        wire,
      );
      arc.computeLineDistances();
      shell.add(arc);
    }
  }
  return {
    shell,
    set(pack: ThemePack) {
      const bright = pack === "atelier",
        engineering = pack === "instrument";
      paper.set(bright ? 0xf2f1ec : engineering ? 0x0a0d10 : 0x06070a);
      ink.set(bright ? 0x9a9a93 : engineering ? 0x5a7886 : 0x525766);
      uniforms.instrument.value = Number(engineering);
      uniforms.atelier.value = Number(bright);
      scene.environmentIntensity = bright ? 1.05 : engineering ? 0.46 : 0.69;
      renderer.toneMappingExposure = bright ? 1.04 : engineering ? 0.92 : 0.87;
    },
    dispose() {
      scene.environment = null;
      reflection.dispose();
      wire.dispose();
    },
  };
}
