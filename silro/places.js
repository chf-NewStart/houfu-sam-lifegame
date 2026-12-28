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
  Art.place = art => illustrations[art];
})();
