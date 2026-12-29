// Small expression layers for the existing portrait atlas. Coordinates are local
// to a tile (280 or 256 units), never relative to the viewport or player order.
(() => {
  'use strict';
  // Left eye (center and half-width), right eye, mouth, complexion, facial hair.
  const landmarks=[
    [133,177,29,216,169,20,183,221,19,'ffc996'],
    [129,153,24,205,143,19,190,204,18,'e39152',1],
    [128,158,33,217,157,24,177,213,21,'e99660'],
    [124,158,25,202,157,23,164,211,18,'f7b67e',1],
    [84,153,25,171,161,32,118,210,21,'f09d69'],
    [132,145,25,213,139,20,177,199,43,'f8b572',1],
    [140,188,30,216,171,18,195,225,16,'ffca97'],
    [139,163,28,223,161,23,188,221,18,'ffbc80',1],
    [121,159,31,216,170,23,169,213,20,'e8935e'],
    [110,154,26,184,151,23,152,214,16,'e8985b',1],
    [120,181,31,203,176,23,168,225,17,'ffcf9b'],
    [127,159,33,216,141,22,190,200,19,'ffc894'],
    [128,148,24,207,141,17,179,206,20,'f4a858',1],
    [125,146,27,201,151,23,160,217,25,'e79a63',1],
    [96,181,22,174,172,28,141,230,19,'ffd3a5'],
    [128,160,29,209,150,22,177,212,27,'ffc28b'],
    [123,147,32,213,128,23,181,194,23,'ffcb98'],
    [127,155,28,210,166,21,168,216,21,'eda059',1],
    [118,154,36,211,149,23,175,201,21,'ffc395'],
    [94,165,22,178,146,25,150,208,22,'ffbc7d'],
    [126,141,26,199,131,18,168,190,24,'ffba83'],
    [130,144,29,201,135,19,178,184,17,'f5a66f'],
    [129,138,27,203,132,19,175,182,17,'df8650'],
    [131,130,26,204,120,17,179,172,19,'ffcc9b'],
    [128,126,24,197,122,17,179,173,18,'f5aa64',1],
    [136,110,26,202,108,17,180,168,15,'efb47a',1],
    [138,119,23,202,122,18,184,168,17,'ffbd80',1],
    [136,118,26,203,119,15,181,167,19,'ffc695'],
    [134,112,25,204,108,17,176,163,17,'f5a364',1]
  ];
  const ink='#321810';
  const star='M0-27 8-9 27-7 13 6 17 26 0 16 -18 26 -14 6 -27-7 -8-9Z';
  const stroke=(d,w=9,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const shape=(d,c,w=0,b=ink)=>`<path d="${d}" fill="${c}" stroke="${b}" stroke-width="${w}"/>`;
  const accents={
    happy:shape('M0 29C-76-11-26-56 0-26 26-56 76-11 0 29Z','#ff4670',6,'#fff6dc'),
    laugh:stroke('M-23 10 -43-12 M3-3 -1-35 M25 7 43-18',10,'#ffe976'),
    sneaky:shape('M0 -40 Q3 -4 33 0 Q3 4 0 40 Q-3 4 -33 0 Q-3 -4 0 -40Z','#ffe76b',5,'#fff4dc'),
    gg:shape(star,'#ffc433',6,'#fff6cb'),
    angry:stroke('M-33-9 Q-8-7-9-32 M9-33 Q8-7 33-9 M33 9 Q8 8 9 33 M-9 33 Q-8 8-33 9',11,'#fff7df')+
      stroke('M-33-9 Q-8-7-9-32 M9-33 Q8-7 33-9 M33 9 Q8 8 9 33 M-9 33 Q-8 8-33 9',7,'#ed3824'),
    speechless:shape('M0-37 Q-49 27 0 30 Q49 27 0-37Z','#70dfff',5,'white')+stroke('M-9 2Q-13 9-8 14',5,'white'),
    wow:stroke('M0 3V-40 M-25 9 -39-19 M25 9 39-19',12,'#ffef96'),
    cry:stroke('M-23-10Q-26-25-36-25 M0-16V-41 M23-10Q26-25 36-25',9,'#99f1ff')
  };
  function eye(kind,x,y,w,right,skin){
    const side=right?-1:1;
    // Center the lid on the pupil, including three-quarter views.
    let drawing='';
    switch(kind){
      case 'happy': drawing=stroke('M-25 6Q0-23 25 6',11);break;
      case 'laugh': drawing=stroke('M-22-16 21 2 -22 15',11);break;
      case 'sneaky':
        drawing=shape('M-25-4 Q-1 31 23-2Z','#fff9dc')+
          `<circle cx="${side*7}" cy="4" r="10" fill="${ink}"/>`+stroke('M-25-6 22-3',9);break;
      case 'gg':drawing=shape(star,'#ffd533',6);break;
      case 'angry':
        drawing=shape('M-25-13Q-17 27 24 8Z','#fff5ca')+
          `<circle cx="3" cy="6" r="9" fill="${ink}"/>`+stroke('M-27-17 27 6',13);break;
      case 'speechless': drawing=stroke('M-20 0H20',10);break;
      case 'wow': drawing=`<circle r="24" fill="#fffbee" stroke="${ink}" stroke-width="5"/><circle r="10" fill="${ink}"/>`;break;
      case 'cry':
        drawing=shape('M-19 0Q-15 24-22 44 Q-10 63 5 47 L10 0Z','#62d9fb',4,'#fff8dc')+stroke('M-24-5 Q-1 12 21-12',10);break;
    }
    return `<g transform="translate(${x} ${y}) scale(${side*w/26} 1)">
      <ellipse rx="30" ry="21" fill="${skin}"/>${drawing}</g>`;
  }
  function mouth(kind,x,y,w,skin,beard){
    const smile=kind==='happy'||kind==='laugh'||kind==='gg';
    const size=Math.max(w,beard?17:24);
    const height=beard && w<24?0.63:1;
    let drawing;
    if(smile){
      const deep=kind==='laugh'?31:21;
      drawing=shape(`M-29-11 Q0-6 29-11 Q21 ${deep} 0 ${deep} Q-21 ${deep}-29-11Z`,'#682224',5)+
        shape(`M-14 ${deep-7} Q0 ${deep-20} 14 ${deep-7} Q0 ${deep+3}-14 ${deep-7}Z`,'#ff7763')+
        shape('M-24-8 Q0-4 24-8 L20-1 Q0 4-20-1Z','#fffde4');
    }else if(kind==='wow'){
      drawing=`<ellipse rx="17" ry="21" fill="#51191a" stroke="${ink}" stroke-width="4"/>`;
    }else{
      const line={angry:'M-23 6Q-2-14 23 6',speechless:'M-15 0H15',
        sneaky:'M-27-8Q-14 12 22 0 M-30-5l6-6',cry:'M-26 10Q-15-16 0-5 Q15-16 26 10'}[kind];
      drawing=stroke(line,8);
    }
    return `<g transform="translate(${x} ${y}) scale(${size/25} ${height})">
      <ellipse rx="29" ry="${w>=23?20:12}" fill="${skin}"/>${drawing}</g>`;
  }
  window.SilRoExpression=(id,kind,starter=false)=>{
    const [lx,ly,lw,rx,ry,rw,mx,my,mw,c,beard]=landmarks[id];
    const size=id<20?280:256,skin='#'+c;
    return `<svg class="reactionFace" aria-hidden="true" data-reaction="${kind}" viewBox="0 0 ${size} ${size}" stroke-linecap="round" stroke-linejoin="round">
      ${eye(kind,lx,ly,lw,false,skin)}${eye(kind,rx,ry,rw,true,skin)}
      ${mouth(kind,mx,my,mw,skin,beard)}
      <g transform="translate(${starter?size-75:mx>size/2?66:size-66} ${starter?62:82})">${accents[kind]}</g></svg>`;
  };
})();
