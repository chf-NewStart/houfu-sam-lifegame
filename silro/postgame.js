// One-ply coaching. Rank decisions from their own starting position; only
// the score chart and totals use the eventual outcome of the match.
(function(root){
  'use strict';
  const A=typeof module==='object'&&module.exports?require('./engine.js'):root.Aurelia;
  const colors=['porcelain','glass','tea','spices','gem','silk'];
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const pts=n=>n+(n===1?' point':' points');
  const price=a=>a.flatMap((n,i)=>n?[n+' '+colors[i]+(i===4&&n>1?'s':'')]:[]).join(', ')||'nothing';
  const takeText=a=>a.includes(2)?'two '+colors[a.indexOf(2)]+' tokens':
    a.flatMap((n,i)=>n?[colors[i]]:[]).join(', ').replace(/, ([^,]+)$/,' and $1');
  const held=(p,c)=>p.reserved.some(r=>r.id===c.id);
  const left=(goal,bonus)=>sum(goal.cost.map((n,i)=>Math.max(0,n-bonus[i])));
  function patron(p,goals,c){
    const bonus=p.bonus.slice();
    if(c)bonus[c.bonus]++;
    return goals.filter(g=>left(g,bonus)===0).sort((a,b)=>b.points-a.points)[0];
  }
  function worth(p,goals,c){
    return (c?.points||0)+(patron(p,goals,c)?.points||0);
  }
  // A purchase can change the patron supply. Undealt replacements are unknown.
  function visible(s,seat,viewer,action){
    return {...s,decks:[[],[],[]],charterDeck:[],players:s.players.map((p,i)=>
      i===seat&&i===viewer?p:{...p,reserved:p.reserved.filter(c=>!c.blind||
        (i===seat&&action.type==='buy'&&action.id===c.id))})};
  }
  function replies(s,seat){
    const list=[];
    if(s.over)return list;
    const board=s.rows.flat().filter(Boolean);
    const last=s.players.some(p=>p.score>=s.target);
    for(let i=s.turn;i!==seat;i=(i+1)%s.players.length){
      if(last&&i===s.first)break;
      const p=s.players[i];
      for(const c of [...board,...p.reserved]){
        if(!A.payment(p,c))continue;
        const gain=worth(p,s.charters,c);
        list.push({seat:i,card:c,gain,total:p.score+gain});
      }
    }
    return list.sort((a,b)=>Number(b.total>=s.target)-Number(a.total>=s.target)||b.gain-a.gain||b.total-a.total);
  }
  // Use the same visible cards for either bonus, excluding the two purchases.
  function benefits(s,chosen,other,locations){
    const p=s.players[s.turn],color=chosen.bonus;
    const options=[...s.rows.flat(),...p.reserved].filter(c=>c && c.points &&
      c.id!==chosen.id && c.id!==other?.id && c.cost[color]>p.bonus[color])
      .sort((a,b)=>b.points-a.points);
    const targets=options.map(c=>locations[c.art]);
    const goals=s.charters.filter(g=>g.cost[color]>p.bonus[color])
      .sort((a,b)=>left(a,p.bonus)-left(b,p.bonus));
    const name=colors[color][0].toUpperCase()+colors[color].slice(1);
    const discount=targets.length?'saves one token on '+targets.join(', '):'helps no other visible scoring card';
    const goal=goals.length?'It counts toward '+goals.map(g=>g.name).join(', '):'It helps no current patron';
    return name+' discount · '+discount+'. '+goal+'.';
  }
  function decision(entry,move,names,locations,viewer){
    const {before,action}=entry,seat=before.turn,s=visible(before,seat,viewer,action);
    const me=s.players[seat],market=s.rows.flat().filter(Boolean);
    const cards=market.concat(me.reserved),played=cards.find(c=>c.id===action.id);
    const bought=action.type==='buy'?played:null;
    const gained=worth(me,s.charters,bought);
    const name=c=>locations[c.art];
    const what=action.type==='buy'?'Bought '+name(played):action.type==='reserve'?'Reserved '+name(played):
      action.type==='blind'?'Reserved a face-down card':action.type==='take'?'Took '+takeText(action.take):'Passed';
    const base={move,seat,round:s.round,what:what+(action.give?.some(Boolean)?' · returned '+price(action.give):''),action};
    const options=[];
    const alreadyFinal=s.players.some(p=>p.score>=s.target);
    const actualFinal=alreadyFinal||me.score+gained>=s.target;
    // Do not trade a possible win this turn for a setup move.
    const secureWin=actualFinal && me.score+gained>Math.max(...s.players.map((p,i)=>i===seat?-1:p.score));
    const rivals=s.players.map((p,i)=>({p,i})).filter(({i})=>i!==seat);
    const opening=action.type==='take'?'Give up the '+sum(action.take)+'-token draw':
      action.type==='buy'?'Skip '+name(played)+(gained?' and its '+pts(gained):' and its '+colors[played.bonus]+' discount'):
      action.type==='reserve'?'Leave '+name(played)+' on the table':action.type==='blind'?'Skip the blind draw':'Pass up this move';
    for(const c of cards){
      if(c.id===bought?.id)continue;
      const buy=A.payment(me,c);
      const rival=rivals.filter(({p})=>!held(me,c)&&A.payment(p,c))
        .map(({p,i})=>({seat:i,total:p.score+worth(p,s.charters,c)})).sort((a,b)=>b.total-a.total)[0];
      const direct=worth(me,s.charters,c);
      const prize=patron(me,s.charters,c);
      if(buy && direct>gained && !secureWin){
        const alt={type:'buy',id:c.id};
        const result=A.apply(s,alt);
        if(result.over && !result.winners.includes(seat))continue;
        const reaches=me.score+direct>=s.target;
        const prevents=!!rival && rival.total>=s.target;
        const rank=reaches ? 210+direct : prevents ? 170+direct : 40+9*(direct-gained)+(rival?5:0);
        options.push({rank,alt,card:c,result,title:'Buy '+name(c),
          gain:'Score '+pts(direct)+' now'+(prize?' including '+prize.name:'')+' instead of '+gained+'.'+
            (rival?' '+names[rival.seat]+' can also afford it.':''),
          cost:opening+'. '+(sum(buy)?'Pay '+price(buy)+'.':'This purchase costs no tokens.')});
      }
      if(buy||!rival||actualFinal||held(me,c)||before.players[seat].reserved.length>=3||played===c||c.points<1)continue;
      // Count forced returns. A wild only helps if the remaining hand can pay.
      const reserve={type:'reserve',id:c.id};
      const takes=A.discards(s,reserve);
      let choice;
      for(const give of takes){
        const alt=sum(give)?{...reserve,give}:reserve;
        const result=A.apply(s,alt),p=result.players[seat];
        const ready=A.payment(p,c);
        if(!choice || ready){choice={alt,result,ready};if(ready)break}
      }
      const {alt,result,ready}=choice;
      const responses=replies(result,seat);
      const prevents=rival.total>=s.target && !responses.some(r=>r.total>=s.target);
      if(result.over || result.players[seat].score>=s.target || (!ready&&!prevents) ||
        (!prevents && (c.points<2 || gained>=c.points || responses.some(r=>r.total>=s.target))))continue;
      const needs=c.cost.map((n,i)=>Math.max(0,n-me.bonus[i]-me.tokens[i]));
      const missing=sum(needs)===1 ? 'the missing '+colors[needs.findIndex(Boolean)] : 'the remaining cost';
      const gain=names[rival.seat]+' can afford it. '+(ready ?
        'Silk covers '+missing+'. Buy it next turn for '+pts(c.points)+'.' :
        'Reserving stops that '+rival.total+'-point finish, but you still need more tokens to buy it.');
      const cost=opening+'. '+(alt.give?'Return '+price(alt.give)+'. ':'')+
        'Use a reserve slot'+(ready?' and a second turn to buy.':'.');
      const rank=prevents ? (ready?155:115) : 94+7*(c.points-gained);
      options.push({rank,alt,card:c,result,title:'Reserve '+name(c),gain,cost,ready,prevents});
    }
    const best=options.sort((a,b)=>b.rank-a.rank)[0];
    if(best){
      const {result,card:c,ready,alt,rank,title,gain,cost}=best;
      const other=replies(result,seat).find(r=>r.gain>0);
      const watch=result.over?'The game ends before anyone can reply.':
        other?names[other.seat]+' could still buy '+name(other.card)+' for '+pts(other.gain)+'.':
        'No scoring purchase is visible for a rival. A new card could change that.';
      const extra=alt.type==='buy'||ready ? [benefits(s,c,bought,locations)] : [];
      if(bought && bought.bonus!==c.bonus)extra.push(benefits(s,bought,c,locations));
      else if(bought && extra.length)extra.push('Both cards give the same discount.');
      else if(!bought && extra.length)extra.push('The original move adds no permanent discount.');
      if(alt.type==='reserve' && !ready && bought)extra.unshift('Reserving earns no discount until you buy the card.');
      return {...base,rank,alt,card:c,title,gain,cost,watch,extra};
    }
    // If there is no clear tactical improvement, explain a successful purchase.
    if(!bought)return null;
    const result=A.apply(s,action),other=replies(result,seat).find(r=>r.gain>0);
    const pay=A.payment(me,bought),award=patron(me,s.charters,bought);
    return {...base,rank:5+gained,card:bought,title:'Bought '+name(bought),
      gain:'Scored '+pts(gained)+(award?' including '+award.name:'')+' and gained a '+colors[bought.bonus]+' discount.',
      cost:sum(pay)?'Paid '+price(pay)+'.':'Used one turn and no tokens.',
      watch:result.over?'That was the last turn of the game.':other?names[other.seat]+' could buy '+name(other.card)+' for '+pts(other.gain)+'.':
      'No opposing scoring purchase was visible.',extra:[benefits(s,bought,null,locations)]};
  }
  function report(match,seat,names,locations,viewer=match.game.mode==='local'?-1:0){
    const {entries,frames}=match,final=frames.at(-1);
    if(!final.over)return null;
    const scores=[frames[0].players.map(p=>p.score)],lessons=[];
    entries.forEach((entry,i)=>{
      const after=frames[i+1];
      if(after.turn===after.first)scores.push(after.players.map(p=>p.score));
      if(entry.before.turn!==seat)return;
      const lesson=decision(entry,i+1,names,locations,viewer);
      if(lesson)lessons.push(lesson);
    });
    const stats=final.players.map(p=>({score:p.score,cards:p.bought.length,
      scoring:p.bought.filter(c=>c.points>0).length,big:p.bought.filter(c=>c.points>=3).length,
      patronPoints:sum(p.charters.map(c=>c.points))}));
    lessons.sort((a,b)=>b.rank-a.rank||a.move-b.move);
    const highlights=lessons.filter(d=>d.alt).slice(0,3);
    if(!highlights.length && lessons.length)highlights.push(lessons[0]);
    return {stats,scores,highlights};
  }
  root.SilRoReport=report;
  if(typeof module!=='undefined'&&module.exports)module.exports=report;
})(globalThis);
