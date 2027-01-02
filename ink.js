// The drawn look of the whole game: clean colours, one shade with a sharp edge, and black lines round people and things.
// It changes the shader parts that every lit surface of three.js is made of, so new surfaces are drawn the same way by themselves.
import * as THREE from './three.module.min.js';
const C = THREE.ShaderChunk;

// the sun decides between light and shade, the light from behind gives a thin bright edge; nothing else is added up
const CALL = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const [other, dir] = C.lights_fragment_begin.split('DirectionalLight directionalLight;');
C.lights_fragment_begin = `
#define TK_INK
#ifndef TK_GLOSS
  #define TK_GLOSS 1.0
#endif
#ifndef TK_EDGE
  #define TK_EDGE 0.16
#endif
float tkSun = 1.0, tkBack = 0.0, tkGlint = 0.0, tkD = 1.0; vec3 tkAll = vec3(1.0);
` + other + 'DirectionalLight directionalLight;' + dir
  .replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); tkAll = directLight.color;')
  .replace(CALL, `{
    // people are lit as a cartoonist draws them: always from the upper left of the picture, wherever the camera stands
    #ifdef TK_KEY
      float d = dot( geometryNormal, normalize( TK_KEY ) ) - 0.06;
    #else
      float d = dot( geometryNormal, directLight.direction );
    #endif
    #if UNROLLED_LOOP_INDEX == 0
      float w = clamp( fwidth( d ), 0.012, 0.08 ); tkD = d; tkSun = smoothstep( -w, w, d - TK_EDGE ) * smoothstep( 0.42, 0.62, directLight.color.r / max( tkAll.r, 1e-4 ) );
      #ifdef TK_SHINE
        // a hard bright spot on what is smooth: helmets and protectors
        { float h = dot( geometryNormal, normalize( normalize( TK_KEY ) + vec3( 0.0, 0.0, 1.0 ) ) ), v = clamp( fwidth( h ), 0.002, 0.02 ); tkGlint = ( smoothstep( -v, v, h - TK_SHINE ) * 0.70 + smoothstep( -v, v, h - TK_SHINE + 0.035 ) * 0.14 ) * tkSun * TK_GLOSS; }
      #endif
      #ifdef TK_RIM
        // the light behind them on the right draws a thin bright edge, so that they stand out from the hall
        { float b = dot( geometryNormal, vec3( 0.80, 0.33, -0.50 ) ), v = clamp( fwidth( b ), 0.012, 0.10 ); tkBack = smoothstep( -v, v, b - 0.44 ) * TK_RIM; }
      #endif
    #endif
  }`);
C.lights_fragment_maps = ''; C.lights_fragment_end = '';
C.opaque_fragment = `
#ifdef TK_INK
  #ifndef TK_SHADE
    #define TK_SHADE vec3( 0.56, 0.55, 0.72 )
  #endif
  outgoingLight = diffuseColor.rgb * mix( TK_SHADE, vec3( 1.0 ), tkSun );
  // people also get a lighter step where the light meets them straight on, but not hair whose shine is drawn (TK_EVEN)
  #if defined( TK_KEY ) && !defined( TK_EVEN )
    outgoingLight = mix( outgoingLight, min( outgoingLight * 1.12 + 0.03, vec3( 1.0 ) ), smoothstep( 0.70, 0.74, tkD ) * 0.6 );
  #endif
  outgoingLight = mix( outgoingLight, outgoingLight * 1.05 + vec3( 0.20, 0.25, 0.36 ), tkBack );
  outgoingLight += totalEmissiveRadiance;
  #ifdef TK_SHINE
    outgoingLight = mix( outgoingLight, vec3( 1.0 ), tkGlint );
  #endif
#endif
` + C.opaque_fragment;

