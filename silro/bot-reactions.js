// Cosmetic only. Use the public table as it stood before the move and the
// resulting scores. Don't consult the bot's plans, the draw pile or any RNG.
(function(root){
  'use strict';
  function reaction(before,action,after,isBot){
    if(!before || before.over || after.over || after.ply!==before.ply+1 ||
       after.players.some(player=>player.score>=after.target))return null;
    const {turn,players}=before;
    const actingBot=isBot(turn);
    const close=after.target-2;
    if(actingBot && players[turn].score<close && after.players[turn].score>=close){
      return {seat:turn,kind:'happy'};
    }
    if(action.type!=='buy' && action.type!=='reserve')return null;
    const card=before.rows.flat().find(c=>c && c.id===action.id);
    if(!card)return null; // A private reservation never blocks an open purchase.

    // Only a real opportunity to score counts. One face per move, giving
    // priority to a lost finish and breaking ties in turn order.
    const A=root.SilRo;
    let blocked=null;
    for(let offset=1;offset<players.length;offset++){
      const seat=(turn+offset)%players.length;
      const player=players[seat];
      if(isBot(seat)===actingBot || !A.payment(player,card))continue;
      const patrons=A.eligiblePatrons({...before,turn:seat},{type:'buy',id:card.id});
      const patron=patrons.find(p=>p.cost[card.bonus]>player.bonus[card.bonus]);
      const value=card.points+(patron?.points||0);
      if(player.score+value>=before.target){blocked=seat;break;}
      if(value>=3 && blocked===null)blocked=seat;
    }
    if(blocked===null)return null;
    return actingBot ? {seat:turn,kind:'sneaky'} : {seat:blocked,kind:'speechless'};
  }
  root.SilRoBotReaction=reaction;
  if(typeof module!=='undefined' && module.exports)module.exports=reaction;
})(globalThis);
