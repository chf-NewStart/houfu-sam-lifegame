// Rank decisions from their own starting position. Only
// the score chart and totals use the eventual outcome of the match.
(function(root){
  'use strict';
  const A=typeof module==='object'&&module.exports?require('./engine.js'):root.SilRo;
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
  const good=i=>i===3?'spice':colors[i];
  const units=(i,n)=>n+' '+(n===1?good(i):i===4?'gems':colors[i]);
  const due=(p,c)=>c.cost.map((n,i)=>Math.max(0,n-p.bonus[i]));
  const short=(p,c)=>due(p,c).map((n,i)=>Math.max(0,n-p.tokens[i]));
  const free=(p,c)=>A.payment(p,c)?.every(n=>!n);
  // In a duel one reply can remove at most one of two free alternatives.
  // Only suggest going first for a scarce discount if taking it removes the
  // opponent's entire visible route to the patron on their next turn.
  function patronRace(s,bought,market){
    const seat=s.turn,me=s.players[seat],rival=s.players[1-seat];
    if(s.players.length!==2 || !bought || !free(me,bought) ||
      !market.includes(bought) || patron(me,s.charters,bought))return;
    const spare=bought.bonus;
    if(market.filter(c=>c.bonus===spare && free(me,c)).length!==2)return;
    for(const goal of s.charters){
      if(goal.points!==3 || left(goal,me.bonus)!==2 || left(goal,rival.bonus)!==1 ||
        goal.cost[spare]!==me.bonus[spare]+1)continue;
      const scarce=goal.cost.findIndex((n,i)=>n>rival.bonus[i]);
      if(scarce===spare || goal.cost[scarce]!==me.bonus[scarce]+1)continue;
      const choices=market.filter(c=>c.bonus===scarce && free(me,c));
      if(choices.length!==1 || !free(rival,choices[0]))continue;
      const card=choices[0],alt={type:'buy',id:card.id},result=A.apply(s,alt);
      if(result.over || result.players[seat].score>=s.target ||
        rival.reserved.concat(market).some(c=>c!==card && A.payment(rival,c) &&
          (patron(rival,result.charters,c) || rival.score+c.points>=s.target)))continue;
      return {alt,card,result,race:{goal,spare,scarce},rank:145,
        direct:worth(me,s.charters,card),gain:'Buy the only free '+good(scarce)+' card first.'};
    }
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
  const blockTip='Check what else your rival can buy before you block.';
  // In a duel, a reserve can be worth a turn even if we never buy it.
  // Compare the rival's best remaining reply, including public reserves
  // and patrons. The board has no refills and no hidden rival cards.
  function defensiveBlock(s,action,c,responses){
    const me=s.players[s.turn],rival=s.players[1-s.turn];
    if(s.players.length!==2 || rival.score<me.score || action.type==='blind')return;
    const gain=worth(rival,s.charters,c);
    const fallback=Math.max(responses[0]?.gain||0,worth(rival,s.charters,null));
    if(gain<4 || fallback>=4 || gain-fallback<2 || rival.score+gain>=s.target)return;
    // Preserve a two-point purchase now, a matching reply next turn,
    // or our own finish. Keep the actor fixed after applying the move.
    const seat=s.turn;
    const canScore=(state,min)=>{
      const p=state.players[seat];
      return state.rows.flat().concat(p.reserved).some(card=>card && A.payment(p,card) &&
        worth(p,state.charters,card)>=Math.min(min,state.target-p.score));
    };
    if(canScore(s,2) || canScore(A.apply(s,action),gain))return;
    return {gain,fallback,paid:A.payment(rival,c)};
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
  // A one-token change can line up two scoring purchases. Check the second
  // price AFTER paying for the first, including the discount it just added.
  // This is a conditional plan, never a prediction of the intervening turns.
  function setup(s,action,market){
    const seat=s.turn,me=s.players[seat];
    if(action.type!=='take' || sum(action.take)!==3 || sum(me.tokens)>7 ||
       s.players.some(p=>p.score>=s.target-4))return null;
    const targets=market.filter(c=>c.points>=3);
    const links=market.filter(c=>c.points>0 && c.tier<3);
    const taken=A.apply(s,action).players[seat];
    if(targets.some(c=>A.payment(taken,c)))return null;
    const contested=c=>s.players.some((p,i)=>i!==seat && A.payment(p,c));
    const slot=c=>c.tier+'ABCD'[s.rows[c.tier-1].indexOf(c)];
    let best=null;
    for(const alt of A.moves(s)){
      if(alt.type!=='take'||sum(alt.take)!==3)continue;
      const added=alt.take.findIndex((n,i)=>n>action.take[i]);
      if(added<0 || s.bank[added]!==1 || alt.take.filter((n,i)=>n && action.take[i]).length!==2)continue;
      const dropped=action.take.findIndex((n,i)=>n>alt.take[i]);
      const next=A.apply(s,alt),player=next.players[seat];
      for(const link of links){
        if(link.bonus!==added || !A.payment(player,link) || contested(link))continue;
        const after=A.apply({...next,turn:seat},{type:'buy',id:link.id}).players[seat];
        for(const target of targets){
          const total=link.points+target.points;
          if(link===target || total<5 || total<(best?.total||0) ||
             A.payment(player,target) || !A.payment(after,target) || contested(target))continue;
          // Require both the new token and the new discount to matter.
          if(A.payment({...after,bonus:player.bonus},target) ||
             !after.tokens[added] || A.payment({...after,tokens:after.tokens.map((v,i)=>v-Number(i===added))},target))continue;
          // Break equal-point ties by keeping the good used on more other
          // scoring cards. The order of A.moves is unrelated to their value.
          const lost=market.filter(c=>c!==target && c!==link && c.points && c.cost[dropped]>after.bonus[dropped]).length;
          if(best?.total===total && lost>=best.lost)continue;
          best={alt,link,target,added,dropped,total,lost,route:
            slot(link)+' (+'+link.points+') → '+slot(target)+' (+'+target.points+')'};
        }
      }
    }
    return best;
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
    const race=!actualFinal && patronRace(s,bought,market);
    if(race)options.push({...race,title:'Buy '+name(race.card),cost:'This purchase costs no tokens.'});
    // Do not trade a possible win this turn for a setup move.
    const secureWin=actualFinal && me.score+gained>Math.max(...s.players.map((p,i)=>i===seat?-1:p.score));
    const rivals=s.players.map((p,i)=>({p,i})).filter(({i})=>i!==seat);
    // A reservation can set up a finish with the silk just collected. Only
    // count patrons that no rival can reach in one turn, with no new draws.
    let finishReady=false;
    if(action.type==='reserve' && !actualFinal){
      const next=A.apply(s,action),p=next.players[seat];
      const safe=next.charters.filter(g=>rivals.every(r=>left(g,r.p.bonus)>1));
      finishReady=A.payment(p,played) && p.score+worth(p,safe,played)>=s.target &&
        !replies(next,seat).some(r=>r.total>=s.target);
    }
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
      if(buy && direct>gained && !secureWin && (!finishReady || me.score+direct>=s.target)){
        const alt={type:'buy',id:c.id};
        const result=A.apply(s,alt);
        if(result.over && !result.winners.includes(seat))continue;
        const reaches=me.score+direct>=s.target;
        const prevents=!!rival && rival.total>=s.target;
        const rank=reaches ? 210+direct : prevents ? 170+direct : 40+9*(direct-gained)+(rival?5:0);
        options.push({rank,alt,card:c,result,direct,title:'Buy '+name(c),
          gain:'Score '+pts(direct)+' now'+(prize?' including '+prize.name:'')+' instead of '+gained+'.'+
            (rival?' '+names[rival.seat]+' can also afford it.':''),
          cost:opening+'. '+(sum(buy)?'Pay '+price(buy)+'.':'This purchase costs no tokens.')});
      }
      if(buy||actualFinal||finishReady||held(me,c)||before.players[seat].reserved.length>=3||played===c||c.points<1)continue;
      // Silk can be worth a turn even when nobody else can buy the card.
      // Look for a smaller purchase that spends the very goods needed for a
      // larger one. The extra turn must be safe against visible finishes.
      const needs=short(me,c);
      const scarce=bought && !patron(me,s.charters,bought) && c.points>=Math.max(3,gained+2) &&
        s.bank[5] && !me.tokens[5] && sum(needs)===1 && !s.bank[needs.findIndex(Boolean)] &&
        sum(short(A.apply(s,action).players[seat],c))>1;
      if(!rival && !scarce)continue;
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
      const prevents=rival?.total>=s.target && !responses.some(r=>r.total>=s.target);
      if(result.over || result.players[seat].score>=s.target ||
        (!prevents && (gained>=c.points || responses.some(r=>r.total>=s.target))))continue;
      const block=!ready && !prevents && rival && !gained ? defensiveBlock(s,action,c,responses) : undefined;
      if(!prevents && !block && (!ready || c.points<2))continue;
      const missing=sum(needs)===1 ? 'the missing '+good(needs.findIndex(Boolean)) : 'the remaining cost';
      const gain=block ? 'Reserve this card and their best visible purchase drops from '+pts(block.gain)+' to '+block.fallback+'.' :
        !rival ? 'Silk covers '+missing+'.' : names[rival.seat]+' can afford it. '+(ready ?
        'Silk covers '+missing+'. Buy it next turn for '+pts(c.points)+'.' :
        'Reserving stops that '+rival.total+'-point finish, but you still need more tokens to buy it.');
      const cost=opening+'. '+(alt.give?'Return '+price(alt.give)+'. ':'')+
        'Use a reserve slot'+(ready?' and a second turn to buy.':'.');
      const rank=prevents ? (ready?155:115) : block ? 82+5*(block.gain-block.fallback) :
        rival ? 94+7*(c.points-gained) : 94+5*(c.points-gained);
      options.push({rank,alt,card:c,result,title:'Reserve '+name(c),gain,cost,ready,prevents,block,scarce:!!scarce,rival:!!rival});
    }
    const best=options.sort((a,b)=>b.rank-a.rank)[0];
    const chain=(!best || best.rank<70) && setup(s,action,market);
    if(chain){
      const {alt,link,target,added,dropped,total,route}=chain;
      return {...base,alt,card:link,target,rank:70+total,route,added,dropped,total,
        title:'Take '+colors[added]+' instead of '+colors[dropped],
        gain:route,
        watch:'The first discount covers the last '+colors[added]+'. A rival could still reserve either card.',
        extra:[benefits(s,link,null,locations)]};
    }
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
      return {...base,rank,alt,card:c,title,gain,cost,watch,extra,ready:!!ready,direct:best.direct,
        race:best.race,prevents:!!best.prevents,block:best.block,scarce:!!best.scarce,rival:!!best.rival};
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
  function topRival(stats,seat){
    return stats.map((p,i)=>({...p,i})).filter(p=>p.i!==seat)
      .sort((a,b)=>b.score-a.score||a.cards-b.cards)[0];
  }
  // Only the score breakdown uses the finished game.
  function summarize(match,seat,names,stats,h){
    const final=match.frames.at(-1),mine=stats[seat],other=topRival(stats,seat);
    const a=names[seat],b=names[other.i];
    const large=i=>sum(final.players[i].bought.map(c=>c.points>=3?c.points:0));
    const big=large(seat),rivalBig=large(other.i);
    const byCards=mine.score-mine.patronPoints-(other.score-other.patronPoints);
    const byPatrons=mine.patronPoints-other.patronPoints;
    const lead=mine.score>other.score?a:b;
    const direction=Math.sign(mine.score-other.score);
    const cards=direction*byCards,patrons=direction*byPatrons;
    const amounts=[
      ['cards worth 3+ points',big,rivalBig],
      ['patrons',mine.patronPoints,other.patronPoints],
      ['1- and 2-point cards',mine.score-mine.patronPoints-big,other.score-other.patronPoints-rivalBig]
    ].sort((x,y)=>direction*((y[1]-y[2])-(x[1]-x[2])));
    const [source,ours,theirs]=amounts[0];
    let edge;
    if(mine.score===other.score){
      edge=mine.cards===other.cards?
        a+' and '+b+' tied on points and purchases. They share the win.':
        (mine.cards<other.cards?a:b)+' won the tie with '+Math.min(mine.cards,other.cards)+' purchases to '+Math.max(mine.cards,other.cards)+'.';
    }else{
      const equal=mine.cards===other.cards&&stats.length===2?'Both bought '+mine.cards+' cards. ':'';
      edge=equal+(ours>theirs?a:b)+' scored '+Math.max(ours,theirs)+' from '+source+'. '+(ours>theirs?b:a)+' got '+(Math.min(ours,theirs)||'none')+' from them.';
    }
    const brief=!direction?edge:cards>0 && patrons>0?
      lead+' scored '+cards+' more from cards and '+patrons+' more from patrons.':
      lead+' scored '+Math.max(cards,patrons)+' more from '+(cards>0?'cards':'patrons')+'.';
    let moment='',next='Compare two scoring routes before committing to a discount.';
    if(h){
      const s=match.entries[h.move-1].before,p=s.players[seat],c=h.card;
      const row=s.rows[c.tier-1],slot=row.findIndex(x=>x?.id===c.id);
      const ref=(slot<0?'reserved ':'ABCD'[slot]+'‑'+['I','II','III'][c.tier-1]+' ')+colors[c.bonus];
      const prize=patron(p,s.charters,c),score=worth(p,s.charters,c);
      const actual=h.action.type==='buy'?p.reserved.concat(s.rows.flat()).find(x=>x?.id===h.action.id):null;
      if(h.race){
        moment=h.gain;
        next='Take the discount with no backup first.';
      }else if(h.route){
        moment=h.title+' → '+h.route;
        next='Look for a discount that unlocks a second scoring card.';
      }else if(h.block){
        moment=h.gain;
        next=blockTip;
      }else if(h.alt?.type==='reserve'){
        const gap=c.cost.map((n,i)=>Math.max(0,n-p.bonus[i]-p.tokens[i]));
        const missing=sum(gap)===1?'the missing '+colors[gap.findIndex(Boolean)]:'the gap';
        moment=h.ready?'Reserve '+ref+'. Silk covers '+missing+' for '+pts(c.points)+' next turn.':
          'Reserving '+ref+' would have blocked one way to finish.';
        next=h.scarce && !h.rival?'Before spending, check if one silk would let you buy a bigger card next turn.':
          h.ready?'Before drawing, check if a rival can already buy your target.':
          'Before drawing, check whether a rival can finish on a card you can reserve.';
      }else if(h.alt){
        const top=Math.max(...s.players.filter((_,i)=>i!==seat).map(x=>x.score));
        const move=actual?'buying a '+colors[actual.bonus]+' discount':h.action.type==='take'?'taking '+takeText(h.action.take):'reserving';
        moment='Buying '+ref+' instead of '+move+' would have '+
          (p.score<=top && p.score+score>top?'put '+(a==='You'?'you':a)+' ahead '+(p.score+score)+'–'+top:
          'scored '+pts(score)+(prize?' with '+prize.name:'')+' instead of '+worth(p,s.charters,actual))+'.';
        next=prize?'Count the patron before comparing printed points.':
          p.score+score>=s.target?'Check for a finish before taking more goods.':
          actual?'Before buying a discount, check which scoring turn it saves.':'Check what you can score before spending another turn collecting.';
      }else{
        moment=ref+' scored '+pts(score)+(prize?' with '+prize.name:'')+'.';
        next=prize?'Count the patron when comparing two buys.':'Keep a backup scoring card in case your first choice disappears.';
      }
    }
    if(mine.score===other.score)next='In a close finish, an extra zero-point purchase can lose the tiebreak.';
    return {brief,edge,move:h?.move,moment,next};
  }
  // Promote an independently valid lesson only if the same card presented
  // the same opportunity in earlier attempts at this deal. A repeated
  // opportunity counts once per game, whatever the bot did in reply.
  function recurringBlocks({game,frames,attempts},lessons,names,locations){
    if(!attempts?.length || game.mode==='local' || !Number.isInteger(game.seed))return;
    const blocks=lessons.filter(h=>h.block);
    if(!blocks.length)return;
    const counts=new Map(blocks.map(h=>[h.card.id,0]));
    for(const prior of attempts){
      if(!prior?.over || prior.seed!==game.seed || prior.first!==game.first ||
        prior.mode!==game.mode || prior.rules!==game.rules || (prior.count??2)!==2 ||
        prior.botLevels?.join()!==game.botLevels?.join() || !Array.isArray(prior.actions))continue;
      let state=frames[0];
      const found=new Set();
      try{
        for(const action of prior.actions){
          if(state.turn===0 && state.rows.flat().some(c=>c && counts.has(c.id) &&
            !found.has(c.id) && A.payment(state.players[1],c))){
            const h=decision({before:state,action},state.ply+1,names,locations,0);
            if(h?.block && counts.has(h.card.id))found.add(h.card.id);
          }
          if(found.size===counts.size)break;
          state=A.apply(state,action);
        }
      }catch{continue} // An unreadable older record must not break the recap.
      for(const id of found)counts.set(id,counts.get(id)+1);
    }
    for(const h of blocks){
      const earlier=counts.get(h.card.id);
      if(!earlier)continue;
      h.block.earlier=earlier;
      // Prioritize the earlier turning point over a last-turn stall.
      // Immediate wins, patron races and buying a card to stop a finish rank higher.
      h.rank=130+Math.min(earlier,10);
    }
  }
  function report(match,seat,names,locations,viewer=match.game.mode==='local'?-1:0,labels){
    const {entries,frames}=match,final=frames.at(-1);
    if(!final.over)return null;
    const scores=[frames[0].players.map(p=>p.score)],lessons=[];
    let best;
    entries.forEach((entry,i)=>{
      const after=frames[i+1];
      if(after.turn===after.first)scores.push(after.players.map(p=>p.score));
      if(entry.before.turn!==seat)return;
      const lesson=decision(entry,i+1,names,labels?labels(entry.before):locations,viewer);
      if(entry.action.type==='pass')return;
      const played=playedExample(entry,i+1);
      if(!best || played.points>best.points || (best.art==null && played.art!=null && !best.points))best=played;
      if(lesson){
        lesson.example=lesson.alt?alternativeExample(entry,played,lesson):played;
        lessons.push(lesson);
      }
    });
    const stats=final.players.map(p=>({score:p.score,cards:p.bought.length,
      scoring:p.bought.filter(c=>c.points>0).length,big:p.bought.filter(c=>c.points>=3).length,
      patronPoints:sum(p.charters.map(c=>c.points))}));
    if(seat===0 && viewer===0 && final.players.length===2)recurringBlocks(match,lessons,names,locations);
    lessons.sort((a,b)=>b.rank-a.rank||(b.direct||0)-(a.direct||0)||a.move-b.move);
    const highlights=lessons.filter(d=>d.alt).slice(0,3);
    if(!highlights.length && lessons.length)highlights.push(lessons[0]);
    const suggestion=highlights.find(h=>h.alt && h.move!==best?.move) || highlights.find(h=>h.alt);
    const insight={seat,best,option:suggestion?.example};
    return {stats,scores,highlights,insight,summary:summarize(match,seat,names,stats,highlights[0])};
  }
  // Both sides start with the same hand. Keep printed prices, discounted
  // prices and actual payments distinct, especially when silk is involved.
  function comparison(match,h){
    if(!h)return null;
    const {move,action,alt,card:c,seat}=h;
    const {before:s,charter}=match.entries[move-1],p=s.players[seat];
    const actual=(action.type==='buy' || action.type==='reserve') ?
      p.reserved.concat(s.rows.flat()).find(x=>x?.id===action.id) : null;
    const side=(a,card)=>({action:a,card,cost:card?due(p,card):null,
      paid:a.type==='buy'?A.payment(p,card):null});
    const now=(action.type==='buy'?actual.points:0)+(charter?.points||0);
    const result={move,seat,hand:p.tokens,discounts:p.bonus,played:side(action,actual),suggested:alt?side(alt,alt.type==='take'?null:c):null,
      heading:'Turn to review',why:[],next:'Keep a backup scoring card in case your first choice disappears.'};
    if(!alt){
      result.why.push(action.type==='buy'?h.gain:'');
      if(charter)result.next='Check whether one purchase also earns a patron.';
    }else if(h.race){
      result.why.push(h.gain);
      result.next='Take the discount with no backup first.';
    }else if(h.route){
      result.why.push('Take '+good(h.added)+' instead to set up '+pts(h.total)+' over two turns.');
      result.route=[c,h.target];
      result.next='Look for a discount that unlocks a second scoring card.';
    }else if(h.block){
      const payment=h.block.paid.flatMap((n,i)=>n?[units(i,n)]:[]).join(' + ');
      result.heading='Block a big purchase';
      result.context=payment?'Your rival could pay '+payment+'.':'Your rival could buy it for free.';
      const n=h.block.earlier;
      if(n)result.history='This card was also a threat in '+n+' earlier '+(n===1?'game.':'games.');
      result.suggested.reserveOnly=true;
      result.why.push(h.gain);
      if(s.bank[5] && !alt.give?.[5])result.why.push('You can use the silk on another card.');
      result.next=blockTip;
    }else if(alt.type==='reserve'){
      const gap=short(p,c),i=gap.findIndex(Boolean);
      if(h.ready && !h.prevents)result.heading=pts(now)+' now or '+c.points+' next turn?';
      if(h.prevents)result.why.push('Reserving would stop a rival from finishing.');
      else if(h.rival)result.why.push('A rival could buy this card now.');
      if(h.ready){
        result.buyNext=true;
        if(sum(gap)===1){
          result.focus=i;
          result.context='You had '+units(i,p.tokens[i])+'. You needed '+result.suggested.cost[i]+' in total.';
          if(!s.bank[i])result.bank='No '+(i===4?'gems':colors[i])+' left in the bank.';
          result.why.push('Silk covers the missing '+good(i)+'.');
        }else result.why.push('One silk covers the rest.');
      }
      result.next=h.prevents?'Before drawing, check whether a rival can finish on a card you can reserve.':
        h.scarce?'Before spending, check if one silk would let you buy a bigger card next turn.':
        'Check which cards a rival could buy before your next turn.';
    }else{
      const award=patron(p,s.charters,c);
      result.why.push('Score '+pts(h.direct)+' now'+(award?' including '+award.name:'')+' instead of '+now+'.');
      if(h.rival)result.why.push('A rival could buy this card now.');
      result.next=p.score+h.direct>=s.target?'Check for a winning purchase before you spend a turn setting up.':
        h.prevents?'Check which cards a rival could buy before your next turn.':
        award?'Check whether one purchase also earns a patron.':
        action.type==='take'?'Before collecting, check what you can score right away.':
        'Compare the points you can earn with the same goods.';
    }
    return result;
  }
  report.comparison=comparison;
  // Describe the play with the card actually bought. A market refill has
  // already replaced it by the time the score is displayed.
  function playedExample({before,action,charter},move){
    const player=before.players[before.turn];
    const card=action.type==='buy'?player.reserved.concat(before.rows.flat()).find(c=>c?.id===action.id):null;
    const spent=card?sum(A.payment(player,card)):0;
    const reserved=card && held(player,card);
    const points=(card?.points||0)+(charter?.points||0);
    let text;
    if(charter){
      if(reserved)text='saved a card that also earned a patron.';
      else if(card?.points)text='earned points and a patron in one turn.';
      else if(card && !spent)text='earned a patron with a free card.';
      else text='earned a patron.';
    }else if(!card)text=action.type==='take'?'collected goods.':'reserved a card.';
    else if(!points)text='built up discounts.';
    else if(!spent)text='scored without spending tokens.';
    else if(reserved)text='turned a reserved card into points.';
    else if(before.players.every(p=>!p.score))text='scored first.';
    else if(spent===1)text='scored with a low-cost card.';
    else text='scored '+pts(points)+' with one card.';
    return {move,text,points,spent,art:card?.art,patronArt:charter?.art};
  }
  function alternativeExample({before,charter},played,h){
    const player=before.players[before.turn],card=h.card;
    const example={move:h.move,art:card.art};
    if(h.race || h.block)return {...example,text:h.gain};
    if(h.route)return {...example,text:'One different token could have set up two scoring turns.'};
    if(h.alt.type==='reserve')return {...example,text:h.ready?
      'Reserving a card would have secured the next purchase.':'Reserving a card could have blocked a win.'};
    const paid=A.payment(player,card),cost=sum(paid);
    const goal=patron(player,before.charters,card);
    let text;
    if(player.score+h.direct>=before.target && before.players.every(p=>p.score<before.target)){
      text='A different purchase could have ended the game.';
    }else if(goal && !charter){
      text=cost<played.spent?'A cheaper card could have earned a patron sooner.':'Another card offered a patron right away.';
    }else if(cost===1 && paid[5] && played.points){
      text='One silk could have earned '+pts(h.direct)+' instead of '+played.points+'.';
    }else if(!cost){
      text=played.points?'A free card could have scored more.':'A free card was ready to score.';
    }else{
      text='Buying this card could have earned '+pts(h.direct)+'.';
    }
    return {...example,text,patronArt:goal?.art};
  }
  // The two lines in a tip refer to the same moment. The pictured option
  // comes from that move's legal alternatives, never a replacement card.
  function coachRow(match,analysis,h,names){
    const {seat,best}=analysis.insight;
    if(!h?.alt){
      if(best?.art!=null)return {seat,best};
      // A player can finish a very short game without buying a card.
      const i=match.entries.findIndex(e=>e.before.turn===seat && e.action.type==='reserve');
      if(i<0)return {seat,best};
      const {before,action}=match.entries[i],card=before.rows.flat().find(c=>c?.id===action.id);
      return {seat,best:{move:i+1,art:card.art,text:'reserved a card.'}};
    }
    const {move,card,action,alt}=h,entry=match.entries[move-1];
    const {before}=entry,p=before.players[seat],art=card.art;
    const actual=playedExample(entry,move);
    const row=(text,tip,image=art,patronArt)=>({
      seat,best:{move,text,art:image,patronArt},option:{move,text:tip,art}
    });
    if(h.race)return row('had two free ways to get the '+good(h.race.spare)+' discount.',
      h.gain,actual.art);
    if(h.route)return row('chose '+good(h.dropped)+' while the last '+good(h.added)+' was available.',
      'Take '+good(h.added)+' instead to set up '+pts(h.total)+' over two turns.');
    if(h.block)return row(actual.text,h.gain,actual.art??art,actual.patronArt);
    if(alt.type==='reserve'){
      const gap=card.cost.map((n,i)=>Math.max(0,n-p.bonus[i]-p.tokens[i]));
      if(h.ready && sum(gap)===1)return row((names[seat]==='You'?'were':'was')+
        ' one '+good(gap.findIndex(Boolean))+' token short of '+pts(card.points)+'.',
        h.prevents?'Reserve this card to cut off the finish.':'Reserve it now. Silk covers the gap.');
      // A block can be useful even when the new silk is insufficient.
      return row(actual.text,h.prevents?'Reserve this card to cut off the finish.':
        'Reserve it now. Silk covers the gap.',actual.art??art,actual.patronArt);
    }
    // Show the offered card only once. A free option is a single scoring
    // opportunity, irrespective of how many zero-point cards were on sale.
    const amount=pts(h.direct);
    const patronArt=patron(p,before.charters,card)?.art;
    const text=actual.points?'could score '+amount+' instead of '+actual.points+'.':
      free(p,card)?'could take '+amount+' without spending tokens.':
      'could already buy that card for '+amount+'.';
    return {seat,best:{move,text,art,patronArt}};
  }
  function coaching(match,names,reports){
    const picks=reports.map(r=>r.highlights.find(h=>h.rank>=210) ||
      r.highlights.find(h=>h.prevents) || r.highlights[0]);
    const players=reports.map((r,i)=>coachRow(match,r,picks[i],names));
    let brief=reports[0].summary.brief;
    const focus=picks.find(h=>h?.rank>=210 || h?.prevents) ||
      picks.find(h=>h?.race) || picks[0];
    if(focus?.rank>=210)brief='One purchase was enough to finish.';
    else if(focus?.race)brief='Take the discount with no backup first.';
    else if(focus?.block)brief=blockTip;
    else if(focus?.prevents)brief='Before drawing, check whether a rival can finish on a card you can reserve.';
    // Explain an immediate threat from that rival's own turn. No response,
    // later draw or final score is needed to pick the original suggestion.
    if(focus?.race || focus?.alt?.type==='reserve'){
      const prior=match.entries[focus.move-1].before;
      const reply=match.entries[focus.move]?.before,i=players.findIndex(p=>p.seat===reply?.turn);
      if(i>=0 && reply.turn!==focus.seat && prior.players.length===2){
        const card=reply.rows.flat().find(c=>c?.id===focus.card.id);
        const p=prior.players[reply.turn],goal=patron(p,prior.charters,focus.card);
        const gain=worth(p,prior.charters,focus.card);
        if(card && gain>=2 && A.payment(p,card) && A.payment(reply.players[reply.turn],card) &&
          (!goal || reply.charters.some(g=>g.id===goal.id))){
          const text=focus.race?
            'needed just one '+good(focus.race.scarce)+' discount for a 3-point patron.':
            'could already buy that card for '+pts(gain)+'.';
          players[i]={seat:reply.turn,best:{move:focus.move+1,art:card.art,
            patronArt:focus.race?.goal.art??goal?.art,text}};
        }
      }
    }
    return {brief,players};
  }
  // Keep the viewer fixed across both seats. A blind reservation belonging
  // to an opponent is only pictured if the purchase made it public.
  report.results=function(match,seat,names,locations,viewer){
    const mine=report(match,seat,names,locations,viewer);
    if(!mine)return null;
    const rival=topRival(mine.stats,seat).i;
    const other=report(match,rival,names,locations,viewer);
    return {brief:mine.summary.brief,players:[mine.insight,other.insight],
      coach:coaching(match,names,[mine,other])};
  };
  const levels=['easy','standard','expert','coach','shah'];
  const actionTypes=['buy','take','reserve','blind','pass'];
  // Scores are indexed by seat. The log starts at "first" and every action
  // advances one seat, including a pass. No deck reconstruction is needed.
  function recordedResult(game,statsOnly){
    const {scores,actions,botLevels}=game;
    if(!Array.isArray(scores))return null;
    const count=game.count??scores.length,first=game.first??0;
    if(count!==scores.length || count<2 || count>4 || !Number.isInteger(first) ||
        first<0 || first>=count || !scores.every(n=>Number.isInteger(n) && n>=0))return null;
    if(botLevels!=null && (!Array.isArray(botLevels) || botLevels.length!==count-1 ||
        !botLevels.every(level=>levels.includes(level))))return null;
    const high=Math.max(...scores);
    const leaders=scores.flatMap((score,i)=>score===high?[i]:[]);
    // Overall statistics can still count a clear winner in a score-only save.
    if(statsOnly && leaders.length===1)return {winners:leaders};
    if(!Array.isArray(actions) || !actions.length || (!statsOnly && actions.length%count))return null;
    const purchases=Array(count).fill(0);
    for(let i=0;i<actions.length;i++){
      const type=actions[i]?.type;
      if(!type || (!statsOnly && !actionTypes.includes(type)))return null;
      if(type==='buy')purchases[(first+i)%count]++;
    }
    const fewest=Math.min(...leaders.map(i=>purchases[i]));
    return {winners:leaders.filter(i=>purchases[i]===fewest),purchases};
  }
  function outcome(game){
    // Room archives use local mode with a list of player names.
    if(game?.over!==true || (!levels.includes(game.mode) && game.mode!=='local'))return null;
    if(game.names!=null && (!Array.isArray(game.names) || game.names.length!==game.scores?.length))return null;
    return recordedResult(game,false);
  }
  // The archive is newest first. A retry can finish differently, but only the
  // original completed attempt at a deal belongs in the practice record.
  function winStats(savedGames,current,seat=0,lineup=null){
    const seen=new Set();
    let wins=0,shared=0;
    function countGame(game){
      if(!game?.over || game.names || !levels.includes(game.mode))return;
      const {seed,mode,scores,botLevels}=game;
      if(!Number.isInteger(seed) || !Array.isArray(scores))return;
      const count=game.count??scores.length,first=game.first??0;
      if(!Number.isInteger(seat) || seat<0 || seat>=count)return;
      const result=recordedResult(game,true);
      if(!result)return;
      // Older saves contribute to overall results only. A lineup starts at
      // seat 1, in seat order regardless of who took the first turn.
      if(lineup!==null && (!Array.isArray(lineup) || lineup.length!==botLevels?.length ||
          !botLevels.every((level,i)=>level===lineup[i])))return;
      const key=[game.rules??1,seed,mode,count,first,...(botLevels??[])].join(':');
      if(seen.has(key))return;
      const {winners}=result;
      if(winners.includes(seat)){
        wins++;
        if(winners.length>1)shared++;
      }
      seen.add(key);
    }
    if(Array.isArray(savedGames)){
      for(let i=savedGames.length-1;i>=0;i--)countGame(savedGames[i]);
    }
    countGame(current);
    const games=seen.size;
    return {games,wins,shared,rate:games?Math.round(100*wins/games):null};
  }
  report.outcome=outcome;
  report.winStats=winStats;
  root.SilRoReport=report;
  if(typeof module!=='undefined'&&module.exports)module.exports=report;
})(globalThis);
