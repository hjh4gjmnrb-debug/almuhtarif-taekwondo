// WT Competition Rules & Interpretation, in force 1 November 2026: best-of-three match (Art. 7, 12, 14, 15.5, 16).
export const RULES = { rounds: 3, need: 2, roundSecs: 120, restSecs: 60, gap: 15, gjLoss: 5, punches: 4, late: 10, idle: 3, start: 1, alert: .6, area: 8, avoid: 3, cling: .7, holds: 4, back: 1 };
export const FOULS = {
  boundary: { en: 'Out of bounds' }, fall: { en: 'Falling down' }, avoid: { en: 'Avoiding the fight' }, cling: { en: 'Holding on' }, push: { en: 'Pushing out' },
  idle: { en: 'No attack' }, air: { en: 'Leg up without kicking' }, low: { en: 'Kick below the belt' },
};
const PASSIVE = ['boundary', 'fall', 'avoid', 'idle'];
export class Match {
  constructor(o = {}) { this.roundSecs = o.roundSecs || RULES.roundSecs; this.useGap = o.gap !== false; this.won = [0, 0]; this.history = []; this.round = 0; this.held = [0, 0]; this.spun = [0, 0]; this.clung = false; this.over = false; this.winner = null; this.log = []; this.nextRound(); }
  nextRound() { this.round++; this.clock = this.roundSecs; this.score = [0, 0]; this.gj = [0, 0]; this.turn = [0, 0]; this.punch = [0, 0]; this.hits = [0, 0]; this.firstPoint = null; this.firstHit = null; this.attempts = [0, 0]; this.ended = false; this.last = null; }
  tick(dt) { if (this.ended) return; this.clock = Math.max(0, this.clock - dt); if (this.clock <= 0) this.timeUp(); }
  point(side, pts, turning) { // valid point registered by the electronic protector
    if (this.ended) return 0; this.score[side] += pts; if (turning) this.turn[side] += pts; if (this.firstPoint === null) this.firstPoint = side; this.check(); return pts;
  }
  touch(side) { if (this.ended) return; this.hits[side]++; if (this.firstHit === null) this.firstHit = side; } // contact below the scoring threshold
  gamjeom(side, why) { // one Gam-jeom; the opponent gets 1 point, or 2 in the last ten seconds
    if (this.ended) return 0; const n = this.clock <= RULES.late && PASSIVE.includes(why) ? 2 : 1; this.gj[side]++; this.score[1 - side] += n; this.log.push({ round: this.round, side, why, n }); this.check(); return n;
  }
  both(why) { // a Gam-jeom for both at the same moment, counted together before anybody has lost the round
    if (this.ended) return 0; const n = this.clock <= RULES.late && PASSIVE.includes(why) ? 2 : 1; for (const s of [0, 1]) { this.gj[s]++; this.score[s] += n; this.log.push({ round: this.round, side: s, why, n }); } if (Math.min(...this.gj) >= RULES.gjLoss) this.timeUp(); else this.check(); return n;
  }
  check() {
    if (this.gj[0] >= RULES.gjLoss) return this.end(1, 'gj'); if (this.gj[1] >= RULES.gjLoss) return this.end(0, 'gj');
    const d = this.score[0] - this.score[1]; if (this.useGap && Math.abs(d) >= RULES.gap) this.end(d > 0 ? 0 : 1, 'gap');
  }
  timeUp() { const [a, b] = this.score; if (a !== b) return this.end(a > b ? 0 : 1, 'pts'); const [w, how] = this.superiority(); this.end(w, how); }
  superiority() { // Art. 15.5, in order
    if (this.turn[0] !== this.turn[1]) return [this.turn[0] > this.turn[1] ? 0 : 1, 'turn'];
    if (this.firstPoint !== null) return [this.firstPoint, 'first'];
    if (this.hits[0] !== this.hits[1]) return [this.hits[0] > this.hits[1] ? 0 : 1, 'hits'];
    if (this.firstHit !== null) return [this.firstHit, 'firstHit'];
    return [this.attempts[1] > this.attempts[0] ? 1 : 0, 'judges'];
  }
  rsc(winner) { this.end(winner, 'rsc'); this.over = true; this.winner = winner; }
  end(w, how) { if (this.ended) return; this.ended = true; this.last = { round: this.round, winner: w, how, score: [...this.score], gj: [...this.gj] }; this.history.push(this.last); this.won[w]++; if (this.won[w] >= RULES.need) { this.over = true; this.winner = w; } }
}
export const HOW = { pts: 'on points', gap: 'by a 15-point gap', gj: 'five gam-jeom against the opponent', turn: 'tied: more points from turning kicks', first: 'tied: first to score', hits: 'tied: more touches on the sensors', firstHit: 'tied: first touch on the sensors', judges: 'tied: judges’ decision', rsc: 'referee stops the match' };
