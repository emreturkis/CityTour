# Route

Why the tour is shaped the way it is. Seventeen stops, six acts, roughly 3h20
plus however long you sit on the hill at the end.

The player-facing text is in `clues.md`. How it runs is in `architecture.md`.


> **Current order (2026-12-19) — supersedes the numbering below.** The tour is two
> days. Day 1 is stops 01–08 as written, ending at the Fossar. El Born CCM was
> removed (its 1716 fact now opens the Ciutadella clue). Day 2 is told around
> Gaudí's death and runs in date order with no backtracking:
> 09 Ciutadella → 10 Arc de Triomf → **11 Gran Via 665**, the centenary plaque where
> the number 30 tram (Arc de Triomf–Plaça de Catalunya) hit Gaudí on 7 June 1926;
> answer *Santa Creu*, the hospital he died in, verify wording on site →
> 12 Sagrada Família (his tomb; Mallorca staircase now in its payoff) →
> 13 Hotel Continental → 14 Poliorama → 15 Plaça George Orwell →
> 16 Sant Felip Neri (the church Gaudí was walking to) → 17 Bunkers.
> Casa Batlló is now only an optional detour in stop 13's hint.
> `src/content/barcelona/en/stops.json` is the source of truth for the prose.

---

## The through-line

The Sagrada Família is not a Modernisme stop. It's the present-day stop, and it
hands the tour its argument.

The cross went up on the Tower of Jesus Christ in **February 2026** — 172.5m,
tallest church in the world, finished in the centenary year of Gaudí's death,
144 years after the first stone. The last piece still unbuilt, the stairway to
the Glory facade, requires demolishing a block of flats on Carrer de Mallorca.
Reported estimates of displaced residents run to around three thousand.

Which is the fight the player has been walking through all afternoon:

| | |
|---|---|
| **1716** | A thousand houses in La Ribera flattened to clear a field of fire for the Bourbon citadel |
| **1908** | Via Laietana cut straight through the medieval city; hundreds of buildings lost |
| **2026** | A block on Carrer de Mallorca, for a staircase to a church door |

Three centuries, one argument: who gets cleared out so the city can have the
thing it wants. Plant it at stop 09, cross it at stop 04, land it at stop 15.

---

## Why the original draft stalled

**It chained by fact, and the modern era has no riddles.** Every link in the
original four clues worked the same way: name a famous thing, and the name tells
you where to walk. Bastaixos → Bastaix. Orwell → his plaça. That needs a single
findable, quotable fact per stop, and Roman/medieval/1714/Civil War Barcelona are
full of them. The last ninety years are not. The Sagrada Família solves this
because the argument about it is live.

**The eras weren't stacked the way the city is.** The original notes grouped by
neighbourhood, so the chronology zig-zagged — Picasso before 1714, Modernisme
before the Civil War. Barcelona's layers are roughly concentric: Roman core,
medieval ring, 18th-century rupture east, Modernisme north in the grid, the
bunkers above everything. Walk outward and upward and the timeline sorts itself.

**Half the stops were ticketed interiors.** Now solved: every answer is readable
from the street, and the only interior in the route is the Poliorama lobby.

---

## The fix, in one rule

Change the *kind* of link once per act, and let the finale break the pattern.

- **Act I** — numbers and inscriptions (columns, altitudes, carved letters)
- **Act II** — carved figures; the bastaixos clue is the model for the whole act
- **Act III** — monument texts, which the Fossar gives you for free
- **Act IV** — a single date on an arch. Deliberately the odd one out: the act is
  a walk rather than a puzzle field, and the player needs a breather before the war
- **Act V** — plaques, and there are more than you'd think
- **Finale** — none of the above. At the bunkers the answer is a *sightline*.
  Modern Barcelona doesn't have a plaque. It has a view, and a crane.

With QR codes dropped this stops being a stylistic choice and becomes the whole
mechanic: nothing to install anywhere, every answer already carved, cast or
painted, and the player types what they found.

