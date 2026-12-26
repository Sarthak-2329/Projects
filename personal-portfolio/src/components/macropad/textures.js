import { CanvasTexture, EquirectangularReflectionMapping, RepeatWrapping, SRGBColorSpace } from 'three';

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// The bright panels are reflected in polished bevels. No runtime HDR fetch.
export function studioMap() {
  const map = paint(512, 256, (ctx) => {
    ctx.fillStyle = '#171819';
    ctx.fillRect(0, 0, 512, 256);
    ctx.filter = 'blur(4px)';
    for (const [x, y, w, h, color] of [
      [12, 48, 116, 48, '#fff6e9'], [168, 64, 13, 118, '#dce6f2'],
      [216, 16, 168, 20, '#f7f3ea'], [336, 52, 100, 43, '#a6b3bd'],
      [440, 86, 24, 116, '#fff4df'], [70, 172, 220, 31, '#656262'],
    ]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
  });
  map.mapping = EquirectangularReflectionMapping;
  return map;
}

export function brushedMetal() {
  const map = paint(256, 256, (ctx) => {
    const pixels = ctx.createImageData(256, 256);
    for (let row = 0; row < 256; row++) {
      const grain = Math.random() * 12;
      for (let column = 0; column < 256; column++) {
        const value = 201 + grain + Math.random() * 42;
        const offset = 4 * (row * 256 + column);
        pixels.data.set([value, value, value, 255], offset);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(0.72, 0.72);
  return map;
}

export function softShadow() {
  return paint(512, 512, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.filter = 'blur(23px)';
    ctx.beginPath();
    ctx.roundRect(62, 62, 388, 388, 44);
    ctx.fill();
  });
}

export function turnedMetal() {
  return paint(512, 512, (ctx) => {
    const grain = ctx.createConicGradient(-0.28, 256, 256);
    const tones = ['#a9967a', '#f8efdc', '#e0d4bf', '#9f8e78', '#d2c8ad', '#fff6e1', '#a9967a'];
    for (let pass = 0; pass < 2; pass++) {
      tones.forEach((tone, index) => grain.addColorStop((pass + index / (tones.length - 1)) / 2, tone));
    }
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, 512, 512);
    ctx.lineWidth = 1.1;
    for (let radius = 2; radius < 256; radius += 2.6) {
      ctx.strokeStyle = 'rgba(43, 29, 15, ' + (0.04 + Math.random() * 0.2) + ')';
      ctx.beginPath();
      ctx.arc(256, 256, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

export function monogram() {
  return paint(192, 192, (ctx) => {
    ctx.scale(6, 6);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 2.1;
    ctx.strokeStyle = '#e3daca';
    ctx.stroke(new Path2D('M18 6H9l-4 4 4 5h6l4 4-4 5H5'));
    ctx.strokeStyle = '#d7b780';
    ctx.stroke(new Path2D('M27 8h-8l-4 4 4 5h4l4 4-4 5h-8'));
  });
}

const legends = {
  network: 'M27 8h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H27a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3Z M32 23v10 M12 42v-6q0-3 3-3h34q3 0 3 3v6 M32 33v9 M6 42h12v12H6z M26 42h12v12H26z M46 42h12v12H46z',
  document: 'M31 55H15q-4 0-4-4V12q0-4 4-4h19l12 12v7 M33 8v13h13 M19 28h12 M19 36h7 M51 40a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M48 47l9 9',
  chat: 'M35 39H23L11 48v-12Q6 32 6 25v-2Q6 11 21 11h11q14 0 14 13v2q0 13-11 13Z M50 25q8 3 8 13 0 7-6 11v9l-11-7H31q-8 0-11-6 M16 25h1 M25 25h1 M34 25h1',
  pendulum: 'M17 9h30 M32 9l15 30 M54 46a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M32 15v5 M32 26v5 M32 37v5 M32 48v6 M11 39q7 12 20 14 M10 47l1-8 8 2',
};

export function keyLegend(icon, color) {
  return paint(384, 384, (ctx) => {
    ctx.scale(6, 6);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 3.15;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 3;
    const shape = new Path2D(legends[icon]);
    ctx.stroke(shape);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.stroke(shape);
  });
}

export function innerLight() {
  return paint(256, 256, (ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    glow.addColorStop(0, '#fff');
    glow.addColorStop(0.57, 'rgba(255,255,255,.48)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
  });
}
