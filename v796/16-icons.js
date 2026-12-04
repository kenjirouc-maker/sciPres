/* ==========================================================================
   V7.96 CAVE ENGINE — hand-drawn inventory / hotbar icons for every plain item
   (food, wood, armour, tools, crates, blueprints ...) and a held-item renderer:
   whatever non-weapon is selected in the hotbar is shown in the player's hand,
   drawn from the very same art as its icon.
   ========================================================================== */
(function () {
  'use strict';
  const CE = window.SFCE; if (!CE || CE.itemIcons) return;
  const I = '#15110e';
  const f1 = n => Math.round(n * 10) / 10;

  /* ------------------------------------------------------------ svg helpers */
  const st = (sw, col) => ' stroke="' + (col || I) + '" stroke-width="' + (sw == null ? 1.8 : sw) + '"';
  const pl = (pts, fill, sw) => '<polygon points="' + pts.map(p => p.join(',')).join(' ') + '" fill="' + fill + '"' + (sw === 0 ? ' stroke="none"' : st(sw)) + '/>';
  const ci = (x, y, r, fill, sw) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (sw === 0 ? ' stroke="none"' : st(sw)) + '/>';
  const el = (x, y, rx, ry, fill, rot, sw) => '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '"' + (rot ? ' transform="rotate(' + rot + ' ' + x + ' ' + y + ')"' : '') + ' fill="' + fill + '"' + (sw === 0 ? ' stroke="none"' : st(sw)) + '/>';
  const pa = (d, fill, sw, col) => '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (sw === 0 ? '' : st(sw, col)) + '/>';
  const ln = (x1, y1, x2, y2, col, w) => '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + col + '" stroke-width="' + (w || 1.2) + '" fill="none"/>';
  const rc = (x, y, w, h, fill, r, sw, rot) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (r ? ' rx="' + r + '"' : '') + (rot ? ' transform="rotate(' + rot + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"' : '') + ' fill="' + fill + '"' + (sw === 0 ? ' stroke="none"' : st(sw)) + '/>';
  const spark = (x, y, r, col) => '<path d="M' + x + ' ' + (y - r) + 'L' + (x + r * 0.3) + ' ' + (y - r * 0.3) + 'L' + (x + r) + ' ' + y + 'L' + (x + r * 0.3) + ' ' + (y + r * 0.3) + 'L' + x + ' ' + (y + r) + 'L' + (x - r * 0.3) + ' ' + (y + r * 0.3) + 'L' + (x - r) + ' ' + y + 'L' + (x - r * 0.3) + ' ' + (y - r * 0.3) + 'Z" fill="' + col + '"/>';
  const wrap = b => '<svg class="item-svg" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">' + b + '</svg>';
  const shadow = (y, rx) => el(16, y || 28.5, rx || 10, 2.2, 'rgba(0,0,0,.22)', 0, 0);

  /* ------------------------------------------------------------ food builders */
  function drumstick(meat, shade, hi, bone, extra) {
    return shadow() +
      pa('M18 17 L25.5 24.5', 'none', 4.2, I) + pa('M18 17 L25.5 24.5', 'none', 2.2, bone) +
      ci(26.5, 25.5, 2.2, bone) + ci(24, 27, 2.1, bone) +
      pa('M4 14 C3 6 10 3 16 5 C23 7 24 14 19 19 C15 23 7 23 4 14Z', meat) +
      pa('M10 6 C15 5 21 8 21 14 C19 11 14 9 10 6Z', hi, 0) + pa('M6 19 C10 22 16 22 19 19 C15 20 9 20 6 19Z', shade, 0) +
      pa('M4 14 C3 6 10 3 16 5 C23 7 24 14 19 19 C15 23 7 23 4 14Z', 'none', 1.8) + (extra || '');
  }
  function steak(meat, fat, shade, marble, grill) {
    let b = shadow() + pa('M4 15 C3 8 8 4 15 5 C22 4 28 8 28 15 C29 22 23 27 16 26 C8 27 4 22 4 15Z', fat) +
      pa('M7 15 C6 10 10 8 15 8.5 C20 8 25 11 25 15 C26 20 21 23 16 22.5 C11 23 7 20 7 15Z', meat, 0) +
      pa('M10 20 C14 22 20 22 24 18 C23 22 18 24 14 23.5Z', shade, 0);
    if (marble) b += pa('M10 13 C12 12 14 14 16 13', 'none', 1, marble) + pa('M16 18 C18 17 20 18 22 16', 'none', 1, marble) + pa('M11 17 C12 17 13 18 14 17.5', 'none', 1, marble);
    if (grill) b += ln(10, 11, 17, 21, grill, 1.8) + ln(15, 9.5, 22, 19, grill, 1.8) + ln(20, 9, 25, 15, grill, 1.6);
    b += pa('M4 15 C3 8 8 4 15 5 C22 4 28 8 28 15 C29 22 23 27 16 26 C8 27 4 22 4 15Z', 'none', 1.8);
    return b;
  }
  function mince(c1, c2, hi) {
    let b = shadow() + pa('M4 22 C3 14 9 9 16 9 C23 9 29 14 28 22 C28 26 4 26 4 22Z', c1);
    const bumps = [[10, 15, 3], [16, 12.5, 3.4], [22, 15, 3], [13, 20, 3], [19, 20, 3.2], [8, 21, 2.4], [24, 21, 2.4]];
    for (const [x, y, r] of bumps) b += ci(x, y, r, c2, 1.2) + ci(x - r * 0.3, y - r * 0.3, r * 0.35, hi, 0);
    return b + pa('M4 22 C3 14 9 9 16 9 C23 9 29 14 28 22 C28 26 4 26 4 22Z', 'none', 1.8);
  }

  const ICONS = {
    wood: () => shadow() +
      pa('M4 21 L19 11 L26 17 L11 27Z', '#a7733f') + pa('M4 21 L19 11 L21.5 13 L7.5 22.6Z', '#c99557', 0) + pa('M11 27 L26 17 L25 21 L12 29Z', '#7a4f26', 0) +
      ln(9, 22, 20, 15, '#7a4f26', 1) + ln(12, 25, 22, 18.4, '#7a4f26', 1) +
      pa('M4 21 L19 11 L26 17 L11 27Z', 'none', 1.8) +
      el(7.5, 24.3, 4.2, 4.2, '#e3b97a', -35, 1.8) + pa('M5.6 24.4 A2.4 2.4 0 1 1 9.4 24.2', 'none', 0.9, '#a7733f') + ci(7.5, 24.4, 0.9, '#a7733f', 0),
    acorn: () => shadow() +
      pa('M16 28 C9 25 8 18 9 15 L23 15 C24 18 23 25 16 28Z', '#c28a45') + pa('M10 16 C10 20 12 24 15 26 C12 23 11 19 12 16Z', '#e0b270', 0) + pa('M22 16 C22 21 20 25 17 27 C21 25 23 21 23 16Z', '#8f5f2a', 0) +
      pa('M16 28 C9 25 8 18 9 15 L23 15 C24 18 23 25 16 28Z', 'none', 1.8) +
      pa('M6.5 16 C6 9 11 6 16 6 C21 6 26 9 25.5 16 Z', '#6b4423') + ln(9, 9.5, 14, 15.5, '#4a2d14', 1) + ln(13, 7.4, 18, 15.5, '#4a2d14', 1) + ln(18, 7.4, 22, 14, '#4a2d14', 1) + ln(22, 9.5, 12, 15.5, '#8a5a30', 1) + ln(10, 8.5, 21, 14.5, '#8a5a30', 1) +
      pa('M6.5 16 C6 9 11 6 16 6 C21 6 26 9 25.5 16 Z', 'none', 1.8) + rc(15, 2.5, 2.2, 4, '#4a2d14', 0.6, 1.2),
    egg: () => shadow() + el(16, 17, 8.5, 10.5, '#f4ead6') + pa('M10 12 C11 8 14 7 16 7.5 C13 9 11.5 12 11.5 15Z', '#ffffff', 0) + pa('M22 17 C22 22 19 26 15 26.5 C20 25 23 21 22.5 16Z', '#d9c9a8', 0) + el(16, 17, 8.5, 10.5, 'none', 0, 1.8) + ci(20, 20, 0.8, '#b9a47a', 0) + ci(12, 21, 0.7, '#b9a47a', 0),
    fried_egg: () => shadow() +
      pa('M4 16 C3 9 9 5 15 7 C20 4 27 8 27 14 C30 19 25 26 19 25 C15 28 8 27 7 22 C4 21 4 18 4 16Z', '#fbf7ee') + pa('M5 18 C6 23 10 25 13 24.5 C9 23 6 21 5 18Z', '#e2d9c3', 0) +
      pa('M4 16 C3 9 9 5 15 7 C20 4 27 8 27 14 C30 19 25 26 19 25 C15 28 8 27 7 22 C4 21 4 18 4 16Z', 'none', 1.8) +
      ci(15.5, 16, 5.2, '#f5b82e') + ci(13.8, 14.2, 1.7, '#fff0a8', 0) + pa('M20 17 C20 20 18 21 16 21.5', 'none', 1, '#c98a14'),
    raw_chicken_meat: () => drumstick('#eba39a', '#c8736b', '#f9cfc7', '#f1e7d2'),
    cooked_chicken: () => drumstick('#c07a35', '#7e4a1c', '#e9a35a', '#f1e7d2', ln(8, 10, 13, 8, '#f0b878', 1.2) + ln(9, 15, 15, 17, '#7e4a1c', 1)),
    heated_chicken: () => drumstick('#df7a38', '#a8441c', '#f6a35e', '#f1e7d2', pa('M9 2 C7 4 11 5 9 8', 'none', 1.2, '#ff9a3c') + pa('M15 1 C13 3 17 4 15 7', 'none', 1.2, '#ff9a3c')),
    frozen_chicken: () => drumstick('#bfdcec', '#86aecb', '#eaf6fc', '#e6eef3', spark(9, 9, 2.6, '#ffffff') + spark(20, 11, 2, '#ffffff') + ln(6, 17, 11, 20, '#ffffff', 1)),
    ground_chicken: () => mince('#e8a9a0', '#f3c3ba', '#fff0ec'),
    corpse_meat: () => steak('#a63a3a', '#e9c9bd', '#7c2626', '#c46a68'),
    raw_beef: () => steak('#d9453f', '#f6dcd2', '#a52a28', '#f0958d'),
    cooked_beef: () => steak('#8a4a26', '#c28a4e', '#5a2f14', null, '#3b1d0c'),
    ground_beef: () => mince('#c4423c', '#d9574f', '#f4a79f'),
    cooked_deer_meat: () => steak('#7c4a2c', '#b98250', '#4f2a14', null, '#35190a'),
    ground_deer_meat: () => mince('#8f3a3a', '#a64a4a', '#d99a96'),
    wolf_meat: () => steak('#8a3a56', '#dcc3cd', '#5f2238', '#c47590'),
    cooked_wolf_meat: () => steak('#6f4a44', '#a9857d', '#45261f', null, '#2c1511'),
    ground_wolf_meat: () => mince('#7d3550', '#955068', '#cf9bb0'),
    wheat: () => shadow() + ln(16, 29, 16, 11, '#7c8f3a', 2) + ln(16, 29, 9, 14, '#7c8f3a', 1.8) + ln(16, 29, 23, 14, '#7c8f3a', 1.8) +
      [[16, 4, 0], [9, 8, -18], [23, 8, 18]].map(([x, y, r]) => { let s = ''; for (let k = 0; k < 4; k++) s += el(x - 2.1, y + k * 3.2 + 1.5, 1.7, 2.8, '#e3bb4c', r - 28, 1.2) + el(x + 2.1, y + k * 3.2 + 1.5, 1.7, 2.8, '#d9a93a', r + 28, 1.2); return '<g transform="rotate(' + r + ' ' + x + ' ' + (y + 6) + ')">' + s + el(x, y - 0.5, 1.5, 2.6, '#f0cf6a', 0, 1.2) + '</g>'; }).join('') + rc(12.5, 22, 7, 3.4, '#b84a2c', 1, 1.4),
    grain: () => shadow() + pa('M4 25 C5 17 11 13 16 13 C21 13 27 17 28 25 C26 28 6 28 4 25Z', '#d9ad48') +
      (() => { let s = ''; const g = [[9, 22], [13, 19], [18, 18], [23, 22], [12, 25], [17, 23], [21, 26], [7, 25.5], [25, 25.5], [15, 15.5]]; for (const [x, y] of g) s += el(x, y, 2.3, 1.2, '#f0cf6a', (x * 13) % 60 - 30, 1); return s; })() + pa('M4 25 C5 17 11 13 16 13 C21 13 27 17 28 25 C26 28 6 28 4 25Z', 'none', 1.8),
    dynamite: () => shadow() +
      rc(5, 12, 22, 9, '#b92c22', 1.5, 1.8, -32) + rc(5, 18, 22, 3.2, '#8a1c15', 0, 0, -32) + rc(5, 12, 22, 2.4, '#e5584a', 0, 0, -32) +
      rc(11, 14.5, 9, 4.4, '#f3ead2', 0.5, 1.2, -32) + ln(13.4, 18, 18.6, 15, I, 1) +
      pa('M24.5 6 C26 3.5 29 5 28 2', 'none', 1.5, '#5a4326') + spark(28, 2.4, 2.8, '#ffd23a') + spark(28, 2.4, 1.2, '#ffffff'),
    wooden_helmet: () => shadow() + pa('M5 22 C5 11 10 6 16 6 C22 6 27 11 27 22Z', '#a8723c') + pa('M7 20 C7 12 11 8 15 7.5 C11 10 10 14 10.5 20Z', '#c99557', 0) + ln(11, 8, 11, 21, '#6f4620', 1) + ln(16, 6, 16, 21, '#6f4620', 1) + ln(21, 8, 21, 21, '#6f4620', 1) + pa('M5 22 C5 11 10 6 16 6 C22 6 27 11 27 22Z', 'none', 1.8) + rc(3, 21, 26, 5, '#7a4f26', 2, 1.8) + ci(8, 23.5, 0.9, '#d6a727', 0) + ci(24, 23.5, 0.9, '#d6a727', 0),
    copper_helmet: () => shadow() + pa('M5 22 C5 11 10 5 16 5 C22 5 27 11 27 22Z', '#c07236') + pa('M7 20 C7 12 11 7.5 15 7 C11 10 10 14 10.5 20Z', '#f2b078', 0) + pa('M23 14 C25 16 26 19 26 22 L22 22 C23 19 23.5 17 23 14Z', '#7a4118', 0) + pa('M14 5 L18 5 L18.6 22 L13.4 22Z', '#9c5426') + rc(7.5, 14, 17, 3.4, '#161110', 1, 1.2) + pa('M5 22 C5 11 10 5 16 5 C22 5 27 11 27 22Z', 'none', 1.8) + rc(3, 21, 26, 5, '#a8602b', 2, 1.8) + ci(8, 23.5, 0.9, '#ffd9ae', 0) + ci(16, 23.5, 0.9, '#ffd9ae', 0) + ci(24, 23.5, 0.9, '#ffd9ae', 0),
    copper_chestplate: () => shadow() + pa('M6 5 L12 3 C14 6 18 6 20 3 L26 5 L28 13 L24 15 L25 27 L7 27 L8 15 L4 13Z', '#c07236') + pa('M7 7 L12 4.5 L12 14 L8 15Z', '#f2b078', 0) + pa('M25 27 L24 15 L28 13 L27 17 L26 27Z', '#7a4118', 0) + ln(16, 7, 16, 27, '#7a4118', 1.4) + pa('M12 4 C14 8 18 8 20 4', 'none', 1.4, '#7a4118') + ln(9, 20, 23, 20, '#7a4118', 1) + pa('M6 5 L12 3 C14 6 18 6 20 3 L26 5 L28 13 L24 15 L25 27 L7 27 L8 15 L4 13Z', 'none', 1.8) + ci(10, 11, 0.9, '#ffd9ae', 0) + ci(22, 11, 0.9, '#ffd9ae', 0) + ci(10, 23.5, 0.9, '#ffd9ae', 0) + ci(22, 23.5, 0.9, '#ffd9ae', 0),
    copper_boots: () => shadow() + pa('M7 4 L17 4 L17.5 17 L26 21 C28 22 28 26 26 26.5 L6 26.5 C4 26 4 23 6 22 Z', '#c07236') + pa('M7 4 L17 4 L17 8 L7 8Z', '#e49a58') + pa('M7 8 L8.6 8 L9.4 22 L6.5 22.4Z', '#f2b078', 0) + pa('M5 23.5 L27 23.5 L27 26.6 L5 26.6Z', '#4d2a12') + ln(12, 12, 16, 12.4, '#7a4118', 1.2) + ln(12, 15, 16, 15.4, '#7a4118', 1.2) + pa('M7 4 L17 4 L17.5 17 L26 21 C28 22 28 26 26 26.5 L6 26.5 C4 26 4 23 6 22 Z', 'none', 1.8) + ln(7, 8, 17, 8, I, 1.4),
    runner_shoes: () => shadow() + pa('M4 15 C4 11 8 9 11 11 C13 13 17 12 19 14 C22 16 28 16 28 21 L28 24 L4 24Z', '#3a8fe0') + pa('M5 24 L28 24 L28 27 C25 28 8 28 5 27Z', '#f4f4f4') + pa('M5 15 C5 12 8 10.5 10 12 C9 14 7 16 6 19Z', '#7cc0ff', 0) + pa('M14 17 L19 17 L16.6 20.6 L20 20.6 L13.4 25 L15.2 21.6 L12 21.6Z', '#ffd23a') + ln(21, 15, 25, 16.5, '#ffffff', 1.2) + ln(21, 18, 26, 19, '#ffffff', 1.2) + pa('M4 15 C4 11 8 9 11 11 C13 13 17 12 19 14 C22 16 28 16 28 21 L28 24 L4 24Z', 'none', 1.8) + ln(1, 12, 5, 12, '#7cc0ff', 1.4) + ln(0.5, 16, 4, 16, '#7cc0ff', 1.4),
    tooth_gloves: () => shadow() + pa('M7 16 L7 8 C7 6 10 6 10 8 L10 13 L11 5 C11 3 14 3 14 5 L14 13 L15.5 4.5 C15.5 2.5 18.5 2.5 18.5 4.5 L18 13 L20 7 C21 5 23.5 6.2 23 8 L21 16 C24 18 24 23 21 25 L12 27 C9 25 7 21 7 16Z', '#8a5a34') + pa('M8 14 L9 9 L10.5 14Z', '#b88255', 0) + pa('M7 16 L7 8 C7 6 10 6 10 8 L10 13 L11 5 C11 3 14 3 14 5 L14 13 L15.5 4.5 C15.5 2.5 18.5 2.5 18.5 4.5 L18 13 L20 7 C21 5 23.5 6.2 23 8 L21 16 C24 18 24 23 21 25 L12 27 C9 25 7 21 7 16Z', 'none', 1.8) +
      pl([[8.5, 5.2], [9.5, 2.6], [10.5, 5.2]], '#f6f1de', 1) + pl([[11.8, 2.4], [12.6, 0.2], [13.4, 2.4]], '#f6f1de', 1) + pl([[16.2, 1.8], [17, -0.4], [17.8, 1.8]], '#f6f1de', 1) + pl([[21.4, 5], [22.4, 2.6], [23.4, 5]], '#f6f1de', 1) + rc(8, 24, 14, 4, '#5e3a1f', 1, 1.6),
    cowbell: () => shadow() + pa('M12 8 C12 4 20 4 20 8', 'none', 2.2, I) + pa('M12 8 C12 4 20 4 20 8', 'none', 1.1, '#d6a727') + pa('M9 9 L23 9 L27 24 L5 24Z', '#d6a727') + pa('M10 10 L13 10 L10.5 23 L7.5 23Z', '#ffe27a', 0) + pa('M23 9 L27 24 L24 24 L21 9Z', '#8f6a10', 0) + rc(8, 13.5, 16, 2.4, '#8f6a10', 0, 0) + pa('M9 9 L23 9 L27 24 L5 24Z', 'none', 1.8) + ci(16, 27, 2.4, '#5a4326') + ln(6, 24, 26, 24, I, 1.4),
    furnace: () => shadow() + rc(5, 8, 22, 20, '#8f959a', 1.5, 1.8) + rc(7, 3, 6, 6, '#7a8085', 1, 1.6) +
      ln(5, 14, 27, 14, '#5a6066', 1) + ln(5, 21, 27, 21, '#5a6066', 1) + ln(12, 8, 12, 14, '#5a6066', 1) + ln(20, 14, 20, 21, '#5a6066', 1) + ln(10, 21, 10, 28, '#5a6066', 1) + ln(22, 21, 22, 28, '#5a6066', 1) +
      pa('M10 28 L10 19 C10 15 22 15 22 19 L22 28Z', '#1d1714', 1.6) + pa('M12.5 28 C12 23 15 22 16 19 C17 22 20 23 19.5 28Z', '#ff8a2a', 0) + pa('M14.2 28 C14 25 16 24.5 16 22.5 C17 24.5 18 25 17.8 28Z', '#ffd23a', 0),
    anvil: () => shadow() + pa('M3 8 L26 8 L28 12 L22 14 C21 17 22 18 24 19 L26 23 L26 26 L8 26 L8 23 L10 19 C12 18 12 16 11 14 C7 14 4 12 3 8Z', '#717b84') + pa('M3 8 L26 8 L27 10 L4 10Z', '#b2bcc5', 0) + pa('M22 14 C21 17 22 18 24 19 L26 23 L26 26 L21 26 L21 20 C20 17 21 15 22 14Z', '#434b53', 0) + pa('M3 8 L26 8 L28 12 L22 14 C21 17 22 18 24 19 L26 23 L26 26 L8 26 L8 23 L10 19 C12 18 12 16 11 14 C7 14 4 12 3 8Z', 'none', 1.8) + ln(12, 11.5, 22, 11.5, '#3a424a', 1),
    cloth: () => shadow() + pa('M4 20 L20 15 L28 19 L12 25Z', '#cdbf98') + pa('M4 20 L12 25 L12 27.5 L4 22.5Z', '#a89870', 0) + pa('M12 25 L28 19 L28 21.5 L12 27.5Z', '#8f8058', 0) + pa('M4 14 L20 9 L28 13 L12 19Z', '#e8dcc0') + pa('M4 14 L12 19 L12 21 L4 16Z', '#bfb08a', 0) + pa('M12 19 L28 13 L28 15.5 L12 21Z', '#a89870', 0) + pa('M4 8 L20 3.5 L28 7 L12 13Z', '#f3ead3') + pa('M4 8 L12 13 L12 15 L4 10Z', '#cdbf98', 0) + ln(7, 9.2, 11, 11.2, '#b9a878', 1) + ln(14, 9.2, 22, 6.2, '#b9a878', 1) + pa('M4 8 L20 3.5 L28 7 L28 15.5 L12 27.5 L4 22.5Z', 'none', 1.8) + pa('M4 14 L12 19 L28 13', 'none', 1.2) + pa('M4 20 L12 25 L28 19', 'none', 1.2) + pa('M4 8 L12 13 L28 7', 'none', 1.2),
    cactus: () => shadow() + pa('M12 28 L12 9 C12 4 20 4 20 9 L20 28Z', '#6aaa5e') + pa('M12 16 L7 16 C5 16 5 12 7 12 L7 11 C7 8.5 10.5 8.5 10.5 11 L10.5 13 L12 13Z', '#6aaa5e') + pa('M20 20 L25 20 C27 20 27 16 25 16 L25 14 C25 11.5 21.5 11.5 21.5 14 L21.5 17 L20 17Z', '#6aaa5e') +
      pa('M13 8 C13 5.5 16 5 16 5 L16 27 L13 27Z', '#8fd080', 0) + pa('M19 10 L20 27 L17.5 27Z', '#3f7a44', 0) + ln(16, 5, 16, 27, '#3f7a44', 1.1) + ln(14, 8, 14, 26, '#4f9050', 0.9) + ln(18, 8, 18, 26, '#4f9050', 0.9) +
      pa('M12 28 L12 9 C12 4 20 4 20 9 L20 28Z', 'none', 1.8) + pa('M12 16 L7 16 C5 16 5 12 7 12 L7 11 C7 8.5 10.5 8.5 10.5 11 L10.5 13 L12 13Z', 'none', 1.8) + pa('M20 20 L25 20 C27 20 27 16 25 16 L25 14 C25 11.5 21.5 11.5 21.5 14 L21.5 17 L20 17Z', 'none', 1.8) +
      [[12, 12], [20, 14], [13, 20], [19, 22], [8, 11], [24, 14], [16, 8]].map(([x, y]) => ln(x - 1, y, x + 1, y, '#f6efd0', 1)).join('') + ci(16, 4.5, 2.3, '#f08aa8', 1.2) + ci(16, 4.5, 0.9, '#ffe27a', 0),
    money_bag: () => shadow() + pa('M10 9 C6 14 3 19 5 24 C7 28 25 28 27 24 C29 19 26 14 22 9Z', '#b99a58') + pa('M7 17 C6 20 7 24 10 26 C8 23 8 19 9 15Z', '#d9c07c', 0) + pa('M25 17 C26 21 25 25 22 26.5 C24 24 24.5 20 23 15Z', '#8a6e34', 0) + pa('M10 9 C6 14 3 19 5 24 C7 28 25 28 27 24 C29 19 26 14 22 9Z', 'none', 1.8) + pa('M10 9 L8.5 4.5 L12.5 6.5 L16 3.5 L19.5 6.5 L23.5 4.5 L22 9Z', '#b99a58') + rc(10, 8.6, 12, 3.2, '#b3242a', 1.2, 1.5) +
      '<text x="16" y="23.6" font-family="monospace" font-weight="900" font-size="12" text-anchor="middle" fill="#2c4a22" stroke="#e9f3d8" stroke-width=".6">$</text>',
    crate: () => shadow() + rc(4, 7, 24, 21, '#b98a4e', 1, 1.8) + rc(4, 7, 24, 5, '#d4a468', 1, 1.8) + ln(4, 17, 28, 17, '#7a5426', 1.2) + ln(4, 23, 28, 23, '#7a5426', 1.2) + pa('M6 9 L26 26', 'none', 1.6, '#7a5426') + pa('M26 9 L6 26', 'none', 1.6, '#7a5426') + [[4, 7], [24, 7], [4, 24], [24, 24]].map(([x, y]) => rc(x, y, 4, 4, '#4a4f55', 0.6, 1.2)).join('') + rc(13, 15, 6, 5, '#d6a727', 1, 1.4) + ci(16, 17.5, 0.9, I, 0),
    minion_crate: () => shadow() + rc(4, 7, 24, 21, '#6f9fd6', 1, 1.8) + rc(4, 7, 24, 5, '#9cc2ee', 1, 1.8) + ln(4, 17, 28, 17, '#3f6aa0', 1.2) + [[4, 7], [24, 7], [4, 24], [24, 24]].map(([x, y]) => rc(x, y, 4, 4, '#4a4f55', 0.6, 1.2)).join('') + ci(12.5, 20, 2.2, '#ffffff', 1.2) + ci(19.5, 20, 2.2, '#ffffff', 1.2) + ci(13, 20.2, 0.9, I, 0) + ci(20, 20.2, 0.9, I, 0) + pa('M13 24 C15 25.5 17 25.5 19 24', 'none', 1.2) + pa('M16 7 L16 3 M13 3 L19 3', 'none', 1.6),
    crate_tier2: () => shadow() + rc(4, 7, 24, 21, '#9a6a3c', 1, 1.8) + rc(4, 7, 24, 5, '#c28a4e', 1, 1.8) + rc(4, 15, 24, 3.4, '#d6a727', 0, 1.4) + rc(13, 7, 6, 21, '#d6a727', 0, 1.4) + [[4, 7], [24, 7], [4, 24], [24, 24]].map(([x, y]) => rc(x, y, 4, 4, '#ffe27a', 0.6, 1.2)).join('') + spark(16, 16.6, 4.2, '#fff3b0') + ci(16, 16.6, 1.1, '#d6a727', 0),
    rake: () => shadow() + ln(26, 3, 12, 22, I, 4.2) + ln(26, 3, 12, 22, '#a8723c', 2.4) + ln(25, 4.5, 13, 21, '#d4a468', 0.9) +
      pa('M3 21 L21 27', 'none', 4.2, I) + pa('M3 21 L21 27', 'none', 2.2, '#8a929a') + [[4.5, 21.6], [8.2, 22.8], [12, 24.1], [15.8, 25.4], [19.6, 26.6]].map(([x, y]) => pl([[x - 1.1, y - 0.2], [x + 1.1, y + 0.2], [x + 0.4, y + 4.2]], '#8a929a', 1.2)).join(''),
    bat: () => shadow() + pa('M26 4 L28 6 L11 23 C9 25 6 27 4.5 27.5 C5 26 7 23 9 21Z', '#c28a4e') + pa('M26 4 L28 6 L24 10 L22 8Z', '#e0b270', 0) + pa('M9 21 L11 23 C9 25 6 27 4.5 27.5 C5 26 7 23 9 21Z', '#2a2d31') + pa('M26 4 L28 6 L11 23 C9 25 6 27 4.5 27.5 C5 26 7 23 9 21Z', 'none', 1.8) + ln(12, 18, 14.5, 20.5, '#7a5426', 1) + ln(14.5, 15.5, 17, 18, '#7a5426', 1),
    dull_knife: () => shadow() + pa('M26 3 C27 12 20 19 13 21 L10 18 C12 12 18 6 26 3Z', '#aeb7bf') + pa('M26 3 C24 6 19 11 14 17 L13 21 L10 18Z', '#8a929a', 0) + pa('M26 3 C25.5 6 24 8 22 10 C23 7 24.5 5 26 3Z', '#e6ecf0', 0) + pa('M26 3 C27 12 20 19 13 21 L10 18 C12 12 18 6 26 3Z', 'none', 1.8) + ln(14, 17, 19, 11, '#6a727a', 1) + rc(7.5, 17, 7, 3, '#4a4f55', 1, 1.4, 45) + pa('M5 26 L10 21 L12 23 L7 28Z', '#7a4f26') + ci(8.5, 24.5, 0.8, '#d6a727', 0),
    thruster: () => shadow() + rc(5, 11, 14, 10, '#7f8890', 2, 1.8) + rc(5, 11, 14, 3, '#d5dbe0', 1, 0) + pa('M19 12 L26 8 L26 24 L19 20Z', '#4a5158') + pa('M19 12 L26 8 L26 11 L19 14.5Z', '#6a737b', 0) + pa('M19 12 L26 8 L26 24 L19 20Z', 'none', 1.8) + rc(5, 11, 14, 10, 'none', 2, 1.8) + pa('M26 12 C31 13 31 19 26 20 C28 17 28 15 26 12Z', '#ff9a2a') + pa('M26 14 C29 15 29 17.5 26 18.4Z', '#ffe27a', 0) + ln(8, 16, 16, 16, '#3a424a', 1.2) + ci(8, 14, 0.8, '#ff5a4f', 0),
    chicken_bait: () => shadow() + pa('M5 17 C5 24 10 28 16 28 C22 28 27 24 27 17Z', '#a8723c') + el(16, 17, 11, 3.6, '#7a4f26', 0, 1.8) + pa('M5 17 C5 24 10 28 16 28 C22 28 27 24 27 17', 'none', 1.8) + ln(7, 21, 25, 21, '#7a4f26', 1) +
      [[10, 15], [14, 14], [18.5, 15], [22, 14.2], [12, 16.5], [20, 16.6]].map(([x, y], i) => el(x, y, 1.9, 1.2, i % 2 ? '#f0cf6a' : '#e0a82e', (i * 37) % 60 - 30, 1)).join('') + pa('M20 12 C24 4 27 4 28 3 C27 7 25 10 22 12Z', '#e84a3a') + ln(22, 11, 27, 4, '#a82a1c', 0.9),
    illegal_shotgun_parts: () => shadow() + rc(2, 8, 20, 5, '#4a5158', 1.5, 1.8) + rc(2, 8, 20, 1.8, '#8a929a', 0, 0) + pa('M20 14 L30 12 L30 22 L24 24 L22 21Z', '#8a5a34') + pa('M20 14 L30 12 L30 15 L21 17Z', '#b88255', 0) + pa('M20 14 L30 12 L30 22 L24 24 L22 21Z', 'none', 1.8) + rc(5, 17, 11, 7, '#6a737b', 1, 1.8) + ci(8, 20.5, 1.4, '#c07236') + ci(13, 20.5, 1.4, '#c07236') + ci(26, 17, 1, '#d6a727', 0) + pa('M3 11 L21 11', 'none', 1, '#2a2f34') + spark(5, 27, 2, '#ffd23a'),
    powerhouse_blueprint: () => blueprint('#2f6fb8', '#7db4ff', 'M8 20 L20 20 L20 17 L26 17 L26 22 L8 22Z M10 20 L10 24'),
    tetanus_spitter_blueprint: () => blueprint('#3f8a3a', '#9ae28a', 'M8 20 L18 20 L18 17 L26 17 L26 20 L22 20 L22 23 L8 23Z M24 17 L24 14')
  };
  function blueprint(base, line, glyph) {
    return shadow() + pa('M5 6 L25 6 C27 6 27 10 25 10 L25 25 C25 28 22 28 20 28 L7 28 C5 28 5 24 7 24 L7 10 C5 10 5 6 5 6Z', base, 1.8) +
      pa('M7 10 L25 10', 'none', 1, line) + ln(7, 14, 25, 14, line, 0.6) + ln(7, 18, 25, 18, line, 0.6) + ln(11, 10, 11, 26, line, 0.6) + ln(16, 10, 16, 26, line, 0.6) + ln(21, 10, 21, 26, line, 0.6) +
      pa(glyph, 'none', 1.2, '#ffffff') + rc(4, 4, 24, 3.6, '#d9d2bd', 1.6, 1.6) + rc(4, 24.4, 24, 3.6, '#d9d2bd', 1.6, 1.6) + rc(13, 3, 6, 5, '#b3242a', 1, 1.3);
  }

  const SVG = {}; for (const k in ICONS) SVG[k] = wrap(ICONS[k]());
  CE.itemIcons = SVG;

  /* wrap the ore icon installer so these ids are covered too */
  const prevInstall = CE.installItemIcons;
  CE.installItemIcons = function () {
    let n = prevInstall ? prevInstall.apply(this, arguments) : 0;
    try {
      for (const id in SVG) {
        if (typeof SVGS !== 'undefined' && SVGS[id] !== SVG[id]) { SVGS[id] = SVG[id]; n++; }
        if (typeof itemData !== 'undefined' && itemData[id] && itemData[id].icon !== SVG[id]) { itemData[id].icon = SVG[id]; n++; }
      }
    } catch (e) { console.warn('V7.96 item icons', e); }
    return n;
  };

  /* ------------------------------------------------------------ held items */
  const imgs = new Map();
  function imgFor(id) {
    let e = imgs.get(id); if (e) return e.ok ? e.img : null;
    const svg = (SVG[id] || (CE.itemArt && CE.itemArt.ART[id] && CE.itemArt.svgFor(id)) || '');
    if (!svg) { imgs.set(id, { ok: false }); return null; }
    const im = new Image(); e = { img: im, ok: false }; imgs.set(id, e);
    im.onload = () => { e.ok = true; };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="96" height="96" '));
    return null;
  }
  CE.itemImage = imgFor;
  const NO_HAND = new Set(['crate', 'minion_crate', 'crate_tier2', 'furnace', 'anvil',                       // placed / opened, not carried visibly
    'gun', 'shotty', 'slugger', 'slugger_pro', 'scrapshot', 'quicksilver', 'sidecover', 'webshot', 'bullflesh', // weapons already have held models
    'rake', 'dull_knife', 'thruster', 'bat', 'powerhouse', 'tetanus_spitter']);
  function held(g, item, p) {
    const id = item && item.id; if (!id || !p) return;
    if (!SVG[id] && !(CE.itemArt && CE.itemArt.ART[id])) return;
    const im = imgFor(id); if (!im) return;
    const t = performance.now() / 1000, mv = p.isMoving ? 1 : 0;
    const bob = Math.sin(t * 9) * 0.8 * mv + Math.sin(t * 2.2) * 0.4;
    const sz = CE.itemArt && CE.itemArt.ART[id] ? 15 : 16;
    g.save(); g.translate(22, 4 + bob * 0.6);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(1.5, 2.2, sz * 0.38, sz * 0.26, 0, 0, Math.PI * 2); g.fill();
    g.rotate(Math.PI / 2 + Math.sin(t * 1.7) * 0.05);
    g.imageSmoothingEnabled = true; g.drawImage(im, -sz / 2, -sz / 2, sz, sz);
    g.restore();
  }
  CE.wrapGlobal('__sfDrawHandheldWeapon', prev => function (g, item, p) {
    const out = prev.apply(this, arguments);
    try { if (item && !NO_HAND.has(item.id) && !(CE.weaponIds && CE.weaponIds.includes(item.id))) held(g, item, p); } catch (_) { }
    return out;
  });
})();
