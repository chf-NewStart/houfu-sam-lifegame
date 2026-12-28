// Fifteen patrons, followed by five player portraits. Use one local atlas.
Art.face = i => {
  const x = i % 5 * 25, y = Math.floor(i / 5) * 100 / 3;
  return `<span aria-hidden="true" class="avatar" style="background-position:${x}% ${y}%"></span>`;
};
