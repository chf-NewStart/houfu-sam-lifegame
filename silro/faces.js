// Repeated picks get their own face, in the same order as their seat names.
// Use the same mapping for the option preview, practice board and room seats.
const botFaces={
  easy:[16,20,23],standard:[17,21,24],expert:[18,22,25],
  coach:[19,26,27],shah:[12,13,28]
};
Art.botFace=(level,prior=[])=>botFaces[level][prior.filter(other=>other===level).length];
Art.face = i => {
  const extra=i>=20;
  const x = extra?(i-20)%3*50:i%5*25;
  const y = extra?Math.floor((i-20)/3)*50:Math.floor(i/5)*100/3;
  return `<span aria-hidden="true" class="avatar${extra?' extraFace':''}" style="background-position:${x}% ${y}%"></span>`;
};
