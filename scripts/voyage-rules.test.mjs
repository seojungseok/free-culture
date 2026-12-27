import assert from "node:assert/strict";
import {
  arrival,
  depart,
  face,
  lap,
  order,
  ports,
  sail,
  settle,
  vote,
  voyage,
  where,
  who,
  wrap,
} from "../components/arcade/voyage.ts";
let seed = 17;
Math.random = () =>
  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
let turns = 0,
  games = 0,
  guests = 0,
  sets = 0,
  landings = 0,
  proposed = 0,
  accepted = 0;
const wins = [0, 0, 0, 0];
for (let count = 2; count <= 10; count++) {
  const names = Array.from({ length: count }, (_, i) => String(i + 1));
  for (const rounds of [6, 10, 14]) {
    for (let test = 0; test < 80; test++) {
      let s = voyage(names, rounds),
        elections = 0;
      const playstyle = (i) => (test + i) % 4;
      assert.equal(new Set(s.islands.map((t) => t.key)).size, 16);
      for (let k = 0; k < rounds * count; k++) {
        if (s.phase === "vote") {
          elections++;
          assert.equal(lap(s) % 3, 0);
          for (let i = 0; i < count; i++) s = vote(s, i % 2);
          assert.equal(s.policies.length, count % 2 ? 1 : 2);
          assert(s.players.every((p) => p.sail));
        }
        assert.equal(s.phase, "ready");
        assert.equal(who(s), k % count);
        s = depart(s);
        assert.equal(depart(s), s);
        assert.equal(sail(s, 0, false), s);
        const i = who(s),
          p = s.players[i],
          style = playstyle(i);
        assert(face(s) > 0 && face(s) <= 6);
        assert.notEqual(where(s, 1, false), where(s, -1, false));
        if (!p.sail) assert.equal(sail(s, 1, true), s);
        const moves = [];
        for (const dir of [1, -1]) {
          for (const boost of p.sail ? [false, true] : [false]) {
            const at = where(s, dir, boost);
            const { options } = arrival(s, at);
            for (const [choice, o] of options.entries()) {
              if (!o.enabled) continue;
              // 0 prioritizes visible stars, 1 building, 2 travel, 3 picks at random.
              const bonus =
                style === 1 && o.build ? 3 : style === 2 && o.gift ? 2 : 0;
              moves.push({
                dir,
                boost,
                choice,
                weight:
                  style === 3
                    ? Math.random()
                    : o.points + bonus - Number(boost) * 0.3,
              });
            }
          }
        }
        const action = moves.sort((a, b) => b.weight - a.weight)[0];
        const before = JSON.stringify(s);
        const t = sail(s, action.dir, action.boost);
        assert.equal(sail(t, 1, false), t);
        const at = where(t),
          o = arrival(t, at).options[action.choice];
        let result = settle(t, action.choice);
        if (result.phase === "offer") {
          proposed++;
          const owner = t.islands[at].owner;
          assert.deepEqual(result.players, t.players);
          assert.deepEqual(result.islands, t.islands);
          assert.equal(settle(result, 1), result);
          const declined = settle(result, 0);
          assert.equal(declined.players[i].wood, p.wood);
          assert.equal(declined.islands[at].level, 1);
          const joint = settle(result, 2);
          assert.equal(joint.islands[at].owner, owner);
          assert.equal(joint.islands[at].level, 2);
          assert.equal(joint.players[i].wood, p.wood - 2);
          if (test % 3) {
            accepted++;
            result = joint;
          } else {
            result = declined;
            Object.assign(o, arrival(t, at).options[0]);
          }
        }
        assert.equal(settle(result, action.choice), result);
        assert.equal(before, JSON.stringify(s));
        assert.equal(
          result.players[i].at,
          wrap(p.at + action.dir * (face(s) + Number(action.boost))),
        );
        assert.equal(result.players[i].stars, p.stars + o.points);
        if (o.gift)
          assert.equal(
            result.players[s.islands[at].owner].stars,
            s.players[s.islands[at].owner].stars + o.gift,
          );
        assert(result.players[i].wood >= 0);
        assert(result.players[i].stamps.length < 4);
        turns++;
        s = result;
      }
      assert.equal(s.phase, "done");
      assert.equal(elections, Math.floor(rounds / 3));
      assert.equal(new Set(order(s)).size, count);
      assert.equal(
        s.players[order(s)[0]].stars,
        Math.max(...s.players.map((p) => p.stars)),
      );
      games++;
      wins[playstyle(order(s)[0])]++;
      for (let i = 0; i < count; i++) {
        guests += s.players[i].guests;
        sets += s.players[i].sets;
        landings += ports(s, i);
      }
    }
  }
}
console.log({ games, turns, guests, sets, landings, proposed, accepted, wins });
