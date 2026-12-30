/** The surface consists of rings around the point below the camera, and each ring of so many pieces. */
export const RINGS = 110;
export const SECTORS = 512;

export const EARTH_RADIUS = 6_371_000;
/** A wave of the sea is about this long on the screen, in pixels, however close the globe is. */
const WAVE = 15;

/** Where a place is on the maps, and how the shades there turn back into metres. scripts/pack-earth.mjs made them. */
const READING = `
const float PI = 3.141592653589793;
const float METRE = 1.0 / ${EARTH_RADIUS}.0;

vec2 onMap(vec3 place) {
  return vec2(atan(place.x, place.z) / (2.0 * PI) + 0.5, 0.5 - asin(clamp(place.y, -1.0, 1.0)) / PI);
}

float height(float shade) {
  return shade * shade * 9000.0;
}

float depth(float shade) {
  return shade * shade * 11000.0;
}
`;

export const VERTEX = `#version 300 es
precision highp float;
uniform mat4 matrix;
uniform vec3 camera;
uniform vec3 east;
uniform vec3 north;
uniform float edge;
uniform float exaggeration;
uniform bool glowing;
uniform sampler2D heights;
out vec3 place;
out vec3 raised;
${READING}

void main() {
  if (glowing) {
    // One triangle, large enough to cover the whole picture.
    gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1);
    return;
  }
  // From the outside in, so that whatever is closer to the camera covers what lies behind it.
  float ring = float(${RINGS} - gl_InstanceID - gl_VertexID % 2) / ${RINGS}.0;
  float around = float(gl_VertexID / 2) / ${SECTORS}.0 * 2.0 * PI;
  float away = ring * edge;
  place = cos(away) * camera + sin(away) * (cos(around) * east + sin(around) * north);
  // As much detail as the rings can show.
  float level = max(log2(edge / ${RINGS}.0 * float(textureSize(heights, 0).x) / (2.0 * PI)), 0.0);
  raised = place * (1.0 + height(textureLod(heights, onMap(place), level).r) * exaggeration * METRE);
  gl_Position = matrix * vec4(raised, 1);
  gl_Position.z = 0.0;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform bool glowing;
uniform vec2 middle;
uniform float radius;
uniform float size;
uniform float density;
uniform float exaggeration;
uniform vec3 eye;
uniform vec3 sun;
uniform vec3 aside;
uniform float seconds;
uniform float sharpness;
uniform sampler2D land;
uniform sampler2D relief;
uniform sampler2D finerRelief;
uniform sampler2D heights;
uniform sampler3D waves;
in vec3 place;
in vec3 raised;
out vec4 colour;
${READING}

vec3 shown(vec3 light) {
  // Bends bright light over instead of cutting it off, and writes it the way a screen reads it.
  light = light / (1.0 + 0.62 * light);
  // A little noise, or else the dark parts would show steps.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  return pow(light, vec3(1.0 / 2.2)) + grain / 255.0;
}

/** The slopes in red and blue, and the distance from the coast in green. */
vec3 reliefAt(vec2 at, vec2 stepX, vec2 stepY) {
  vec3 coarse = sharpness < 1.0 ? textureGrad(relief, at, stepX, stepY).rgb : vec3(0);
  return sharpness > 0.0 ? mix(coarse, textureGrad(finerRelief, at, stepX, stepY).rgb, sharpness) : coarse;
}

/** How much more or less light than level ground a slope gets. All are lit from the same side, so that none looks flat. */
float relieved(vec2 shades, vec3 up, vec3 lamp) {
  vec2 slope = shades * 2.0 - 1.0;
  slope *= abs(slope) * 0.2 * exaggeration;
  // No slope is so steep that it turns black.
  slope /= sqrt(1.0 + 0.35 * dot(slope, slope));
  vec3 eastwards = normalize(vec3(up.z, 1e-6, -up.x));
  vec3 northwards = cross(up, eastwards);
  float lit = dot(normalize(up - slope.x * eastwards - slope.y * northwards), lamp) / dot(up, lamp);
  return max(0.82 * lit + 0.18, 0.12);
}

/** How steep the waves are. Two layers drift across each other, and look equally large however close the globe is. */
vec3 swell(vec3 up) {
  float closeness = log2(size / (density * ${WAVE}.0 * 4.0));
  float coarse = exp2(floor(closeness));
  vec3 drift = vec3(0.031, 0.019, -0.024) * seconds;
  vec3 larger = texture(waves, up * coarse + drift).xyz + texture(waves, up.yzx * coarse * 1.37 - drift).xyz;
  vec3 smaller = texture(waves, up * coarse * 2.0 + drift).xyz + texture(waves, up.yzx * coarse * 2.74 - drift).xyz;
  vec3 slope = mix(larger, smaller, fract(closeness)) - 1.0;
  return slope - up * dot(slope, up);
}

void main() {
  if (glowing) {
    // The air around the globe, brightest where the light comes from.
    vec2 at = gl_FragCoord.xy - middle;
    float far = length(at) / radius - 1.0;
    float lit = 0.5 + 0.5 * dot(normalize(at), normalize(vec2(-0.7, 0.72)));
    float strength = far < -0.02 ? 0.0 : exp(-max(far, 0.0) * 60.0) * 0.24 * lit * lit;
    // Light without any opacity would be enough for Chrome, but to Safari such a pixel is empty.
    colour = vec4(vec3(0.36, 0.6, 0.95) * strength, strength);
    return;
  }

  vec3 up = normalize(place);
  vec3 toEye = normalize(eye - raised);
  float facing = max(dot(up, toEye), 0.0);
  float sunlight = smoothstep(-0.4, 0.95, dot(up, sun));
  vec3 lamp = normalize(normalize(aside - up * dot(aside, up)) * 1.2 + up);

  vec2 at = onMap(up);
  vec2 stepX = dFdx(at);
  vec2 stepY = dFdy(at);
  // From one edge of the map to the other it is only a small step on the globe.
  stepX.x -= round(stepX.x);
  stepY.x -= round(stepY.x);

  vec3 found = reliefAt(at, stepX, stepY);
  float shore = found.g * 2.0 - 1.0;
  float isLand = clamp(shore / max(fwidth(shore), 1e-5) + 0.5, 0.0, 1.0);
  vec3 light = vec3(0);

  if (isLand > 0.0) {
    vec3 ground = textureGrad(land, at, stepX, stepY).rgb;
    light = ground * (0.05 + 1.85 * sunlight * relieved(found.rb, up, lamp));
  }

  if (isLand < 1.0) {
    // The bottom lies below the surface, so from the side it is seen a little further away.
    vec3 slant = (toEye - up * facing) / max(facing, 0.3);
    float sunk = depth(textureGrad(heights, at, stepX, stepY).g) * exaggeration * METRE;
    vec2 below = onMap(normalize(up - slant * sunk));
    // From 0 at the surface to 1 in the deepest trench. Every coast begins with a beach.
    float deep = textureGrad(heights, below, stepX, stepY).g * smoothstep(-0.25, 0.9, -shore);
    vec3 water = vec3(0.0035, 0.0145, 0.045);
    water += vec3(0.010, 0.072, 0.128) * exp(-deep * 5.5);
    water += vec3(0.040, 0.135, 0.095) * exp(-deep * 26.0);
    water *= mix(1.0, relieved(reliefAt(below, stepX, stepY).rb, up, lamp), 0.75);

    // Seen from far away the sea is smooth.
    float rough = mix(0.028, 0.17, smoothstep(400.0, 2500.0, size / density));
    vec3 surface = normalize(up - rough * swell(up));
    water *= 1.0 + 2.2 * (dot(surface, lamp) - dot(up, lamp));
    water *= 0.06 + 1.25 * sunlight;
    float gleam = max(dot(surface, normalize(sun + toEye)), 0.0);
    // A cool light, because a warm one turns brown on blue water.
    water += vec3(0.62, 0.82, 1.0) * (0.055 * pow(gleam, 260.0) + 0.04 * pow(gleam, 34.0));
    light = mix(water, light, isLand);
  }

  // Seen from the side there is more air in between.
  light += vec3(0.10, 0.21, 0.38) * pow(1.0 - facing, 4.0) * (0.05 + 0.8 * sunlight);
  colour = vec4(shown(light), 1);
}`;
