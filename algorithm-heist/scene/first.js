// The opening picture, in place before anything else loads. Same sums as measure() in main.js, so the live phone takes over without a jump.
(() => {
  const $ = (i) => document.getElementById(i),
    F = $('first'),
    [glow, word, phone, veil, big, small] = F.children,
    W = __W__,
    H = __H__,
    ASP = __ASP__,
    TAN = Math.tan(Math.PI / 15),
    B = __BAKED__;
  let was;
  function lay() {
    const vw = document.documentElement.clientWidth,
      vh = big.offsetHeight,
      sv = small.offsetHeight,
      tall = vw / sv < 0.92,
      b = B[+!tall],
      cp = document.querySelector('#top .copy');
    let x = 0.42,
      y = -0.05,
      h = 0.84,
      v = -400;
    if (tall) {
      const top = sv - parseFloat(getComputedStyle(cp.parentNode).paddingBottom) - cp.offsetHeight,
        r0 = 74 + vw * 0.9 * ASP * 0.62,
        r1 = top - 30,
        hp = Math.max((Math.min(vw * 0.6, 200) / W) * H, Math.min((r1 - r0) / 0.69, ((vw * 0.8) / W) * H));
      x = 0;
      y = 1 - (2 * (Math.max(r0, r1 - hp * 0.93) + hp / 2)) / vh;
      h = hp / vh;
      v = r1 + 26;
    } else if (vw / vh < 1.45) (h *= 0.84), (x += 0.05);
    if (!tall && vh < 480) (h *= 0.86), (y -= 0.1);
    // where a point in the scene lands on the screen
    const d = H / (h * 2 * TAN),
      l = Math.hypot(0.4, d),
      hh = d * TAN,
      hw = (hh * vw) / vh,
      at = (X, Y, Z) => {
        const a = Y - 0.4,
          c = Z - d,
          f = (-0.4 * a - d * c) / l,
          u = (d * a - 0.4 * c) / l;
        return [vw / 2 + ((X / f / TAN) * vh) / 2, vh / 2 - ((u / f / TAN) * vh) / 2, vh / 2 / (f * TAN)];
      },
      put = (e, o) => {
        for (const k in o) e.style[k] = o[k];
      };
    const g = at(x * hw * 0.55, y * hh * 0.4, -14),
      rx = ((1.3 * vh) / (tall ? 1.7 : 1.3)) * 1.7,
      p = at(x * hw, y * hh, 0),
      k = p[2] / b.k,
      wy = tall ? 1 - (2 * (74 + (vw * 0.9 * ASP) / 2)) / vh : 0.5,
      D = d + 6,
      ww = tall ? 0.9 * 2 * D * TAN * (vw / vh) : Math.min((0.9 * 2 * D * TAN * vw) / vh, (2 * D * TAN * 0.36) / ASP),
      w = at(0, D * TAN * wy, -6);
    put(F, { height: vh + 'px' });
    put(glow, { width: 2 * rx + 'px', height: 2.5 * rx + 'px', transform: `translate(${g[0] - rx}px,${g[1] - 1.25 * rx}px)` });
put(word, { width: ww * w[2] * b.ww + 'px', transform: `translate(${w[0] + ww * w[2] * b.wx}px,${w[1] + ww * w[2] * b.wy}px)`, display: tall || vh >= 480 ? '' : 'none' });
    put(phone, { width: b.w * k + 'px', transform: `translate(${p[0] + b.x * k}px,${p[1] + b.y * k}px)` });
    put(veil, { transform: `translateY(${v - 95}px)`, display: tall ? '' : 'none' });
    if (was !== tall) {
      was = tall;
      word.src = 'fb/word-' + (tall ? 'p' : 'w') + '.webp';
      phone.src = 'fb/phone-' + (tall ? 'p' : 'w') + '.webp';
    }
  }
  lay();
  document.fonts?.ready.then(lay);
  addEventListener('resize', () => F.isConnected && F.offsetParent !== undefined && lay());
  F.lay = lay;
})();
