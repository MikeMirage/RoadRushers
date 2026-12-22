import {acquisition} from '../src/economy-config.js';

// Arrange a completed deck at the garage door, leaving the original wallet
// untouched after a real purchase. Journey tests without fixtures play from zero.
export function fundDeck(league,id='borough'){
  const {cards,cr}=acquisition(id);
  league.transaction(s=>{s.cards[id]=cards;s.credits+=cr;});
}
