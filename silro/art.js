// Vectors stay sharp at both chip size and the tiny prices on a phone.
(() => {
  const paths = {
    sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
    mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
    undo:'M8 4 2 10l6 6M3 10h11a6 6 0 1 1 0 12',
    hint:'M9 18h6m-5 3h4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7M10 8c0-1 .8-2 2-2',
    rules:'M12 6c-3-2-6-2.5-10-2v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2v15',
    plus:'M12 4v16M4 12h16',
    copy:'M9 9h12v12H9zM5 15H3V3h12v2',
    check:'m4 12 5 5L20 6',
    back:'m15 6-6 6 6 6',
    next:'m9 6 6 6-6 6',
    close:'M6 6l12 12M18 6 6 18',
    reserve:'M6 3h12v18l-6-4-6 4Z',
    stack:'m12 2 10 5-10 5L2 7zm-10 10 10 5 10-5M2 17l10 5 10-5',
    trophy:'M6 3h12v5c0 5-3 7-6 7s-6-2-6-7zM6 5H2c0 4 2 6 5 6m11-6h4c0 4-2 6-5 6m-5 4v5m-4 1h8',
    time:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
    chart:'M4 21v-7m8 7V3m8 18V9',
    target:'M20 12a8 8 0 1 1-8-8m3 8a3 3 0 1 1-3-3m0 3 9-9m-5 5V4l4-3 0 3h3l-3 4Z',
    ship:'M12 2v14M10 4l-7 10h7zm4 1q5 4 6 9h-6zM2 17h20l-4 4H6Z',
    wheel:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 1v22M1 12h22M4 4l16 16M4 20 20 4M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    anchor:'M12 7v15M7 10h10M2 13q0 6 10 9 10-3 10-9m-3 3 3-3 1 4M5 16l-3-3-1 4M15 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 8 0 1 1 16 0Z',
    play:'M6 3v18l15-9Z',
    coins:'M18 9A8 8 0 1 1 2 9a8 8 0 0 1 16 0ZM22 11a9 9 0 0 1-11 11'
  };
  const icon = name => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`;
  const compass = `<svg class="compass" aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor">
    <circle cx="50" cy="50" r="36" stroke-width="2"/><circle cx="50" cy="50" r="32" stroke-dasharray="1 4"/>
    ${[0,90,180,270].map(a=>`<g transform="rotate(${a} 50 50)"><path d="m50 1-9 39L50 50l9-10Z" fill="#102131" stroke-width="1.8"/><path d="m50 1-9 39L50 50Z" fill="currentColor"/><path d="M59 40 78 22 60 41Z" stroke-width="3"/></g>`).join('')}
    <path d="M50 35 65 50 50 65 35 50Z" fill="#101c2b" stroke-width="2"/><path d="M50 41 59 50 50 59 41 50Z" fill="currentColor"/>
  </svg>`;
  // A single hump, raised chin and long stride carry the silhouette at phone size.
  // The folded silk sits over the saddlecloth, below the line of the hump.
  const camel = `<svg class="caravanMark" aria-hidden="true" focusable="false" viewBox="0 0 104 90">
    <defs>
      <linearGradient id="silroOchre" x2=".24" y2="1">
        <stop stop-color="#ffedbb"/><stop offset=".48" stop-color="#edbc6c"/>
        <stop offset="1" stop-color="#d99b50"/>
      </linearGradient>
    </defs>
    <path fill="#d7994f" d="M21 41l10 1-4 15q-1 3 1 8l4 13q5 1 5 6H27l-6-20-3-5zM53 42l8 2-4 17-6 17q4 2 4 6H44l1-6 5-21z"/>
    <path d="M17 27C6 29 13 46 4 50Q3 56 2 58C10 56 11 48 12 39L17 33Z" fill="#ebba68"/>
    <path fill="url(#silroOchre)" d="M12 34Q13 25 21 23C29 21 30 10 41 10S55 25 62 27C73 31 68 7 79 8L77 2Q83 2 85 7Q91 5 96 10L102 13Q104 17 100 19L92 18Q90 21 85 19C82 28 82 44 68 48L68 58Q68 62 71 66L77 79Q83 81 83 85H72L62 64Q59 62 60 58L58 49Q45 54 29 49L22 59Q21 63 17 65L10 79Q15 81 14 85H3L4 79L14 60Q16 57 17 49Q10 42 12 34Z"/>
    <path fill="#ffde96" d="M59 35Q71 41 75 23Q78 10 83 11C77 15 81 36 69 42Q62 44 59 35Z"/>
    <path fill="#56331e" d="M91 15l10 1-6 1zM85 10q4-2 5 1-3 4-5-1"/>
    <path fill="#a9463d" d="M23 27L59 28L56 43L41 53L26 45Z"/>
    <path fill="#f9d27c" d="M25 35L57 35L56 42L41 51L26 43Z"/>
    <path fill="#176369" d="M27 33H55L54 40L41 48L28 41Z"/>
    <path fill="#ffe1a0" d="M34 38L41 33L48 38L41 44Z"/>
    <path fill="#8e4233" d="M24 24Q23 20 28 20H53Q58 20 57 24L56 34H26Z"/>
    <path fill="#ef8162" d="M27 28H54Q59 30 54 33H27Q23 30 27 28"/>
    <path fill="#fff3cb" d="M26 20H53C58 20 58 26 53 26H28L29 24H52Q54 23 52 22H28Q24 22 26 26Q20 23 26 20"/>
    <path fill="#813226" d="M34 20H38V33H34ZM46 20H50V33H46Z"/>
  </svg>`;
  // The six goods share a 40-unit drawing grid. Keep their silhouettes legible
  // at price-tag size and their original indices in saved games.
  // Use one silhouette per good. Keep dark interior markings thick enough
  // to survive the small prices, with the light outlines against navy.
  const porcelain=`<symbol id="jewel0" viewBox="-1 -1 42 42">
      <path d="M14 3Q19 1 26 3L25 8C36 13 36 22 26 37Q20 39 14 37C5 22 4 14 15 8Z" fill="#fff6e3" stroke="#fffdf2" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M14 3Q20 5 26 3Q20 1 14 3M13 35Q20 37 27 35L26 37Q19 39 14 37" fill="#436482"/>
      <path d="M10 17C16 13 21 21 30 17M11 23C17 19 22 27 29 23" stroke="#b8553e" stroke-width="2.1" stroke-linecap="round" fill="none"/>
    </symbol>`;

  const glass=`<linearGradient id="glassBlue" x2=".2" y2="1">
      <stop stop-color="#acefff"/><stop offset=".44" stop-color="#45bef6"/>
      <stop offset=".84" stop-color="#1868c3"/><stop offset="1" stop-color="#51dbed"/>
    </linearGradient>
    <radialGradient id="glassRoundel" cx=".32" cy=".24" r=".8">
      <stop stop-color="#e6ffff"/><stop offset=".4" stop-color="#77dbfc"/><stop offset="1" stop-color="#2072c4"/>
    </radialGradient>
    <symbol id="jewel1" viewBox="-1 -1 42 42">
      <path d="M14 30L13 34Q20 36 27 34L26 30" fill="#409dde" stroke="#aff4ff" stroke-width="2"/>
      <path d="M2 9C1 25 9 32 20 32C31 32 39 25 38 9Z" fill="url(#glassBlue)" stroke="#b2f4ff" stroke-width="2.2"/>
      <ellipse cx="20" cy="9" rx="18" ry="3.6" fill="#175cad" stroke="#cffaff" stroke-width="2.2"/>
      <path d="M6 9Q10 6 27 8Q14 8 6 10Z" fill="#6ecdf7"/>
      <g fill="url(#glassRoundel)" stroke="#10599c" stroke-width="1.35">
        <ellipse cx="8.4" cy="18.4" rx="3.6" ry="4.8" transform="rotate(-17 8.4 18.4)"/>
        <circle cx="20" cy="20.4" r="5.5"/>
        <ellipse cx="31.6" cy="18.4" rx="3.6" ry="4.8" transform="rotate(17 31.6 18.4)"/>
      </g>
      <path d="M13 26Q18 30 27 27Q20 32 13 26" fill="#a2efff"/>
    </symbol>`;

  const tea=`<symbol id="jewel2" viewBox="-1 -1 42 42">
      <g stroke="#baf0ad" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
        <path d="M18 23C15 13 22 4 37 3C35 17 28 23 18 23ZM16 31Q2 31 2 13C13 14 19 23 16 31Z" fill="#51cb83"/>
        <path d="M16 38Q14 28 20 20" fill="none" stroke-width="3.3"/>
      </g>
      <path d="M17 24Q21 15 32 8Q24 18 17 24M17 33L7 19Q15 24 17 33" fill="#09664a"/>
    </symbol>`;

  const spice=`<symbol id="jewel3" viewBox="-1 -1 42 42">
      <path d="M19 17Q20 5 12 2M18 10Q30 10 35 18" fill="none" stroke="#ffe0a8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M18 11Q22 0 35 2Q31 13 18 11Z" fill="#ffb083" stroke="#ffdcbd" stroke-width="1.5"/>
      <g fill="#e94e3d" stroke="#ffaf92" stroke-width="1.8">
        <circle cx="11" cy="18" r="6"/><circle cx="21" cy="18" r="6"/>
        <circle cx="8" cy="28" r="6"/><circle cx="17" cy="33" r="5.5"/>
        <circle cx="19" cy="25" r="6"/><circle cx="30" cy="23" r="6"/>
      </g>
      <path d="M10 16h.1M20 16h.1M7 26h.1M18 23h.1M29 21h.1" stroke="#8e2025" stroke-width="2.8" stroke-linecap="round"/>
    </symbol>`;

  const gemStone=`<symbol id="jewel4" viewBox="-1 -1 42 42">
      <path d="M2 15L10 5H30L38 15L20 36Z" fill="#bd8bed" stroke="#f1daff" stroke-linejoin="round" stroke-width="2.3"/>
      <path d="M3 15H37M10 5L13 15L20 35L27 15L30 5M13 15L20 5L27 15" stroke="#74439b" stroke-width="1.8" stroke-linejoin="round" fill="none"/>
      <path d="M6 13L10 8L11 13ZM16 14L20 8L24 14Z" fill="#fff2ed"/>
    </symbol>`;

  const silk=`<linearGradient id="silkRod" x2="0" y2="1">
      <stop stop-color="#613622"/><stop offset=".35" stop-color="#ce9f76"/><stop offset=".62" stop-color="#875337"/><stop offset="1" stop-color="#462216"/>
    </linearGradient>
    <linearGradient id="silkSheen" gradientUnits="userSpaceOnUse" x1="5" y1="12" x2="34" y2="25">
      <stop stop-color="#f9e4bb"/><stop offset=".17" stop-color="#ffefd5"/>
      <stop offset=".34" stop-color="#c49464"/><stop offset=".45" stop-color="#e6c390"/>
      <stop offset=".59" stop-color="#fff3d9"/><stop offset=".79" stop-color="#b78457"/>
      <stop offset=".88" stop-color="#dfbf8e"/><stop offset="1" stop-color="#f4d9ad"/>
    </linearGradient>
    <symbol id="jewel5" viewBox="-1 -1 42 42">
      <rect x="0" y="4.5" width="40" height="6" rx="1.9" fill="url(#silkRod)" stroke="#f4c794" stroke-width="1.1"/>
      <path d="M6 5Q6 4 8 4H32Q34 4 34 6C34 14 36 27 39 35C32 39 25 33 20 35C14 37 7 35 1 33Q5 22 6 5Z" fill="url(#silkSheen)" stroke="#ffe9c6" stroke-linejoin="round" stroke-width="1.6"/>
      <path d="M7 6Q18 4 33 6Q30 8 7 6M7 29Q11 14 21 9Q12 17 7 29M18 33Q21 20 31 12Q23 22 18 33" fill="#fff8e9"/>
    </symbol>`;
  const goods=[porcelain,glass,tea,spice,gemStone,silk];
  document.body.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" style="position:absolute;width:0;height:0"><defs>${goods.join('')}</defs></svg>`);
  const gem = i => `<svg class="gem g${i}" aria-hidden="true" viewBox="-1 -1 42 42"><use href="#jewel${i}"/></svg>`;
  // Keep the ivory centre visible even on a tiny patron nameplate.
  const patronSeal = `<svg class="ico patronSeal" aria-hidden="true" viewBox="0 0 32 32">
    <path d="M16 1 20.4 5.5 26.6 5.4 26.5 11.6 31 16 26.5 20.4 26.6 26.6 20.4 26.5 16 31 11.6 26.5 5.4 26.6 5.5 20.4 1 16 5.5 11.6 5.4 5.4 11.6 5.5Z" fill="currentColor"/>
    <circle cx="16" cy="16" r="9.4" fill="#652a40"/>
    <circle cx="16" cy="16" r="6.2" fill="#e1b490"/>
    <circle cx="15.3" cy="15.1" r="5.4" fill="#fff0d6"/>
    <circle cx="13.8" cy="13.5" r="2.1" fill="#fff"/>
  </svg>`;
  window.Art={icon,gem,compass,camel,patronSeal};
})();
