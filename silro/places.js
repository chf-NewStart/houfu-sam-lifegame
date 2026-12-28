// Each suit has a four-by-four picture sheet. Keep art IDs fixed across releases.
(() => {
  const sheets = [
    [ // Pearl
      [12, 'Porcelain Tea House'], [17, 'Pearl Fishery'], [22, 'Paper Makers'], [27, 'Cotton Field'],
      [32, 'Snow Road'], [37, 'Kite Makers'], [42, 'Treasure Chest'], [43, 'Battened Sails'],
      [48, 'Caravan Court'], [53, 'Scroll Library'], [58, 'Dyeworks'], [63, 'Steam Baths'],
      [64, 'Great Stupa'], [69, 'Silk Palace'], [74, 'Citadel'], [79, 'Dragon Court'],
    ],
    [ // Sapphire
      [13, 'Ferry Landing'], [18, 'Stonecutters'], [23, 'Pottery Courtyard'], [28, 'Canal Hamlet'],
      [33, 'Moon Lake'], [38, 'Compass House'], [9, 'Crystal Mine'], [44, 'Lateen Crossing'],
      [49, 'Four Winds'], [54, 'Canvas Wagon'], [59, 'Porcelain Kiln'], [4, 'Caravan'],
      [65, 'Lotus Shrine'], [70, 'Star Tower'], [75, 'Canyon City'], [0, 'Azure Palace'],
    ],
    [ // Emerald
      [14, 'Bamboo Grove'], [19, 'Mulberry Orchard'], [24, 'Herbalist'], [29, 'Rice Terraces'],
      [34, 'Melon Farm'], [39, 'Jade Carver'], [11, 'Tea Garden'], [45, 'Freight Quay'],
      [50, 'River Mill'], [55, 'Salt Pans'], [60, 'Bell Quarter'], [5, 'Silk Bridge'],
      [66, 'Fortress'], [71, 'Sky Temple'], [76, 'Mausoleum'], [1, 'Observatory'],
    ],
    [ // Ruby
      [15, 'Lantern Lane'], [20, 'Pomegranate Stall'], [25, 'Copper Forge'], [30, 'Saddle Shop'],
      [35, 'Pepper Rack'], [40, 'Beacon Hill'], [8, 'Silk Market'], [46, 'Steppe Well'],
      [51, 'Stone Theatre'], [56, 'Hanging Cloister'], [61, 'Fountain Walk'], [6, 'Aqueduct'],
      [67, 'Great Library'], [72, 'Grand Mosque'], [77, 'Great Wall'], [2, 'Jade Pass'],
    ],
    [ // Amethyst
      [16, 'Spice Scales'], [21, 'Dye House'], [26, 'Silk Loom'], [31, 'Incense Shrine'],
      [36, 'Vineyard'], [41, 'Lute Makers'], [10, 'Gem Workshop'], [47, 'Relay Stables'],
      [52, 'Felt Camp'], [57, 'Rope Crossing'], [62, 'Lift Nets'], [7, 'Oasis'],
      [68, 'Royal Gardens'], [73, 'Temple Gate'], [78, 'Stone Lions'], [3, 'Pagoda'],
    ],
  ];
  const illustrations = [];
  Art.names = [];
  sheets.forEach((sheet, suit) => sheet.forEach(([art, name], slot) => {
    Art.names[art] = name;
    const x = slot % 4 * 100 / 3;
    const y = Math.floor(slot / 4) * 100 / 3;
    illustrations[art] = `<span class="artwork" aria-hidden="true"><span class="scene scene${suit}" data-art="${art}" style="background-position:${x}% ${y}%"></span></span>`;
  }));

  // Each additional location is an original, self-contained miniature. A
  // local SVG image scopes the paint servers to one scene, even when a card
  // is shown in the market, a dialog and a replay at the same time.
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  const path = (fill, d, stroke='none', width=1) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (stroke,d,width=1) => path('none',d,stroke,width);
  const gradient = (id, stops, horizontal=false) =>
    `<linearGradient id="${id}" x2="${horizontal?1:0}" y2="${horizontal?0:1}">${stops.split(' ').map((color,i,all)=>
      `<stop offset="${i/(all.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`;
  const cloud = (x,y,scale=1) => `<path transform="translate(${x} ${y}) scale(${scale})" opacity=".75" fill="#fff3d1"
    d="M0 0q2-3 9-3Q10-7 17-6C17-15 28-16 31-10q6-3 8 4Q43-7 45-3q11 0 15 3ZM23 3h19l-14 1z"/>`;
  const bloom = (x,y,r,fill) => `<g transform="translate(${x} ${y}) scale(${r})">
    ${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0Q-5-4-2-6L0-8 2-6Q5-3 0 0Z" fill="${fill}" stroke="#61341d" stroke-width=".5"/>`)}
    <circle r="1.8" fill="#f5b757" stroke="#60361e" stroke-width=".5"/></g>`;
  const peak = `<path fill="#314f64" opacity=".64" d="M0 40L13 34 21 37 45 16 65 34 72 30 97 44 120 26V70H0Z"/>
    <path fill="#fff6d9" opacity=".83" d="M27 32L45 16 62 32 49 25 47 29 44 22 41 29 39 27Z"/>`;
  const gold = '#f9cf78', ink = '#321d22';
  function miniature(art,name,sky,paint) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 120 120"
      stroke-linecap="round" stroke-linejoin="round">
      <defs>${gradient('sky',sky)}
        ${gradient('metal','70401e eab65c fff5ac c18034 643318',true)}
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".37" numOctaves="3" stitchTiles="stitch"/>
          <feColorMatrix values="2.1 0 0 0 -.54  2.1 0 0 0 -.56  2.1 0 0 0 -.60  0 0 0 0 1"/>
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H120V120H0Z"/>
      ${paint}
      <rect width="120" height="120" filter="url(#grain)" opacity=".26" style="mix-blend-mode:overlay"/>
    </svg>`;
    const source = encodeURIComponent(svg.replace(/\s+/g,' ')).replaceAll("'",'%27');
    Art.names[art] = name;
    illustrations[art] = `<span class="artwork" aria-hidden="true"><span class="scene scene${art%5}" data-art="${art}" style="background-image:url('data:image/svg+xml,${source}');background-size:cover"></span></span>`;
  }

  miniature(80,'Silk Fans','516b7c f0e2c9 ded6bb 543530',`
    ${cloud(4,27)}${peak}
    ${path('#77462c','M0 32Q19 18 27 0H21Q14 13 0 14ZM0 73L120 62V120H0Z',ink,2)}
    ${bloom(17,15,1.35,'#c54e46')}${bloom(30,5,1.1,'#fde6d2')}
    <g transform="rotate(-8 57 88)">
      ${repeat(16,i=>`<g transform="rotate(${i*8-60} 57 88)">
        ${path(i%2?'#fbf1da':'#ddc7a6','M57 90 51.6 13 57 11 62.4 13Z','#795634',.65)}
        ${path('#92703d','M56 100 56.3 57 55 55 59 55 57.7 57 58 100Z',ink,.55)}
        ${line('#fcfcf6','M57 14V52',.8)}${line('#b48a47','M52 17 57 15 62 17',1.3)}
      </g>`)}
      ${line(ink,'M18 54Q33 42 52 44T85 31M34 46L46 31 58 25M54 44L63 37M42 35L42 27',1.65)}
      ${[[29,46,.9],[36,40,.61],[42,29,1],[52,26,.6],[58,42,.85],[67,36,.95],[77,36,.55],[49,47,.65]].map(([x,y,r],i)=>bloom(x,y,r,i%3?'#b53a35':'#ea8078')).join('')}
      ${line('#523220','M-16 51L67 94M48 94L130 46',3.7)}
      <circle cx="57" cy="88" r="4" fill="url(#metal)" stroke="${ink}"/>
      ${line('#962f28','M56 90q-9 13-4 22',2)}
    </g>`);

  miniature(81,'Glass Ewer','154887 66bfd9 f7dda0 40758a',`
    <defs>${gradient('blue','102951 1d65a6 7cdff2 2275b6 123c82 136aae 97e6f5',true)}</defs>
    ${cloud(0,28,.8)}${cloud(62,17,1.1)}
    ${path('#347088','M0 36L19 43 37 39 65 46 88 44 112 36 120 38V74H0')}
    ${repeat(11,i=>`<path transform="translate(${i*12} ${42+i%4*3})" fill="#ebdfc0" stroke="#715946" d="M0 24V3Q5-9 11 3V24M3 15V7H6V15Z"/>`)}
    ${path('#2e85a5','M0 58H120V91H0Z')}${line('#a8deee','M1 60H24M11 64H44M80 69H119M95 62H112M0 72H25',1.4)}
    ${path('#937358','M0 81L120 76V120H0Z',ink,1.6)}
    ${line('#123060','M66 41C104 4 115 63 78 70',9)}
    ${line('#69cddd','M66 40C104 3 115 62 78 69',4)}
    ${line('#e8fdff','M78 30C95 20 103 36 97 50',1.4)}
    ${path('url(#blue)','M40 15Q54 21 69 16L65 22Q60 36 72 43C99 58 91 87 73 92L77 98H31L37 92C18 85 14 55 40 42Q49 36 46 26Q44 20 30 17L23 9Q32 14 40 15Z','#102d52',2.1)}
    ${line('#b7f7f6','M26 11Q44 21 68 17M38 89Q58 97 74 89M46 26Q51 28 62 26',1.6)}
    ${line(gold,'M39 43Q54 48 72 43M43 40Q54 44 68 40M22 61Q55 72 87 60M22 74Q55 85 87 73',1.6)}
    ${repeat(7,i=>`<path transform="translate(${25+i*9.6} ${69+4*Math.sin(i*Math.PI/6)})" fill="#094e8d" stroke="${gold}" d="M-4 0 0-5 4 0 0 5Z"/>`)}
    ${path('#d4ffff','M28 60Q33 47 45 47 37 52 36 60ZM47 27L49 38 51 35 50 28ZM75 48Q85 53 83 59Z')}`);

  const leaves = repeat(19,i=>`<g transform="translate(${27+(i*29%65)} ${40+i%5*4}) rotate(${(i*47%132)-66}) scale(${.7+(i%3)*.23})">
    ${path(['#2f6c38','#719935','#4b7c24','#93ac3e'][i%4],'M0 7Q-13-9 2-27Q11-11 0 7Z','#163927',1.2)}
    ${line('#c5d764','M0 3L1-23M0-4L5-10M0-9L-4-15',.95)}</g>`);
  miniature(82,'Spring Harvest','448272 fde9a8 86a74b 193c36',`
    ${cloud(9,21)}${peak}
    ${path('#456c39','M0 35Q34 61 70 41T120 33V120H0')}
    ${line('#c6cc69','M0 41Q28 61 78 45T126 39M0 52Q42 71 86 53T126 48M0 65Q42 84 86 66T126 59',3)}
    ${line('#4e321c','M19 62C20-12 105-11 101 65',6)}
    ${line('#c29d4c','M19 62C20-12 105-11 101 65',3)}
    <ellipse cx="60" cy="55" rx="45" ry="18" fill="#4f3119" stroke="#e4b560" stroke-width="4"/>
    ${leaves}
    ${path('#905d28','M15 55Q60 75 105 55L94 94Q59 109 26 94Z',ink,2)}
    ${repeat(8,i=>line(i%2?'#d99b47':'#5d3a29',`M${17+i*1.3} ${59+i*4.6}q${43-i*1.3} 19 ${86-i*2.6} 0`,2))}
    ${repeat(12,i=>line('#6b4123',`M${19+i*7.4} ${58+8*Math.sin(i*Math.PI/11)}l${9-i*1.6} 36`,2))}
    ${line('#e9b159','M14 55Q60 75 106 55M24 92Q59 108 96 92',4)}
    ${line('#fff1ab','M14 54Q60 74 106 54',1)}`);

  miniature(83,'Lacquer Box','3a161c b44c38 743020 311525',`
    <defs>${gradient('box','571c20 d13b27 fc6b37 971622 4a1320',true)}</defs>
    ${repeat(7,i=>line('#53202a',`M${i*21} 0L${i*21-4} 76`,4))}
    ${line('#320e14','M0 17Q24 12 43-1M21 12L40 25M120 8L94 32',3)}
    ${bloom(26,12,.95,'#fcdfba')}${bloom(96,28,1.18,'#eb9f63')}
    <g transform="rotate(8 59 55)">
      ${path('url(#box)','M16 41V81C16 104 104 104 104 81V41Z',ink,2)}
      ${line('#42101a','M16 54C16 76 104 76 104 54',6)}
      ${line(gold,'M16 55C16 77 104 77 104 55M16 49C16 71 104 71 104 49M16 75C16 97 104 97 104 75',1.7)}
      <ellipse cx="60" cy="40" rx="45" ry="21" stroke="${ink}" stroke-width="2" fill="#bd3724"/>
      <ellipse cx="60" cy="40" rx="40" ry="17" stroke="${gold}" stroke-width="2" fill="#7d0b1c"/>
      <g transform="translate(60 40) scale(1 .46)">
        ${repeat(12,i=>`<path transform="rotate(${i*30})" fill="${gold}" stroke="#944528" d="M0 0Q-14-22 0-34 14-22 0 0Z"/>`)}
        ${bloom(0,0,2.1,'#ec4d31')}
      </g>
      ${repeat(7,i=>bloom(21+i*13,70+10*Math.sin(Math.PI*i/6),.85,gold))}
    </g>`);

  miniature(84,'Fig Orchard','735477 fde6c4 865584 372642',`
    ${cloud(35,25,1.3)}${line('#422635','M-2 62Q42 8 98 9L122-1M74 10L72 29M17 42L23 10',6)}
    ${repeat(6,i=>`<g transform="translate(${i*24} ${16+i%2*9}) rotate(${i*20-68})">
      ${path(i%2?'#475d39':'#829155','M0 0Q-4 7-19 9L-12 18-17 21-7 22-3 33 5 22 12 28 11 15 21 11 12 9Z',ink)}
      ${line('#beb76c','M0 0L-3 28M-2 16L-13 12M-1 10L11 12')}</g>`)}
    ${[[31,22,-9],[78,13,19],[63,34,1]].map(([x,y,r],i)=>`<g transform="translate(${x} ${y}) rotate(${r})">
      ${path('#738841','M-2 6L-4-5H1L3 6Z',ink)}
      ${path('#733e91','M-3 4C-4 20-27 20-24 43C-20 68 24 65 23 40C22 20 4 21 3 4Z','#361934',2)}
      ${path('#341945','M-17 53C-3 58 19 36 4 10Q29 31 20 48Q8 68-17 53')}
      ${line('#c68adb','M-18 40Q-21 29-5 19M-6 49Q-14 39-2 23',1.8)}
      ${i<2?'':path('#c54454','M0 14C-4 23-25 33-16 48C-8 59 14 56 17 44C20 32 3 25 0 14Z','#fcd5a5',4)+
        repeat(20,j=>`<circle cx="${Math.sin(j*2.4)*(j%6+5)}" cy="${29+j%11*2}" r="1.1" fill="#ffbd7c"/>`)}
    </g>`).join('')}`);

  // The second tier opens the view to landmarks along the route.
  const birds = line('#423338','M7 23q4-1 6 3 1-5 6-6M22 19q4 0 5 3 2-5 6-4M14 32q4-1 5 2 1-4 6-5',1.15);
  miniature(85,'Wind Towers','667e9a b9d6dd f4d9a8 b27f55',`
    ${cloud(40,23,1.6)}${birds}
    ${path('#a39383','M0 54L28 34 70 56 96 45 120 60V90H0')}
    ${[0,1].map(i=>`<g transform="translate(${i?74:25} ${i?26:11}) scale(${i?.78:1})">
      ${path('#f9efd7','M1 87V5L26 0 40 6V87Z','#54342a',1.5)}
      ${path('#a98f79','M26 0L40 6V87H26Z')}
      ${repeat(4,j=>path('#513a34',`M${4+j*5.3} 34v-23l1.8-4 1.8 4v23Z`))}
      ${line('#57412e','M-2 6L26 0 43 6M-2 37L26 34 43 37M-1 42L26 39 43 42M29 32V10M34 33V11',2)}
      ${line('#fff7e5','M1 36L26 33M1 41L26 38',2)}
    </g>`).join('')}
    ${path('#f2dfbc','M37 77Q37 55 60 51Q82 55 83 77M0 120V72L29 66 36 73H86L101 64 120 68V120Z','#684331',1.6)}
    ${path('#c0a384','M60 51Q77 60 66 73H84Q81 57 60 51')}
    ${line('#428392','M0 76L28 70 35 78H87L102 69 120 72',3)}
    ${repeat(8,i=>line('#ba9875',`M${25+i%3*6} ${45+i*2.5}h${4+i%4}M${75+i%2*6} ${56+i*1.6}h4`,.65))}
    ${line('#83613b','M60 51V42M57 47H63M39 69H80',1.2)}
    ${repeat(5,i=>path('#6c472f',`M${i*25+2} 104V92q0-7 8-10 8 3 8 10v12Z`,'#cead8c',2))}`);

  miniature(86,'Harbor Beacon','13418e 50aede 9edbe5 f7e0b7',`
    ${cloud(-24,32,1.4)}${cloud(61,42,1.3)}${birds}
    ${path('#2c6686','M0 64Q15 44 40 59T120 50V78H0Z')}
    ${path('#1e719f','M0 68H120V120H0Z')}
    ${line('#9bd1d6','M0 71H120M0 75H30M90 77H110M8 79H42',1.3)}
    ${path('#faf0c9','M38 89L47 30H71L79 88Z','#162f4c',2)}
    ${path('#717694','M61 32H71L79 88H64Z')}
    ${path('#143c87','M43 52L74 48 75 56 42 61ZM40 72L77 68 78 76 39 80Z')}
    ${path('#34375c','M45 36L39 31H79L73 36ZM46 30V15L58 7 72 15V30Z',ink,1.7)}
    ${path('#285faf','M40 17Q54 12 59 2Q63 12 79 17Z',ink,1.5)}
    ${path('#ffdd6c','M49 18H55V29H49ZM58 18H63V29H58ZM66 18H69V29H66Z')}
    ${line('#2b3044','M54 44v-3M59 66v-4M40 30v-6H78V30',2)}
    ${repeat(7,i=>line('#684832',`M${43+i*5} 24v6M${51+i%4*4} ${39+i*4}h3`,.8))}
    ${path('#28435a','M0 100L15 88 27 91 35 79 62 76 70 80 88 79 120 101V120H0Z',ink,1.4)}
    ${path('#90aeaf','M15 89L27 93 23 98ZM35 79L55 77 43 83 31 89ZM71 81L89 80 81 84Z')}
    ${path('#f4f6e7','M0 78Q9 94 26 87Q20 96 0 91M88 87Q112 95 120 81V96Q105 89 88 87')}`);

  const pine = (x,y,k) => `<g transform="translate(${x} ${y}) scale(${k})">
    ${path('#203f2d','M-2 64V51L-21 54-11 39-16 42-8 28-13 29-4 17-8 19 0 0 8 19 4 17 14 30 8 29 17 43 12 40 22 54 2 51V64Z','#1b312a')}
    ${path('#668336','M0 2L-1 14-6 17ZM-2 18L-4 26-10 28ZM-3 28L-5 36-14 40ZM-5 39L-8 47-18 52Z')}</g>`;
  miniature(87,'Hill Granary','51857a ffdc9f 88a73f 233c22',`
    ${cloud(-8,25,1.3)}${peak}
    ${pine(6,18,1.15)}${pine(28,33,.73)}${pine(96,17,.84)}
    ${path('#768835','M0 69L46 55 102 62 120 53V120H0Z')}
    ${line('#dbbb60','M0 80L101 68M3 85L115 71M5 91L120 76',2.5)}
    ${path('#d3944b','M23 68V39L61 38 75 18 95 35V68L63 76Z','#322516',2)}
    ${path('#774023','M62 42L94 38V66L62 76Z')}
    ${repeat(6,i=>line('#633521',`M23 ${44+i*4.2}l40 ${3+i*.5} 32-8`,1.25))}
    ${line('#432922','M25 42V82M56 44V87M66 44V87M90 41V75M27 48H53M28 53H51',3.6)}
    ${path('#94783a','M17 43L38 16 76 15 101 40 94 38 76 21 58 48Z',ink,2)}
    ${repeat(10,i=>line('#d8b55a',`M${38+3.7*i} 18l-17 ${21+i*.6}`,1.45))}
    ${line('#523720','M16 44L59 49 76 21 102 41M36 16L77 14',2.5)}
    ${line('#42301c','M58 49L76 29 96 43M76 30V44M67 41L80 40',2.4)}
    ${line('#382b1b','M29 25L69 24M25 31L64 32M19 38L61 40',1)}
    ${path('#382119','M71 71V49L85 46V68Z',gold,1.3)}
    ${line('#c8924f','M72 71L54 95M85 68L69 93M69 77L82 73M65 82L79 78',2)}
    ${pine(111,25,1.4)}${pine(0,32,1.3)}`);

  miniature(88,'Saffron Bazaar','c44e32 f8d493 b9552c 472018',`
    ${path('#b47047','M-4 26H32V44H41Q43 34 54 30Q66 34 68 44H88V22H120V90H0Z')}
    ${path('#82432a','M35 73V54Q54 28 73 54V73Z')}
    ${repeat(5,i=>line('#57311e',`M${9+i*24} 0l-4 62`,3.2))}
    ${path('#6f1920','M0 0H120V22Q76 43 0 20Z',ink,2)}
    ${repeat(9,i=>path(i%2?'#bf3420':'#f4b86a',`M${i*14-4} 0l-4 ${16+11*Math.sin(i*.4)}q6 14 14 0L${i*14+9} 0Z`,'#74352a'))}
    ${repeat(3,i=>`<g transform="translate(${i*38+21} ${i===1?24:4+i*3})">
      ${path(['#d88220','#d43d1b','#8d2012'][i],'M-28 62Q-15 54 0 27Q22 51 29 62Z','#793327',1.8)}
      ${path('#65131b','M0 28Q12 45-4 61H28Z')}
      ${line('#f9ba42','M-18 55L0 28M-10 49L-5 43',1.5)}
      ${repeat(14,j=>line('#ffbc65',`M${(j*13)%20-10} ${47+j%5*2}l1-.6`,.7))}
      ${path('#88372a','M-30 60Q-1 64 30 60Q24 86 0 85Q-24 86-30 60Z',ink,1.5)}
      ${line(gold,'M-30 61Q0 66 30 61M-26 68Q0 74 26 68',1.8)}
      ${repeat(7,j=>bloom(-17+j*5.7,75+(3-Math.abs(j-3)),.36,gold))}
    </g>`)}
    ${line('#55312a','M20 0V38M94 0V35',1.4)}
    ${[20,94].map(x=>`<g transform="translate(${x} 37)">${path('url(#metal)','M0-11 6-4 4 7 0 12-4 7-6-4Z',ink,1.5)}
      ${line('#763517','M-5-4H5M-4 6H4M0 12V18',1.5)}</g>`).join('')}`);

  miniature(89,'Twilight Court','472555 9254a3 fcad94 572659',`
    ${repeat(16,i=>`<circle fill="#ffefca" cx="${33+(i*19)%54}" cy="${16+(i*23)%43}" r="${i%2?.62:1}"/>`)}
    ${path('#fff0bf','M63 25C70 46 47 43 49 33C44 49 76 52 63 25')}
    ${cloud(36,57,.92)}
    ${path('#6d4079','M0 62L20 60 29 55 40 66 72 55 93 62 120 68V100H0')}
    ${path('#482555','M27 100V73H36V67H46Q42 56 60 47Q79 57 74 67H84V73H97V100Z','#351836',1.4)}
    ${line('#f3b879','M45 67H75M60 48V44M33 78H88',1.3)}
    ${path('#693869','M0 120V0H120V120H92V59Q92 31 60 18Q28 31 28 59V120Z','#2b1634',2)}
    ${line('#271332','M19 114V58Q20 25 60 9Q100 25 101 58V114',12)}
    ${line('#e7aa75','M27 114V58Q27 31 60 16Q93 31 93 58V114M12 115V58Q12 19 60 2Q108 19 108 58V115',1.7)}
    ${[[0,1],[120,-1]].map(([x,n])=>`<g transform="translate(${x} 0) scale(${n} 1)">
      ${[[53,12],[40,19],[30,27],[23,38],[19,51],[19,65],[19,79],[19,93]].map(([x,y])=>bloom(x,y,.72,'#ce87c6')).join('')}
      ${line('#e39867','M34 58V100M39 58V100',2.2)}
      ${path('#efbf73','M28 54H44L39 62H33Z',ink,1.2)}
      ${path('#291733','M39 93Q43 91 43 72Q49 86 46 96Z')}
    </g>`).join('')}
    ${path('#ed925a','M36 104L56 82H64L84 104Z')}
    ${line('#fdc8ab','M47 96H72M51 91H65M58 86H66',1.8)}`);


  Art.place = art => illustrations[art];
})();
