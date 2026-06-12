/**
 * Galaxy 银河星空背景 - 纯原生 WebGL 实现
 * 移植自 ogl Galaxy React 组件，无需任何框架依赖
 */

(function() {
  'use strict';

  // ========== 默认配置 ==========
  var DEFAULTS = {
    focal: [0.5, 0.5],
    rotation: [1.0, 0.0],
    starSpeed: 0.5,
    density: 1.0,
    hueShift: 140,
    disableAnimation: false,
    speed: 1.0,
    mouseInteraction: true,
    glowIntensity: 0.3,
    saturation: 0.0,
    mouseRepulsion: true,
    repulsionStrength: 2,
    twinkleIntensity: 0.3,
    rotationSpeed: 0.1,
    autoCenterRepulsion: 0,
    transparent: true
  };

  // ========== GLSL 着色器 ==========
  var vertexShaderSource = [
    'attribute vec2 uv;',
    'attribute vec2 position;',
    'varying vec2 vUv;',
    'void main() {',
    '  vUv = uv;',
    '  gl_Position = vec4(position, 0.0, 1.0);',
    '}'
  ].join('\n');

  var fragmentShaderSource = [
    'precision highp float;',
    'uniform float uTime;',
    'uniform vec3 uResolution;',
    'uniform vec2 uFocal;',
    'uniform vec2 uRotation;',
    'uniform float uStarSpeed;',
    'uniform float uDensity;',
    'uniform float uHueShift;',
    'uniform float uSpeed;',
    'uniform vec2 uMouse;',
    'uniform float uGlowIntensity;',
    'uniform float uSaturation;',
    'uniform bool uMouseRepulsion;',
    'uniform float uTwinkleIntensity;',
    'uniform float uRotationSpeed;',
    'uniform float uRepulsionStrength;',
    'uniform float uMouseActiveFactor;',
    'uniform float uAutoCenterRepulsion;',
    'uniform bool uTransparent;',
    'varying vec2 vUv;',
    '',
    '#define NUM_LAYER 4.0',
    '#define STAR_COLOR_CUTOFF 0.2',
    '#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)',
    '#define PERIOD 3.0',
    '',
    'float Hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float tri(float x) {',
    '  return abs(fract(x) * 2.0 - 1.0);',
    '}',
    '',
    'float tris(float x) {',
    '  float t = fract(x);',
    '  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));',
    '}',
    '',
    'float trisn(float x) {',
    '  float t = fract(x);',
    '  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;',
    '}',
    '',
    'vec3 hsv2rgb(vec3 c) {',
    '  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);',
    '  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);',
    '  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);',
    '}',
    '',
    'float Star(vec2 uv, float flare) {',
    '  float d = length(uv);',
    '  float m = (0.05 * uGlowIntensity) / d;',
    '  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));',
    '  m += rays * flare * uGlowIntensity;',
    '  uv *= MAT45;',
    '  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));',
    '  m += rays * 0.3 * flare * uGlowIntensity;',
    '  m *= smoothstep(1.0, 0.2, d);',
    '  return m;',
    '}',
    '',
    'vec3 StarLayer(vec2 uv) {',
    '  vec3 col = vec3(0.0);',
    '  vec2 gv = fract(uv) - 0.5;',
    '  vec2 id = floor(uv);',
    '  for (int y = -1; y <= 1; y++) {',
    '    for (int x = -1; x <= 1; x++) {',
    '      vec2 offset = vec2(float(x), float(y));',
    '      vec2 si = id + vec2(float(x), float(y));',
    '      float seed = Hash21(si);',
    '      float size = fract(seed * 345.32);',
    '      float glossLocal = tri(uStarSpeed / (PERIOD * seed + 1.0));',
    '      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;',
    '      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;',
    '      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;',
    '      float grn = min(red, blu) * seed;',
    '      vec3 base = vec3(red, grn, blu);',
    '',
    '      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;',
    '      hue = fract(hue + uHueShift / 360.0);',
    '      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;',
    '      float val = max(max(base.r, base.g), base.b);',
    '      base = hsv2rgb(vec3(hue, sat, val));',
    '',
    '      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;',
    '      float star = Star(gv - offset - pad, flareSize);',
    '      vec3 color = base;',
    '      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;',
    '      twinkle = mix(1.0, twinkle, uTwinkleIntensity);',
    '      star *= twinkle;',
    '',
    '      col += star * size * color;',
    '    }',
    '  }',
    '  return col;',
    '}',
    '',
    'void main() {',
    '  vec2 focalPx = uFocal * uResolution.xy;',
    '  vec2 uv = (vUv * uResolution.xy - focalPx) / uResolution.y;',
    '  vec2 mouseNorm = uMouse - vec2(0.5);',
    '',
    '  if (uAutoCenterRepulsion > 0.0) {',
    '    vec2 centerUV = vec2(0.0, 0.0);',
    '    float centerDist = length(uv - centerUV);',
    '    vec2 repulsion = normalize(uv - centerUV) * (uAutoCenterRepulsion / (centerDist + 0.1));',
    '    uv += repulsion * 0.05;',
    '  } else if (uMouseRepulsion) {',
    '    vec2 mousePosUV = (uMouse * uResolution.xy - focalPx) / uResolution.y;',
    '    float mouseDist = length(uv - mousePosUV);',
    '    vec2 repulsion = normalize(uv - mousePosUV) * (uRepulsionStrength / (mouseDist + 0.1));',
    '    uv += repulsion * 0.05 * uMouseActiveFactor;',
    '  } else {',
    '    vec2 mouseOffset = mouseNorm * 0.1 * uMouseActiveFactor;',
    '    uv += mouseOffset;',
    '  }',
    '',
    '  float autoRotAngle = uTime * uRotationSpeed;',
    '  mat2 autoRot = mat2(cos(autoRotAngle), -sin(autoRotAngle), sin(autoRotAngle), cos(autoRotAngle));',
    '  uv = autoRot * uv;',
    '',
    '  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;',
    '',
    '  vec3 col = vec3(0.0);',
    '  for (float i = 0.0; i < 1.0; i += 1.0 / NUM_LAYER) {',
    '    float depth = fract(i + uStarSpeed * uSpeed);',
    '    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);',
    '    float fade = depth * smoothstep(1.0, 0.9, depth);',
    '    col += StarLayer(uv * scale + i * 453.32) * fade;',
    '  }',
    '',
    '  if (uTransparent) {',
    '    float alpha = length(col);',
    '    alpha = smoothstep(0.0, 0.3, alpha);',
    '    alpha = min(alpha, 1.0);',
    '    gl_FragColor = vec4(col, alpha);',
    '  } else {',
    '    gl_FragColor = vec4(col, 1.0);',
    '  }',
    '}'
  ].join('\n');

  // ========== WebGL 工具函数 ==========
  function createShader(gl, type, source) {
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    var vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    var fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return null;
    }
    return program;
  }

  // ========== Galaxy 类 ==========
  function Galaxy(container, options) {
    if (!container) {
      console.error('Galaxy: container element is required');
      return;
    }
    this.container = container;
    this.options = Object.assign({}, DEFAULTS, options);
    this.animateId = null;
    this.targetMousePos = { x: 0.5, y: 0.5 };
    this.smoothMousePos = { x: 0.5, y: 0.5 };
    this.targetMouseActive = 0.0;
    this.smoothMouseActive = 0.0;
    this._onMouseMove = null;
    this._onMouseLeave = null;
    this._resizeHandler = null;

    this._init();
  }

  Galaxy.prototype._init = function() {
    var opts = this.options;

    // 创建 canvas
    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    this.canvas = canvas;

    this.gl = canvas.getContext('webgl', {
      alpha: opts.transparent,
      premultipliedAlpha: false,
      antialias: true
    });

    if (!this.gl) {
      console.error('Galaxy: WebGL not supported');
      return;
    }

    var gl = this.gl;

    if (opts.transparent) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    } else {
      gl.clearColor(0, 0, 0, 1);
    }

    // 创建着色器程序
    this.program = createProgram(gl, vertexShaderSource, fragmentShaderSource);
    if (!this.program) return;

    // 创建全屏三角形
    this._createGeometry();

    // 获取 uniform 位置
    this._getUniforms();

    // 设置初始 uniform 值
    this._setUniformValues();

    // 挂载 canvas
    this.container.appendChild(canvas);

    // 调整大小
    this._resize();
    var self = this;
    this._resizeHandler = function() { self._resize(); };
    window.addEventListener('resize', this._resizeHandler);

    // 鼠标交互（监听 document 以支持容器 pointer-events:none 的场景）
    if (opts.mouseInteraction) {
      this._onMouseMove = function(e) {
        var rect = self.container.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width;
        var y = 1.0 - (e.clientY - rect.top) / rect.height;
        self.targetMousePos = { x: x, y: y };
        self.targetMouseActive = 1.0;
      };
      this._onMouseLeave = function() {
        self.targetMouseActive = 0.0;
      };
      document.addEventListener('mousemove', this._onMouseMove);
      document.addEventListener('mouseleave', this._onMouseLeave);
    }

    // 启动动画
    this._startAnimation();
  };

  Galaxy.prototype._createGeometry = function() {
    var gl = this.gl;
    var positions = new Float32Array([-1, -1, 3, -1, -1, 3]);
    var uvs = new Float32Array([0, 0, 2, 0, 0, 2]);

    var posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    var uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

    this.posBuffer = posBuffer;
    this.uvBuffer = uvBuffer;
  };

  Galaxy.prototype._getUniforms = function() {
    var gl = this.gl;
    var prog = this.program;
    gl.useProgram(prog);

    this.uniforms = {
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uResolution: gl.getUniformLocation(prog, 'uResolution'),
      uFocal: gl.getUniformLocation(prog, 'uFocal'),
      uRotation: gl.getUniformLocation(prog, 'uRotation'),
      uStarSpeed: gl.getUniformLocation(prog, 'uStarSpeed'),
      uDensity: gl.getUniformLocation(prog, 'uDensity'),
      uHueShift: gl.getUniformLocation(prog, 'uHueShift'),
      uSpeed: gl.getUniformLocation(prog, 'uSpeed'),
      uMouse: gl.getUniformLocation(prog, 'uMouse'),
      uGlowIntensity: gl.getUniformLocation(prog, 'uGlowIntensity'),
      uSaturation: gl.getUniformLocation(prog, 'uSaturation'),
      uMouseRepulsion: gl.getUniformLocation(prog, 'uMouseRepulsion'),
      uTwinkleIntensity: gl.getUniformLocation(prog, 'uTwinkleIntensity'),
      uRotationSpeed: gl.getUniformLocation(prog, 'uRotationSpeed'),
      uRepulsionStrength: gl.getUniformLocation(prog, 'uRepulsionStrength'),
      uMouseActiveFactor: gl.getUniformLocation(prog, 'uMouseActiveFactor'),
      uAutoCenterRepulsion: gl.getUniformLocation(prog, 'uAutoCenterRepulsion'),
      uTransparent: gl.getUniformLocation(prog, 'uTransparent')
    };

    this.attribs = {
      position: gl.getAttribLocation(prog, 'position'),
      uv: gl.getAttribLocation(prog, 'uv')
    };
  };

  Galaxy.prototype._setUniformValues = function() {
    var gl = this.gl;
    var u = this.uniforms;
    var opts = this.options;

    gl.uniform1f(u.uTime, 0);
    gl.uniform3f(u.uResolution, this.canvas.width, this.canvas.height, this.canvas.width / this.canvas.height);
    gl.uniform2f(u.uFocal, opts.focal[0], opts.focal[1]);
    gl.uniform2f(u.uRotation, opts.rotation[0], opts.rotation[1]);
    gl.uniform1f(u.uStarSpeed, opts.starSpeed);
    gl.uniform1f(u.uDensity, opts.density);
    gl.uniform1f(u.uHueShift, opts.hueShift);
    gl.uniform1f(u.uSpeed, opts.speed);
    gl.uniform2f(u.uMouse, this.smoothMousePos.x, this.smoothMousePos.y);
    gl.uniform1f(u.uGlowIntensity, opts.glowIntensity);
    gl.uniform1f(u.uSaturation, opts.saturation);
    gl.uniform1i(u.uMouseRepulsion, opts.mouseRepulsion ? 1 : 0);
    gl.uniform1f(u.uTwinkleIntensity, opts.twinkleIntensity);
    gl.uniform1f(u.uRotationSpeed, opts.rotationSpeed);
    gl.uniform1f(u.uRepulsionStrength, opts.repulsionStrength);
    gl.uniform1f(u.uMouseActiveFactor, 0.0);
    gl.uniform1f(u.uAutoCenterRepulsion, opts.autoCenterRepulsion);
    gl.uniform1i(u.uTransparent, opts.transparent ? 1 : 0);
  };

  Galaxy.prototype._resize = function() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = this.container.offsetWidth;
    var h = this.container.offsetHeight;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    if (this.uniforms && this.uniforms.uResolution) {
      this.gl.uniform3f(
        this.uniforms.uResolution,
        this.canvas.width,
        this.canvas.height,
        this.canvas.width / this.canvas.height
      );
    }
  };

  Galaxy.prototype._startAnimation = function() {
    var gl = this.gl;
    var self = this;
    var opts = this.options;

    var draw = function(t) {
      self.animateId = requestAnimationFrame(draw);

      if (!opts.disableAnimation) {
        gl.uniform1f(self.uniforms.uTime, t * 0.001);
        gl.uniform1f(self.uniforms.uStarSpeed, (t * 0.001 * opts.starSpeed) / 10.0);
      }

      // 鼠标平滑插值
      var lerpFactor = 0.05;
      self.smoothMousePos.x += (self.targetMousePos.x - self.smoothMousePos.x) * lerpFactor;
      self.smoothMousePos.y += (self.targetMousePos.y - self.smoothMousePos.y) * lerpFactor;
      self.smoothMouseActive += (self.targetMouseActive - self.smoothMouseActive) * lerpFactor;

      gl.uniform2f(self.uniforms.uMouse, self.smoothMousePos.x, self.smoothMousePos.y);
      gl.uniform1f(self.uniforms.uMouseActiveFactor, self.smoothMouseActive);

      // 绑定顶点属性并绘制
      gl.bindBuffer(gl.ARRAY_BUFFER, self.posBuffer);
      gl.enableVertexAttribArray(self.attribs.position);
      gl.vertexAttribPointer(self.attribs.position, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, self.uvBuffer);
      gl.enableVertexAttribArray(self.attribs.uv);
      gl.vertexAttribPointer(self.attribs.uv, 2, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    this.animateId = requestAnimationFrame(draw);
  };

  Galaxy.prototype.update = function(newOptions) {
    Object.assign(this.options, newOptions);
    this._setUniformValues();
  };

  Galaxy.prototype.destroy = function() {
    if (this.animateId) cancelAnimationFrame(this.animateId);
    if (this._resizeHandler) window.removeEventListener('resize', this._resizeHandler);
    if (this._onMouseMove) document.removeEventListener('mousemove', this._onMouseMove);
    if (this._onMouseLeave) document.removeEventListener('mouseleave', this._onMouseLeave);
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    if (this.gl) {
      var ext = this.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    }
  };

  // 暴露到全局
  window.Galaxy = Galaxy;

})();