---

## The stops

### Act I · Barcino — c. 10 BC to 4th c. AD

Inside the walls. Every stop is four minutes from every other, because the whole
Roman city was 300 metres across.

**01 · Plaça Nova** — Roman gate towers, aqueduct arches, Brossa's letters.
The front door of Barcino. Letters, arches and towers are all countable and all
carved: this is where the player learns that answers live on stone, not signage.
*↓ 5 min · Carrer del Bisbe → Plaça de Sant Jaume → Carrer del Paradís*

**02 · Temple d'August** — Carrer del Paradís 10, free, easy to miss.
Four columns of the imperial cult temple standing in a medieval stairwell. The
millstone in the doorway marks the summit of Mont Tàber, 16.9m above the sea.
*↓ 3 min · Baixada de Santa Clara*

**03 · Plaça del Rei** — *optional*. Exterior only; the Roman city below is ticketed.
A medieval royal courtyard sitting directly on Roman streets, laundries and garum
vats. Trim this if tight — stop 04 makes the same argument outdoors and free.
*↓ 3 min · Baixada de la Llibreteria → Plaça de l'Àngel*

### Act II · The city outgrows its walls — 11th to 15th c.

Crossing Via Laietana is the act break, and the avenue is itself a wound — cut
through the medieval city in 1908. Plant that fact here. It pays off at stop 15.

**04 · Plaça de Ramon Berenguer el Gran** — Roman wall with a Gothic chapel on top.
Santa Àgata sits bodily on the rampart. Medieval Barcelona didn't clear the Roman
city away; it built on its shoulders. Say it here and the era transition needs no
further explaining.
*↓ 7 min · Via Laietana → Carrer de la Princesa*

**05 · Carrer de Montcada** — *corridor*. Merchant palaces; the Picasso Museum
fills five of them. Where the money that paid for Santa Maria del Mar lived. A
walked corridor, not a stop. Picasso stays off the spine — he's 1900s and Act IV
now covers that period properly.
*↓ 3 min · into Passeig del Born*

**06 · Passeig del Born** — the jousting ground. Original clue 1, reopened.
Needs a new first line: the clue opens with "You're now in El Born," but by this
point the player has been walking forty minutes.
*↓ 1 min*

**07 · Santa Maria del Mar** — the bastaixos on the bronze doors.
The best link in the set, and it lands exactly where it should: the bar is
**Bastaix**, Plaça del Fossar de les Moreres 5, named for the porters on the door
and physically on the Fossar square. Confirmed. Hold back the 1936 fire — it's
the hinge into Act VI and stronger as a memory.
*↓ 1 min · around the apse*

### Act III · 1714 and what came after — 1714 to 1888

Two stops, five hundred metres, one argument: the siege, the punishment, and
what the punishment eventually turned into.

**08 · Fossar de les Moreres** — the eternal flame, the inscription, La Diada.
Original clue 3, split in half. Keep the 1714 material here; the Orwell riddle
moves to the Act IV walk, where it has somewhere to land.
*↓ 8 min · Carrer del Rec → Carrer de la Ribera → Passeig de Picasso*

**09 · Parc de la Ciutadella** — the fortress a thousand houses in La Ribera were
cleared for in 1716. That fact opens the clue; it used to be a stop of its own at
the El Born CCM, removed 2026-12-19.
The framing that matters: it was a fortress *facing the wrong way*. Verboom's
design, the largest in Europe when it went up, barracks for eight thousand troops
in a city of about thirty-five thousand, guns laid on the streets rather than the
sea, and a cleared glacis in front so nothing could block the view of it. That
clearing is the tell — it was built to be looked at, every day, by people standing
in what was left of their own neighbourhood. Architecture as a boot on a neck, and
it held for 150 years.

Demolished 1869 at the city's insistence, made a park, host to the 1888 World's
Fair. The Parliament of Catalonia now sits in the Bourbon arsenal.

