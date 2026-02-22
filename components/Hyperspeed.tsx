import { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { BloomEffect, EffectComposer, EffectPass, RenderPass, SMAAEffect, SMAAPreset } from 'postprocessing';

export const hyperspeedPresetOne = {
  onSpeedUp: () => {},
  onSlowDown: () => {},
  distortion: 'turbulentDistortion',
  length: 400,
  roadWidth: 10,
  islandWidth: 2,
  lanesPerRoad: 3,
  fov: 90,
  fovSpeedUp: 150,
  speedUp: 2,
  carLightsFade: 0.4,
  totalSideLightSticks: 20,
  lightPairsPerRoadWay: 40,
  shoulderLinesWidthPercentage: 0.05,
  brokenLinesWidthPercentage: 0.1,
  brokenLinesLengthPercentage: 0.5,
  lightStickWidth: [0.12, 0.5],
  lightStickHeight: [1.3, 1.7],
  movingAwaySpeed: [60, 80],
  movingCloserSpeed: [-120, -160],
  carLightsLength: [400 * 0.03, 400 * 0.2],
  carLightsRadius: [0.05, 0.14],
  carWidthPercentage: [0.3, 0.5],
  carShiftX: [-0.8, 0.8],
  carFloorSeparation: [0, 5],
  colors: {
    roadColor: 0x080808,
    islandColor: 0x0a0a0a,
    background: 0x000000,
    shoulderLines: 0x131318,
    brokenLines: 0x131318,
    leftCars: [0xd856bf, 0x6750a2, 0xc247ac],
    rightCars: [0x03b3c3, 0x0e5ea5, 0x324555],
    sticks: 0x03b3c3
  }
};

const DEFAULT_EFFECT_OPTIONS = {
  onSpeedUp: () => {},
  onSlowDown: () => {},
  distortion: 'turbulentDistortion',
  length: 400,
  roadWidth: 10,
  islandWidth: 2,
  lanesPerRoad: 4,
  fov: 90,
  fovSpeedUp: 150,
  speedUp: 2,
  carLightsFade: 0.4,
  totalSideLightSticks: 20,
  lightPairsPerRoadWay: 40,
  shoulderLinesWidthPercentage: 0.05,
  brokenLinesWidthPercentage: 0.1,
  brokenLinesLengthPercentage: 0.5,
  lightStickWidth: [0.12, 0.5],
  lightStickHeight: [1.3, 1.7],
  movingAwaySpeed: [60, 80],
  movingCloserSpeed: [-120, -160],
  carLightsLength: [400 * 0.03, 400 * 0.2],
  carLightsRadius: [0.05, 0.14],
  carWidthPercentage: [0.3, 0.5],
  carShiftX: [-0.8, 0.8],
  carFloorSeparation: [0, 5],
  colors: {
    roadColor: 0x080808,
    islandColor: 0x0a0a0a,
    background: 0x000000,
    shoulderLines: 0xffffff,
    brokenLines: 0xffffff,
    leftCars: [0xd856bf, 0x6750a2, 0xc247ac],
    rightCars: [0x03b3c3, 0x0e5ea5, 0x324555],
    sticks: 0x03b3c3
  }
};

interface HyperspeedProps {
  effectOptions?: Record<string, unknown>;
  className?: string;
}

const Hyperspeed = ({ effectOptions = {}, className = 'w-full h-full' }: HyperspeedProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<{ dispose: () => void } | null>(null);

  const options = useMemo(() => ({
    ...DEFAULT_EFFECT_OPTIONS,
    ...effectOptions,
    colors: { ...DEFAULT_EFFECT_OPTIONS.colors, ...(effectOptions?.colors as object) }
  }), [effectOptions]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (appRef.current) {
      appRef.current.dispose();
      while (container.firstChild) container.removeChild(container.firstChild);
    }

    const turbulentUniforms = {
      uFreq: { value: new THREE.Vector4(4, 8, 8, 1) },
      uAmp: { value: new THREE.Vector4(25, 5, 10, 10) }
    };
    const mountainUniforms = {
      uFreq: { value: new THREE.Vector3(3, 6, 10) },
      uAmp: { value: new THREE.Vector3(30, 30, 20) }
    };
    const xyUniforms = {
      uFreq: { value: new THREE.Vector2(5, 2) },
      uAmp: { value: new THREE.Vector2(25, 15) }
    };
    const LongRaceUniforms = {
      uFreq: { value: new THREE.Vector2(2, 3) },
      uAmp: { value: new THREE.Vector2(35, 10) }
    };
    const deepUniforms = {
      uFreq: { value: new THREE.Vector2(4, 8) },
      uAmp: { value: new THREE.Vector2(10, 20) },
      uPowY: { value: new THREE.Vector2(20, 2) }
    };

    const nsin = (val: number) => Math.sin(val) * 0.5 + 0.5;

    const distortions: Record<string, { uniforms: object; getDistortion: string; getJS?: (p: number, t: number) => THREE.Vector3 }> = {
      turbulentDistortion: {
        uniforms: turbulentUniforms,
        getDistortion: `
          uniform vec4 uFreq;
          uniform vec4 uAmp;
          float nsin(float val){ return sin(val) * 0.5 + 0.5; }
          #define PI 3.14159265358979
          float getDistortionX(float progress){
            return (cos(PI * progress * uFreq.r + uTime) * uAmp.r + pow(cos(PI * progress * uFreq.g + uTime * (uFreq.g / uFreq.r)), 2.) * uAmp.g);
          }
          float getDistortionY(float progress){
            return (-nsin(PI * progress * uFreq.b + uTime) * uAmp.b - pow(nsin(PI * progress * uFreq.a + uTime / (uFreq.b / uFreq.a)), 5.) * uAmp.a);
          }
          vec3 getDistortion(float progress){
            return vec3(getDistortionX(progress) - getDistortionX(0.0125), getDistortionY(progress) - getDistortionY(0.0125), 0.);
          }
        `,
        getJS: (progress: number, time: number) => {
          const uFreq = turbulentUniforms.uFreq.value;
          const uAmp = turbulentUniforms.uAmp.value;
          const getX = (p: number) =>
            Math.cos(Math.PI * p * uFreq.x + time) * uAmp.x +
            Math.pow(Math.cos(Math.PI * p * uFreq.y + time * (uFreq.y / uFreq.x)), 2) * uAmp.y;
          const getY = (p: number) =>
            -nsin(Math.PI * p * uFreq.z + time) * uAmp.z -
            Math.pow(nsin(Math.PI * p * uFreq.w + time / (uFreq.z / uFreq.w)), 5) * uAmp.w;
          const d = new THREE.Vector3(getX(progress) - getX(progress + 0.007), getY(progress) - getY(progress + 0.007), 0);
          return d.multiply(new THREE.Vector3(-2, -5, 0)).add(new THREE.Vector3(0, 0, -10));
        }
      },
      mountainDistortion: {
        uniforms: mountainUniforms,
        getDistortion: `
          uniform vec3 uAmp;
          uniform vec3 uFreq;
          #define PI 3.14159265358979
          float nsin(float val){ return sin(val) * 0.5 + 0.5; }
          vec3 getDistortion(float progress){
            float m = 0.02;
            return vec3(
              cos(progress * PI * uFreq.x + uTime) * uAmp.x - cos(m * PI * uFreq.x + uTime) * uAmp.x,
              nsin(progress * PI * uFreq.y + uTime) * uAmp.y - nsin(m * PI * uFreq.y + uTime) * uAmp.y,
              nsin(progress * PI * uFreq.z + uTime) * uAmp.z - nsin(m * PI * uFreq.z + uTime) * uAmp.z
            );
          }
        `,
        getJS: (progress: number, time: number) => {
          const m = 0.02;
          const uFreq = mountainUniforms.uFreq.value;
          const uAmp = mountainUniforms.uAmp.value;
          const d = new THREE.Vector3(
            Math.cos(progress * Math.PI * uFreq.x + time) * uAmp.x - Math.cos(m * Math.PI * uFreq.x + time) * uAmp.x,
            nsin(progress * Math.PI * uFreq.y + time) * uAmp.y - nsin(m * Math.PI * uFreq.y + time) * uAmp.y,
            nsin(progress * Math.PI * uFreq.z + time) * uAmp.z - nsin(m * Math.PI * uFreq.z + time) * uAmp.z
          );
          return d.multiply(new THREE.Vector3(2, 2, 2)).add(new THREE.Vector3(0, 0, -5));
        }
      },
      xyDistortion: {
        uniforms: xyUniforms,
        getDistortion: `
          uniform vec2 uFreq;
          uniform vec2 uAmp;
          #define PI 3.14159265358979
          vec3 getDistortion(float progress){
            float m = 0.02;
            return vec3(
              cos(progress * PI * uFreq.x + uTime) * uAmp.x - cos(m * PI * uFreq.x + uTime) * uAmp.x,
              sin(progress * PI * uFreq.y + PI/2. + uTime) * uAmp.y - sin(m * PI * uFreq.y + PI/2. + uTime) * uAmp.y,
              0.
            );
          }
        `,
        getJS: (progress: number, time: number) => {
          const m = 0.02;
          const uFreq = xyUniforms.uFreq.value;
          const uAmp = xyUniforms.uAmp.value;
          const d = new THREE.Vector3(
            Math.cos(progress * Math.PI * uFreq.x + time) * uAmp.x - Math.cos(m * Math.PI * uFreq.x + time) * uAmp.x,
            Math.sin(progress * Math.PI * uFreq.y + time + Math.PI / 2) * uAmp.y - Math.sin(m * Math.PI * uFreq.y + time + Math.PI / 2) * uAmp.y,
            0
          );
          return d.multiply(new THREE.Vector3(2, 0.4, 1)).add(new THREE.Vector3(0, 0, -3));
        }
      },
      LongRaceDistortion: {
        uniforms: LongRaceUniforms,
        getDistortion: `
          uniform vec2 uFreq;
          uniform vec2 uAmp;
          #define PI 3.14159265358979
          vec3 getDistortion(float progress){
            float cam = 0.0125;
            return vec3(
              sin(progress * PI * uFreq.x + uTime) * uAmp.x - sin(cam * PI * uFreq.x + uTime) * uAmp.x,
              sin(progress * PI * uFreq.y + uTime) * uAmp.y - sin(cam * PI * uFreq.y + uTime) * uAmp.y,
              0.
            );
          }
        `,
        getJS: (progress: number, time: number) => {
          const cam = 0.0125;
          const uFreq = LongRaceUniforms.uFreq.value;
          const uAmp = LongRaceUniforms.uAmp.value;
          const d = new THREE.Vector3(
            Math.sin(progress * Math.PI * uFreq.x + time) * uAmp.x - Math.sin(cam * Math.PI * uFreq.x + time) * uAmp.x,
            Math.sin(progress * Math.PI * uFreq.y + time) * uAmp.y - Math.sin(cam * Math.PI * uFreq.y + time) * uAmp.y,
            0
          );
          return d.multiply(new THREE.Vector3(1, 1, 0)).add(new THREE.Vector3(0, 0, -5));
        }
      },
      deepDistortion: {
        uniforms: deepUniforms,
        getDistortion: `
          uniform vec2 uFreq;
          uniform vec2 uAmp;
          uniform vec2 uPowY;
          #define PI 3.14159265358979
          float getDistortionX(float progress){
            return sin(progress * PI * uFreq.x + uTime) * uAmp.x;
          }
          float getDistortionY(float progress){
            return pow(abs(progress * uPowY.x), uPowY.y) + sin(progress * PI * uFreq.y + uTime) * uAmp.y;
          }
          vec3 getDistortion(float progress){
            return vec3(getDistortionX(progress) - getDistortionX(0.02), getDistortionY(progress) - getDistortionY(0.02), 0.);
          }
        `,
        getJS: (progress: number, time: number) => {
          const uFreq = deepUniforms.uFreq.value;
          const uAmp = deepUniforms.uAmp.value;
          const uPowY = deepUniforms.uPowY.value;
          const getX = (p: number) => Math.sin(p * Math.PI * uFreq.x + time) * uAmp.x;
          const getY = (p: number) => Math.pow(p * uPowY.x, uPowY.y) + Math.sin(p * Math.PI * uFreq.y + time) * uAmp.y;
          const d = new THREE.Vector3(getX(progress) - getX(progress + 0.01), getY(progress) - getY(progress + 0.01), 0);
          return d.multiply(new THREE.Vector3(-2, -4, 0)).add(new THREE.Vector3(0, 0, -10));
        }
      }
    };

    const distortionKey = (options.distortion as string) || 'turbulentDistortion';
    const resolvedOptions = {
      ...options,
      distortion: distortions[distortionKey] || distortions.turbulentDistortion
    };

    const random = (base: number | number[]) => {
      if (Array.isArray(base)) return Math.random() * (base[1] - base[0]) + base[0];
      return Math.random() * base;
    };
    const pickRandom = (arr: number[] | number) => {
      if (Array.isArray(arr)) return arr[Math.floor(Math.random() * arr.length)];
      return arr;
    };
    const lerp = (current: number, target: number, speed = 0.1, limit = 0.001) => {
      let change = (target - current) * speed;
      if (Math.abs(change) < limit) change = target - current;
      return change;
    };

    const carLightsFragment = `
      #define USE_FOG;
      ${THREE.ShaderChunk['fog_pars_fragment']}
      varying vec3 vColor;
      varying vec2 vUv;
      uniform vec2 uFade;
      void main() {
        vec3 color = vec3(vColor);
        float alpha = smoothstep(uFade.x, uFade.y, vUv.x);
        gl_FragColor = vec4(color, alpha);
        if (gl_FragColor.a < 0.0001) discard;
        ${THREE.ShaderChunk['fog_fragment']}
      }
    `;
    const carLightsVertex = `
      #define USE_FOG;
      ${THREE.ShaderChunk['fog_pars_vertex']}
      attribute vec3 aOffset;
      attribute vec3 aMetrics;
      attribute vec3 aColor;
      uniform float uTravelLength;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vColor;
      #include <getDistortion_vertex>
      void main() {
        vec3 transformed = position.xyz;
        float radius = aMetrics.r;
        float myLength = aMetrics.g;
        float speed = aMetrics.b;
        transformed.xy *= radius;
        transformed.z *= myLength;
        transformed.z += myLength - mod(uTime * speed + aOffset.z, uTravelLength);
        transformed.xy += aOffset.xy;
        float progress = abs(transformed.z / uTravelLength);
        transformed.xyz += getDistortion(progress);
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        gl_Position = projectionMatrix * mvPosition;
        vUv = uv;
        vColor = aColor;
        ${THREE.ShaderChunk['fog_vertex']}
      }
    `;
    const sideSticksVertex = `
      #define USE_FOG;
      ${THREE.ShaderChunk['fog_pars_vertex']}
      attribute float aOffset;
      attribute vec3 aColor;
      attribute vec2 aMetrics;
      uniform float uTravelLength;
      uniform float uTime;
      varying vec3 vColor;
      mat4 rotationY(float angle) {
        return mat4(cos(angle),0,sin(angle),0, 0,1.0,0,0, -sin(angle),0,cos(angle),0, 0,0,0,1);
      }
      #include <getDistortion_vertex>
      void main(){
        vec3 transformed = position.xyz;
        float width = aMetrics.x;
        float height = aMetrics.y;
        transformed.xy *= vec2(width, height);
        float time = mod(uTime * 60. * 2. + aOffset, uTravelLength);
        transformed = (rotationY(3.14/2.) * vec4(transformed,1.)).xyz;
        transformed.z += - uTravelLength + time;
        float progress = abs(transformed.z / uTravelLength);
        transformed.xyz += getDistortion(progress);
        transformed.y += height / 2.;
        transformed.x += -width / 2.;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        gl_Position = projectionMatrix * mvPosition;
        vColor = aColor;
        ${THREE.ShaderChunk['fog_vertex']}
      }
    `;
    const sideSticksFragment = `
      #define USE_FOG;
      ${THREE.ShaderChunk['fog_pars_fragment']}
      varying vec3 vColor;
      void main(){
        gl_FragColor = vec4(vColor,1.);
        ${THREE.ShaderChunk['fog_fragment']}
      }
    `;
    const roadBaseFragment = `
      #define USE_FOG;
      varying vec2 vUv;
      uniform vec3 uColor;
      uniform float uTime;
      #include <roadMarkings_vars>
      ${THREE.ShaderChunk['fog_pars_fragment']}
      void main() {
        vec2 uv = vUv;
        vec3 color = vec3(uColor);
        #include <roadMarkings_fragment>
        gl_FragColor = vec4(color, 1.);
        ${THREE.ShaderChunk['fog_fragment']}
      }
    `;
    const roadMarkings_vars = `
      uniform float uLanes;
      uniform vec3 uBrokenLinesColor;
      uniform vec3 uShoulderLinesColor;
      uniform float uShoulderLinesWidthPercentage;
      uniform float uBrokenLinesWidthPercentage;
      uniform float uBrokenLinesLengthPercentage;
      highp float random(vec2 co) {
        highp float a = 12.9898, b = 78.233, c = 43758.5453;
        highp float dt = dot(co.xy, vec2(a, b));
        return fract(sin(mod(dt, 3.14)) * c);
      }
    `;
    const roadMarkings_fragment = `
      uv.y = mod(uv.y + uTime * 0.05, 1.);
      float laneWidth = 1.0 / uLanes;
      float brokenLineWidth = laneWidth * uBrokenLinesWidthPercentage;
      float laneEmptySpace = 1. - uBrokenLinesLengthPercentage;
      float brokenLines = step(1.0 - brokenLineWidth, fract(uv.x * 2.0)) * step(laneEmptySpace, fract(uv.y * 10.0));
      float sideLines = step(1.0 - brokenLineWidth, fract((uv.x - laneWidth * (uLanes - 1.0)) * 2.0)) + step(brokenLineWidth, uv.x);
      brokenLines = mix(brokenLines, sideLines, uv.x);
    `;
    const roadFragment = roadBaseFragment
      .replace('#include <roadMarkings_fragment>', roadMarkings_fragment)
      .replace('#include <roadMarkings_vars>', roadMarkings_vars);
    const islandFragment = roadBaseFragment.replace('#include <roadMarkings_fragment>', '').replace('#include <roadMarkings_vars>', '');
    const roadVertex = `
      #define USE_FOG;
      uniform float uTime;
      ${THREE.ShaderChunk['fog_pars_vertex']}
      uniform float uTravelLength;
      varying vec2 vUv;
      #include <getDistortion_vertex>
      void main() {
        vec3 transformed = position.xyz;
        vec3 distortion = getDistortion((transformed.y + uTravelLength / 2.) / uTravelLength);
        transformed.x += distortion.x;
        transformed.z += distortion.y;
        transformed.y += -1. * distortion.z;
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        gl_Position = projectionMatrix * mvPosition;
        vUv = uv;
        ${THREE.ShaderChunk['fog_vertex']}
      }
    `;

    class CarLights {
      webgl: App;
      options: typeof resolvedOptions;
      colors: number[] | THREE.Color;
      speed: number[];
      fade: number[];
      mesh!: THREE.Mesh;
      constructor(webgl: App, opts: typeof resolvedOptions, colors: number[] | number, speed: number[], fade: number[]) {
        this.webgl = webgl;
        this.options = opts;
        this.colors = colors as number[];
        this.speed = speed;
        this.fade = fade;
      }
      init() {
        const opts = this.options;
        const curve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1));
        const geometry = new THREE.TubeGeometry(curve, 40, 1, 8, false);
        const instanced = new THREE.InstancedBufferGeometry().copy(geometry);
        instanced.instanceCount = opts.lightPairsPerRoadWay * 2;
        const laneWidth = opts.roadWidth / opts.lanesPerRoad;
        const aOffset: number[] = [];
        const aMetrics: number[] = [];
        const aColor: number[] = [];
        let colors = Array.isArray(this.colors) ? this.colors.map((c: number) => new THREE.Color(c)) : [new THREE.Color(this.colors as number)];
        for (let i = 0; i < opts.lightPairsPerRoadWay; i++) {
          const radius = random(opts.carLightsRadius);
          const length = random(opts.carLightsLength);
          const speed = random(this.speed);
          const carLane = i % opts.lanesPerRoad;
          let laneX = carLane * laneWidth - opts.roadWidth / 2 + laneWidth / 2;
          const carWidth = random(opts.carWidthPercentage) * laneWidth;
          const carShiftX = random(opts.carShiftX) * laneWidth;
          laneX += carShiftX;
          const offsetY = random(opts.carFloorSeparation) + radius * 1.3;
          const offsetZ = -random(opts.length);
          aOffset.push(laneX - carWidth / 2, offsetY, offsetZ, laneX + carWidth / 2, offsetY, offsetZ);
          aMetrics.push(radius, length, speed, radius, length, speed);
          const color = pickRandom(colors as THREE.Color[]);
          aColor.push(color.r, color.g, color.b, color.r, color.g, color.b);
        }
        instanced.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(aOffset), 3, false));
        instanced.setAttribute('aMetrics', new THREE.InstancedBufferAttribute(new Float32Array(aMetrics), 3, false));
        instanced.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(aColor), 3, false));
        const material = new THREE.ShaderMaterial({
          fragmentShader: carLightsFragment,
          vertexShader: carLightsVertex,
          transparent: true,
          uniforms: Object.assign(
            { uTime: { value: 0 }, uTravelLength: { value: opts.length }, uFade: { value: new THREE.Vector2(this.fade[0], this.fade[1]) } },
            (this.webgl as any).fogUniforms,
            (resolvedOptions.distortion as any).uniforms
          )
        });
        material.onBeforeCompile = (shader: THREE.Shader) => {
          shader.vertexShader = shader.vertexShader.replace('#include <getDistortion_vertex>', (resolvedOptions.distortion as any).getDistortion);
        };
        const mesh = new THREE.Mesh(instanced, material);
        mesh.frustumCulled = false;
        this.webgl.scene.add(mesh);
        this.mesh = mesh;
      }
      update(time: number) {
        this.mesh.material.uniforms.uTime.value = time;
      }
    }

    class LightsSticks {
      webgl: App;
      options: typeof resolvedOptions;
      mesh!: THREE.Mesh;
      constructor(webgl: App, opts: typeof resolvedOptions) {
        this.webgl = webgl;
        this.options = opts;
      }
      init() {
        const opts = this.options;
        const geometry = new THREE.PlaneGeometry(1, 1);
        const instanced = new THREE.InstancedBufferGeometry().copy(geometry);
        instanced.instanceCount = opts.totalSideLightSticks;
        const stickoffset = opts.length / (opts.totalSideLightSticks - 1);
        const aOffset: number[] = [];
        const aColor: number[] = [];
        const aMetrics: number[] = [];
        const colors = Array.isArray(opts.colors.sticks) ? opts.colors.sticks.map((c: number) => new THREE.Color(c)) : [new THREE.Color(opts.colors.sticks)];
        for (let i = 0; i < opts.totalSideLightSticks; i++) {
          aOffset.push((i - 1) * stickoffset * 2 + stickoffset * Math.random());
          const color = pickRandom(colors);
          aColor.push(color.r, color.g, color.b);
          aMetrics.push(random(opts.lightStickWidth), random(opts.lightStickHeight));
        }
        instanced.setAttribute('aOffset', new THREE.InstancedBufferAttribute(new Float32Array(aOffset), 1, false));
        instanced.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(aColor), 3, false));
        instanced.setAttribute('aMetrics', new THREE.InstancedBufferAttribute(new Float32Array(aMetrics), 2, false));
        const material = new THREE.ShaderMaterial({
          fragmentShader: sideSticksFragment,
          vertexShader: sideSticksVertex,
          side: THREE.DoubleSide,
          uniforms: Object.assign(
            { uTravelLength: { value: opts.length }, uTime: { value: 0 } },
            (this.webgl as any).fogUniforms,
            (resolvedOptions.distortion as any).uniforms
          )
        });
        material.onBeforeCompile = (shader: THREE.Shader) => {
          shader.vertexShader = shader.vertexShader.replace('#include <getDistortion_vertex>', (resolvedOptions.distortion as any).getDistortion);
        };
        const mesh = new THREE.Mesh(instanced, material);
        mesh.frustumCulled = false;
        this.webgl.scene.add(mesh);
        this.mesh = mesh;
      }
      update(time: number) {
        this.mesh.material.uniforms.uTime.value = time;
      }
    }

    class Road {
      webgl: App;
      options: typeof resolvedOptions;
      uTime = { value: 0 };
      leftRoadWay!: THREE.Mesh;
      rightRoadWay!: THREE.Mesh;
      island!: THREE.Mesh;
      constructor(webgl: App, opts: typeof resolvedOptions) {
        this.webgl = webgl;
        this.options = opts;
      }
      createPlane(side: number, _width: number, isRoad: boolean) {
        const opts = this.options;
        const geometry = new THREE.PlaneGeometry(
          isRoad ? opts.roadWidth : opts.islandWidth,
          opts.length,
          20,
          100
        );
        let uniforms: Record<string, THREE.IUniform> = {
          uTravelLength: { value: opts.length },
          uColor: { value: new THREE.Color(isRoad ? opts.colors.roadColor : opts.colors.islandColor) },
          uTime: this.uTime
        };
        if (isRoad) {
          uniforms = Object.assign(uniforms, {
            uLanes: { value: opts.lanesPerRoad },
            uBrokenLinesColor: { value: new THREE.Color(opts.colors.brokenLines) },
            uShoulderLinesColor: { value: new THREE.Color(opts.colors.shoulderLines) },
            uShoulderLinesWidthPercentage: { value: opts.shoulderLinesWidthPercentage },
            uBrokenLinesLengthPercentage: { value: opts.brokenLinesLengthPercentage },
            uBrokenLinesWidthPercentage: { value: opts.brokenLinesWidthPercentage }
          });
        }
        const material = new THREE.ShaderMaterial({
          fragmentShader: isRoad ? roadFragment : islandFragment,
          vertexShader: roadVertex,
          side: THREE.DoubleSide,
          uniforms: Object.assign(uniforms, (this.webgl as any).fogUniforms, (resolvedOptions.distortion as any).uniforms)
        });
        material.onBeforeCompile = (shader: THREE.Shader) => {
          shader.vertexShader = shader.vertexShader.replace('#include <getDistortion_vertex>', (resolvedOptions.distortion as any).getDistortion);
        };
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.z = -opts.length / 2;
        mesh.position.x += (opts.islandWidth / 2 + opts.roadWidth / 2) * side;
        this.webgl.scene.add(mesh);
        return mesh;
      }
      init() {
        this.leftRoadWay = this.createPlane(-1, this.options.roadWidth, true);
        this.rightRoadWay = this.createPlane(1, this.options.roadWidth, true);
        this.island = this.createPlane(0, this.options.islandWidth, false);
      }
      update(time: number) {
        this.uTime.value = time;
      }
    }

    class App {
      container: HTMLDivElement;
      options: typeof resolvedOptions;
      renderer: THREE.WebGLRenderer;
      composer: EffectComposer;
      camera: THREE.PerspectiveCamera;
      scene: THREE.Scene;
      clock: THREE.Clock;
      fogUniforms: { fogColor: THREE.IUniform; fogNear: THREE.IUniform; fogFar: THREE.IUniform };
      road: Road;
      leftCarLights: CarLights;
      rightCarLights: CarLights;
      leftSticks: LightsSticks;
      fovTarget: number;
      speedUpTarget: number;
      speedUp: number;
      timeOffset: number;
      disposed = false;
      renderPass!: RenderPass;

      constructor(cont: HTMLDivElement, opts: typeof resolvedOptions) {
        this.container = cont;
        this.options = opts;
        this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
        this.renderer.setClearColor(opts.colors.background, 1);
        this.renderer.setSize(cont.offsetWidth, cont.offsetHeight, false);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.composer = new EffectComposer(this.renderer);
        const canvas = this.renderer.domElement;
        canvas.style.display = 'block';
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        cont.appendChild(canvas);

        const aspect = cont.offsetHeight > 0 ? cont.offsetWidth / cont.offsetHeight : 16 / 9;
        this.camera = new THREE.PerspectiveCamera(opts.fov, aspect, 0.1, 10000);
        this.camera.position.set(0, 6, 0);
        this.camera.lookAt(0, 0, -400);
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(opts.colors.background);
        const fog = new THREE.Fog(opts.colors.background, opts.length * 0.2, opts.length * 500);
        this.scene.fog = fog;
        this.fogUniforms = { fogColor: { value: fog.color }, fogNear: { value: fog.near }, fogFar: { value: fog.far } };
        this.clock = new THREE.Clock();
        this.road = new Road(this, opts);
        this.leftCarLights = new CarLights(this, opts, opts.colors.leftCars, opts.movingAwaySpeed, [0, 1 - opts.carLightsFade]);
        this.rightCarLights = new CarLights(this, opts, opts.colors.rightCars, opts.movingCloserSpeed, [1, 0 + opts.carLightsFade]);
        this.leftSticks = new LightsSticks(this, opts);
        this.fovTarget = opts.fov;
        this.speedUpTarget = 0;
        this.speedUp = 0;
        this.timeOffset = 0;
      }

      initPasses() {
        this.renderPass = new RenderPass(this.scene, this.camera);
        const bloomPass = new EffectPass(this.camera, new BloomEffect({ luminanceThreshold: 0.2, luminanceSmoothing: 0, resolutionScale: 1 }));
        const smaaPass = new EffectPass(this.camera, new SMAAEffect({ preset: SMAAPreset.MEDIUM, searchImage: SMAAEffect.searchImageDataURL, areaImage: SMAAEffect.areaImageDataURL }));
        this.renderPass.renderToScreen = false;
        bloomPass.renderToScreen = false;
        smaaPass.renderToScreen = true;
        this.composer.addPass(this.renderPass);
        this.composer.addPass(bloomPass);
        this.composer.addPass(smaaPass);
      }

      loadAssets() {
        return new Promise<void>((resolve) => {
          const manager = new THREE.LoadingManager(resolve);
          const searchImage = new Image();
          const areaImage = new Image();
          manager.itemStart('smaa-search');
          manager.itemStart('smaa-area');
          searchImage.onload = () => { manager.itemEnd('smaa-search'); };
          areaImage.onload = () => { manager.itemEnd('smaa-area'); };
          searchImage.src = SMAAEffect.searchImageDataURL;
          areaImage.src = SMAAEffect.areaImageDataURL;
        });
      }

      init() {
        this.initPasses();
        const opts = this.options;
        this.road.init();
        this.leftCarLights.init();
        this.leftCarLights.mesh.position.setX(-opts.roadWidth / 2 - opts.islandWidth / 2);
        this.rightCarLights.init();
        this.rightCarLights.mesh.position.setX(opts.roadWidth / 2 + opts.islandWidth / 2);
        this.leftSticks.init();
        this.leftSticks.mesh.position.setX(-(opts.roadWidth + opts.islandWidth / 2));

        const onMouseDown = () => {
          this.fovTarget = opts.fovSpeedUp;
          this.speedUpTarget = opts.speedUp;
        };
        const onMouseUp = () => {
          this.fovTarget = opts.fov;
          this.speedUpTarget = 0;
        };
        this.container.addEventListener('mousedown', onMouseDown);
        this.container.addEventListener('mouseup', onMouseUp);
        this.container.addEventListener('mouseout', onMouseUp);
        this.container.addEventListener('touchstart', onMouseDown, { passive: true });
        this.container.addEventListener('touchend', onMouseUp, { passive: true });
        this.container.addEventListener('contextmenu', (e) => e.preventDefault());

        const tick = () => {
          if (this.disposed) return;
          const w = this.container.offsetWidth;
          const h = this.container.offsetHeight;
          const needResize = w > 0 && h > 0 && (this.renderer.domElement.width !== w * Math.min(window.devicePixelRatio, 2) || this.renderer.domElement.height !== h * Math.min(window.devicePixelRatio, 2));
          if (needResize) {
            this.renderer.setSize(w, h, false);
            this.camera.aspect = w / h;
            this.camera.updateProjectionMatrix();
            this.composer.setSize(w, h, false);
          }
          const delta = this.clock.getDelta();
          const lerpPct = Math.exp(-(-60 * Math.log2(1 - 0.1)) * delta);
          this.speedUp += lerp(this.speedUp, this.speedUpTarget, lerpPct, 0.00001);
          this.timeOffset += this.speedUp * delta;
          const time = this.clock.elapsedTime + this.timeOffset;
          this.rightCarLights.update(time);
          this.leftCarLights.update(time);
          this.leftSticks.update(time);
          this.road.update(time);
          this.camera.fov += lerp(this.camera.fov, this.fovTarget, lerpPct, 0.0001) * delta * 6;
          this.camera.updateProjectionMatrix();
          this.composer.render(delta);
          requestAnimationFrame(tick);
        };
        tick();
      }

      dispose() {
        this.disposed = true;
        this.renderer?.dispose();
        this.composer?.dispose();
        this.scene?.clear();
        if (this.container?.firstChild) this.container.removeChild(this.renderer.domElement);
      }
    }

    const myApp = new App(container, resolvedOptions);
    appRef.current = myApp;
    myApp.loadAssets().then(() => myApp.init());

    return () => {
      if (appRef.current) {
        appRef.current.dispose();
        appRef.current = null;
      }
    };
  }, [options]);

  return <div ref={containerRef} className={className} />;
};

export default Hyperspeed;
