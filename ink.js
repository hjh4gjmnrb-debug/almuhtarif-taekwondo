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
  // the big arenas (the ones with haze): light on the court, the stands further back stay dimmer
  #if defined( USE_FOG ) && !defined( TK_KEY )
    { float r = length( vTkAt.xz ); outgoingLight *= mix( 0.84, 1.10, smoothstep( 10.0, 3.5, r ) ) * mix( vec3( 1.0 ), vec3( 0.46, 0.51, 0.70 ), smoothstep( 13.0, 23.0, r ) ); }
  #endif
#endif
` + C.opaque_fragment;
C.fog_pars_vertex += '\n#ifdef USE_FOG\nvarying vec3 vTkAt;\n#endif\n'; C.fog_vertex += '\n#ifdef USE_FOG\nvTkAt = ( inverse( viewMatrix ) * mvPosition ).xyz;\n#endif\n'; C.fog_pars_fragment += '\n#ifdef USE_FOG\nvarying vec3 vTkAt;\n#endif\n';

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