*Optional extra beat:* the people cleared out of La Ribera waited about forty years
to be rehoused, and when Barceloneta was laid out in 1753 the records treat housing
them as a secondary consideration.
*↓ 5 min · Passeig de Lluís Companys → Arc de Triomf*

### Act IV · The city builds itself a new one — 1888 to 1926

One stop and a walk. This act fixes the geography: instead of doubling back west
through the Born — the retrace in the earlier draft — the player goes north into
Cerdà's grid and comes down Passeig de Gràcia straight into the Civil War.

**10 · Arc de Triomf** — *gate*. The main entrance to the 1888 World's Fair.
Not Roman, not about a battle: a welcome mat in red brick for the fair that
announced Barcelona to the world. The avenue leading to it is Passeig de Lluís
Companys, which plants the name of the president Franco shot in 1940 an act before
it's needed.
*↓ 15 min · Metro L1 → L4, then on foot down Passeig de Gràcia*

**— · Casa Batlló** — *waypoint, not a stop*. Passeig de Gràcia 43.
Number 43 is on the only sensible route from the arch to the Rambla, so the player
walks past the dragon's back and the lance whether or not they're made to stand
there. Narrate it — house of bones, block of discord, three rival architects
out-building each other in public — and plant one line: *you'll meet the man who
built this again at the end of the day.*

**The Orwell riddle rides on the end of this walk.** Change only the destination:
not his plaça, but the hotel on La Rambla where his wife waited. Keeps the player
moving south and saves the square for stop 13, where it lands harder.
*↓ 8 min · down Passeig de Gràcia to Plaça de Catalunya*

### Act V · The city at war — 1936 to 1939

Runs north to south down the Rambla and into the Gothic Quarter, which is both
chronological and downhill. Ends eighty metres from stop 01.

**11 · Hotel Continental** — La Rambla 138, and the Telefónica on the corner.
Eileen Blair's hotel. Orwell arrived December 1936 into a city where the militias
held the street. Across the square, the exchange whose seizure started the May
fighting five months later.
*↓ 3 min · down La Rambla to no. 115*

**12 · Teatre Poliorama** — La Rambla 115, plaque in the RACAB lobby.
The stop the original draft was missing. Orwell spent three nights of the May Days
of 1937 on this roof, at the observatory, guarding the POUM building across the
street. The plaque records it in one quotable sentence. Permanent and free.
*↓ 6 min · Rambla → Carrer dels Escudellers*

**13 · Plaça de George Orwell** — the surveillance irony. Original clue 4.
No longer the end of the line: now the legacy beat, which is what it always was.
Arriving at the square named for him lands harder than being sent to find it cold.
*↓ 7 min · back up through the Gothic Quarter*

**14 · Plaça de Sant Felip Neri** — the shrapnel-scarred church, January 1938.
Two bombs, forty-two dead, most of them children sheltering in the basement. The
scars are still in the wall and the city has deliberately never repaired them.
The closing move on Ciutat Vella: the player is eighty metres from stop 01. They
walked two thousand years and came back to the same square kilometre, cratered.
*↓ 20 min · Metro from Jaume I or Urquinaona to Sagrada Família*

### Act VI · Now — 2026

**15 · Sagrada Família** — Passion facade from the street, no ticket.
Begun 1882. Gaudí took over in 1883, lived on site, was hit by a tram in 1926 and
buried in the crypt. Ten years later, in the same July that gutted the church at
stop 07, a mob burned that crypt and destroyed his workshop — models, drawings,
plans. Everything built since has been an argument about what he meant.

The 4×4 magic square on the Passion facade sums to 33 in every row, column and
diagonal. Carved, free, on the street, numeric — the best puzzle object on the
route. Pace the act so it's the last thing they solve.
*↓ 35 min · Metro L5 to El Coll–La Teixonera, then the climb*