// HDR look: darks stay deep and lights shine, colours are fuller, but skin keeps its own. On a screen with the wide colours of a phone (P3) strong colours use all of them
export const WIDE = !!globalThis.matchMedia?.('(color-gamut: p3)').matches && 'drawingBufferColorSpace' in (globalThis.WebGL2RenderingContext?.prototype || {});
C.colorspace_fragment = `
{ vec3 c = gl_FragColor.rgb;
${WIDE ? `  { float a = max(c.r, max(c.g, c.b)), s = (a - min(c.r, min(c.g, c.b))) / max(a, 1e-4); s *= s; vec3 p = vec3(0.8225 * c.r + 0.1774 * c.g, 0.0332 * c.r + 0.9669 * c.g, 0.0171 * c.r + 0.0724 * c.g + 0.9108 * c.b); c = mix(p, c, s * s * 0.9); }
` : ''}  gl_FragColor.rgb = c; gl_FragColor = linearToOutputTexel( gl_FragColor ); c = clamp(gl_FragColor.rgb, 0.0, 1.0);
  const vec3 k = vec3(0.299, 0.587, 0.114); float a = max(c.r, max(c.g, c.b)), m = a - min(c.r, min(c.g, c.b)), l = dot(c, k), skin = min(1.0, 2.2 * max(0.0, c.r - c.b) * (1.0 - min(1.0, abs(2.2 * (c.g - c.b) / (m + 1e-3) - 1.0))));
  vec3 q = c + (c * c * (3.0 - 2.0 * c) - c) * 0.46 - 0.10 * c * c * (1.0 - c) + 0.05 * smoothstep(0.70, 1.0, l); float w = l + (l * l * (3.0 - 2.0 * l) - l) * 0.46 + 0.02, n = dot(q, k);
  gl_FragColor.rgb = clamp(mix(n + (q - n) * (1.0 + 0.28 * (1.0 - m)), c * w / max(l, 1e-3), skin), 0.0, 1.0); }
`;
// pictures on things are read a little finer, and edges in them stand out more
C.map_fragment = C.map_fragment.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, -0.5 )').replace('diffuseColor *= sampledDiffuseColor;', `
  #if defined( TK_HALL ) || defined( TK_FLOOR )
    sampledDiffuseColor.rgb = max( vec3( 0.0 ), sampledDiffuseColor.rgb + ( sampledDiffuseColor.rgb - texture2D( map, vMapUv, 2.0 ).rgb ) * 0.35 );
  #endif
  diffuseColor *= sampledDiffuseColor;`);

// the black line: the same shape once more from inside, a little thicker; as wide on the screen as a pen stroke, thinner far away and where `tkThin` says so
export const line = new THREE.MeshBasicMaterial({ color: '#16131c', side: THREE.BackSide }); line.name = 'line';
export const PEN = { value: .0022 };
line.onBeforeCompile = s => { s.uniforms.tkPen = PEN; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tkPen;\nattribute float tkThin;').replace('#include <project_vertex>', `#include <project_vertex>
  #ifndef USE_SKINNING
  vec3 transformedNormal = - normalMatrix * normal;
  #endif
  { float far = -mvPosition.z; mvPosition.xyz -= normalize(transformedNormal) * clamp(far * tkPen, 0.0012, 0.0085) * (1.0 - tkThin); gl_Position = projectionMatrix * mvPosition; }`); };
// the line round a head leaves out eyes, mouth and what lies inside, and is thin on the face: those are drawn in the picture of the face
export const plainFace = g => g.userData.outline ??= (() => { const U = g.attributes.uv, ix = g.index.array, on = [], hid = i => { const x = U.getX(i), y = 1 - U.getY(i); return x < .36 && y > .60 || Math.abs(x - .5) < .075 && y > .372 && y < .435 || Math.abs(Math.abs(x - .5) - .0708) < .044 && y > .258 && y < .306; }, thin = new Float32Array(U.count); for (let i = 0; i < U.count; i++) { const x = Math.abs(U.getX(i) - .5), y = 1 - U.getY(i); thin[i] = .72 * Math.max(0, Math.min(1, (.17 - x) / .05)) * Math.max(0, Math.min(1, (y - .19) / .04)) * Math.max(0, Math.min(1, (.47 - y) / .04)); } for (let i = 0; i < ix.length; i += 3) if (!(hid(ix[i]) && hid(ix[i + 1]) && hid(ix[i + 2]))) on.push(ix[i], ix[i + 1], ix[i + 2]); const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setAttribute('tkThin', new THREE.BufferAttribute(thin, 1)); o.setIndex(on); o.boundingSphere = g.boundingSphere; return o; })();
