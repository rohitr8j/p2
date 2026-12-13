export const cardVertexShader = /* glsl */ `
  uniform float uRadius;
  uniform float uCurveAmount;
  uniform float uCurveStrength;
  uniform float uVelocity;
  uniform float uHover;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // 1. Pronounced smooth cylindrical wrap matching reference curvature (1 in spiral, 0 in list)
    float strength = max(uCurveStrength, 0.001);
    float effectiveRadius = max(uRadius / strength, 1.15);
    float angle = (pos.x / effectiveRadius) * uCurveAmount;

    float curvedX = sin(angle) * effectiveRadius;
    float curvedZ = (cos(angle) - 1.0) * effectiveRadius;

    pos.x = mix(pos.x, curvedX, uCurveAmount);
    pos.z += curvedZ * uCurveAmount;

    // 2. Dynamic velocity-driven bow & skew
    float clampedVel = clamp(uVelocity, -2.5, 2.5);
    pos.z += sin(uv.x * 3.14159265) * clampedVel * 0.30;
    pos.x += (uv.y - 0.5) * clampedVel * 0.22;
    pos.y += sin(angle) * clampedVel * 0.14;

    // Subtle lift toward camera on hover
    pos.z += uHover * 0.12;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const cardFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uBlur;
  uniform float uCornerRadius;
  uniform float uAspect;
  uniform float uOpacity;
  uniform float uDim;
  uniform float uHover;

  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // Aspect-corrected rounded corner SDF
    vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
    vec2 halfSize = vec2(0.5 * uAspect, 0.5);
    float dist = roundedBoxSDF(centered, halfSize, uCornerRadius);
    float alpha = 1.0 - smoothstep(-0.008, 0.008, dist);
    if (alpha < 0.01) discard;

    // Clean 9-tap depth & motion blur without any glass tint/border
    vec4 color = vec4(0.0);
    float blurRadius = clamp(uBlur, 0.0, 4.0) * 0.0085;

    if (blurRadius < 0.0005) {
      color = texture2D(uTexture, vUv);
    } else {
      color += texture2D(uTexture, vUv) * 0.24;
      color += texture2D(uTexture, clamp(vUv + vec2(blurRadius, 0.0), 0.002, 0.998)) * 0.11;
      color += texture2D(uTexture, clamp(vUv + vec2(-blurRadius, 0.0), 0.002, 0.998)) * 0.11;
      color += texture2D(uTexture, clamp(vUv + vec2(0.0, blurRadius * uAspect), 0.002, 0.998)) * 0.11;
      color += texture2D(uTexture, clamp(vUv + vec2(0.0, -blurRadius * uAspect), 0.002, 0.998)) * 0.11;
      float diag = blurRadius * 0.707;
      color += texture2D(uTexture, clamp(vUv + vec2(diag, diag * uAspect), 0.002, 0.998)) * 0.08;
      color += texture2D(uTexture, clamp(vUv + vec2(-diag, diag * uAspect), 0.002, 0.998)) * 0.08;
      color += texture2D(uTexture, clamp(vUv + vec2(diag, -diag * uAspect), 0.002, 0.998)) * 0.08;
      color += texture2D(uTexture, clamp(vUv + vec2(-diag, -diag * uAspect), 0.002, 0.998)) * 0.08;
    }

    vec3 finalColor = color.rgb * (1.0 - uDim * 0.42);
    gl_FragColor = vec4(finalColor, alpha * uOpacity);
  }
`;