**16 · Bunkers del Carmel** — Turó de la Rovira. Gates close 19:30 summer, 17:30 winter.
An anti-aircraft battery built in 1937 to shoot at the planes that hit Sant Felip
Neri. After the war the emplacements became a shanty town, Els Canons, lived in
until 1990.

No riddle. Give the player a horizon and a list: Santa Maria del Mar's two towers,
the green of the Ciutadella, the tower they stood under an hour ago, the Olympic
port that didn't exist in 1985, the cruise ships. Every era they walked through,
flat and at once, still being added to.

**Put the closing-time warning in the clue at stop 14, not at the bunker.**
By the time they're up there it's too late.

---

## Where the time went

Adding Gaudí cost less than it looked. Demoting Casa Batlló to a waypoint and
folding the Hotel Continental's material into the walk removed two stops and about
thirty minutes, and Act IV deleted the earlier draft's worst leg — the fifteen-minute
retrace west from the Ciutadella through streets already seen. About **3h20** now.

**If it needs to come down further:** stop 03 is the only one with no load-bearing
job. Ten minutes.

**The split, if playtesting says three hours is too much:** Acts I–III end at the
Ciutadella and make a clean two-hour *old city* tour. Acts IV–VI make a second
ninety-minute *modern city* tour starting at the Arc de Triomf. Both halves carry
the 1716/1908/2026 rhyme, so playing both is rewarded and neither feels truncated.

---

## Fact checks

**Confirmed — Bastaix.** Real, open, Plaça del Fossar de les Moreres 5, named for
the porters on the church door. "Turn your back on the tapas bar" is geographically
exact.

**Confirmed — Orwell's wound.** Throat, 20 May 1937, Aragon front near Huesca; the
bullet missed the carotid. *Homage to Catalonia*, then *Animal Farm* and *1984*.

**Confirmed — the tower.** Upper arm of the cross installed 20 February 2026,
completing the exterior of the Tower of Jesus Christ at 172.5m. Interior work
continues into 2027–28, so "finished" is a headline, not a fact — which is useful,
because the clue can say so.

**Rewrite — Santa Maria del Mar's fire.** The original note says the church was
"hit during the Civil War." It wasn't bombed. It was set alight in July 1936, in
the anticlerical burnings of the war's first days, and burned for eleven days. That
fire took the Baroque additions and left the bare Gothic bones everyone now admires.
Better story, and it's the exact hinge into stop 15.

**Verify — the Inquisition hanging people in the Born.** The Born hosted public
executions and festivals, but the tribunal sat at the Palau Reial on Plaça del Rei,
and the specific claim is the kind of thing guides repeat. Currently cut pending a
source.

**Soften — "first plaça with 24-hour surveillance."** Widely repeated locally, hard
to source. Phrase it as what the neighbourhood says and the irony survives even if
the claim doesn't.

**Check numbers — the Carrer de Mallorca evictions.** Reported figures vary
depending on whether they count residents of the block or everyone affected. Around
three thousand is most commonly cited. Attribute it carefully — this is a live
political fight, and the one place in the tour describing something that hasn't
happened yet.

---

## Settled

1. Build the whole thing first, split later if it runs long. Split points marked above.
2. Casa Batlló is a waypoint, not a stop — mentioned in passing, called back at stop 15.
3. No QR codes. Typed answers only, all readable off something permanent in the street.
4. Two registers, visitor and local, written for every stop.

## What's left

**Four answers need confirming on foot:** the lamp count on the Passeig del Born
(and where the count starts and stops); the exact number and wording on the Sant
Felip Neri memorial; whether the bunker signage names Els Canons in a form a player
can type; and a source for the Inquisition claim.

**Stop 13 needs a second question.** The Orwell square's answer is its nickname,
which nobody has written down anywhere — fine for a local, unwinnable for a visitor.
Either accept the sculpture in the square as an alternative, or give the visitor
register a different question entirely.
