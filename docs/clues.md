# Clues

Every clue text, both registers. Seventeen stops. This is the source the eventual
`src/stops.json` is written from.

Route reasoning is in `route.md`. Answers appear in full below — this file must
never leave a private repo.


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

## Pending restructure

**These clues are not yet in their final shape.** Each stop below opens by paying
off the *previous* stop's answer and then gives the next instruction, all in one
block. For mobile that has to split in two:

- **Panel A — the clue.** Short, ~60 words, one instruction. What the player reads
  while walking.
- **Panel B — the payoff.** The history, shown only after they've answered. What
  they read standing still.

So each stop's opening history paragraphs move onto the *previous* stop's unlock
screen. Do this before writing the JSON, not after.

## Matching

Forgiving by normalization only — case, accents, punctuation and articles all
collapse before the answer becomes a decryption key. Anything beyond that needs its
own sealed variant, listed per stop. No fuzzy distance matching; see `CLAUDE.md`.

Four answers are marked **verify on site**.

---

# Act I · Barcino
*c. 10 BC — 4th c. AD*

## 01 · Plaça Nova
*Opening clue — delivered when the player starts*

**Visitor**

> Somewhere under this city there is a hill so low that nobody notices climbing it.
> Two thousand years ago a few hundred Roman veterans stood on it, looked at the sea,
> and decided this would do.
>
> Go to the square in front of the cathedral. Put the cathedral at your back and find
> two round towers standing either side of a gap. That gap is the front door of a city
> that no longer exists.
>
> **A poet left that city's name lying around the square, in seven big letters at about
> waist height. Type it.**

**Local**

> We start at the front door. Not the cathedral — the thing the cathedral was parked
> next to.
>
> Two towers, an aqueduct, and Brossa's letters lying about the square where everyone
> photographs them without reading them.
>
> **Read them. Type the name.**

**Answer:** `barcino`

**Hints**
1. *Where to stand* — Plaça Nova, the wide open space at the top of Carrer del Bisbe, where the Gothic Quarter runs into the modern street.
2. *What to look at* — The letters are freestanding at ground level, near the towers, in front of the architects' building. Seven of them, scattered as if dropped.
3. *The answer* — Barcino.

**Payoff**

> **Barcino.** Probably not a Latin word at all — the Romans most likely took it from
> the Iberians who were already here, and dressed it up as *Colonia Iulia Augusta
> Faventia Paterna Barcino*, which is a great deal of name for a town of a few thousand.
>
> The whole city was about three hundred metres across. You could walk out of it in four
> minutes, and over the next few hours you're going to walk out of it about six times
> without noticing.
>
> The towers aren't the original ones. Augustus's veterans built something modest. This
> is the rebuild, around the fourth century, when the empire got nervous and Barcino
> thickened its walls to eight metres in places. That paranoia is why anything survived.

---

## 02 · Temple d'August
*Carrer del Paradís 10 · free · 5 min from stop 01*

**Visitor**

> Romans put their temple on the high ground. The high ground here is a hill called Mont
> Tàber, about sixteen metres above the sea, and you have already walked over the top of
> it without noticing.
>
> Find the street called Paradise. Number 10. The door looks like a bike shed, and it's free.
>
> **Inside the courtyard, columns are standing exactly where they were put down under
> Augustus. How many?**

**Local**

> Barcino was three hundred metres across and you've walked over the summit of Mont Tàber
> more times than you've noticed it.
>
> Carrer del Paradís. You know the door. It's free and it always has been.
>
> **Count what's standing in the courtyard.**

**Answer:** `4` — accept: `four`, `quatre`, `cuatro`

**Hints**
1. *Where to stand* — Carrer del Paradís, a very short lane off Carrer de la Llibreteria behind the cathedral. Three minutes. Easy to walk past twice.
2. *What to look at* — Through the hallway of the hiking club, then left. The columns are floodlit in a room reaching up through the whole building. Look to the right of the door, at head height — the plaque there marks the summit of the hill.
3. *The answer* — Four.

**Payoff**

> Four — and three of them have never moved. They have been standing there for two
> thousand years while a medieval apartment block was built around them, and most of the
> people living in that block had no idea.
>
> The plaque to the right of the door marks the top of Mont Tàber. Sixteen point nine metres. That is the entire
> reason this city is where it is: not a mountain, not a harbour, just a bump in the
> coastal plain big enough to see from and dry enough to build on.
>
> From here, everything is downhill. That is how you'll know you were on the hill.

---

## 03 · Plaça del Rei
*Exterior only · 3 min · optional stop*

**Visitor**

> Four. Three of them have never moved.
>
> Now walk downhill. Everything from here is downhill, which is how you know you were
> standing on the hill.
>
> Behind the cathedral you'll find a closed courtyard of grey stone with a fan of arches
> on one side and a watchtower climbing five storeys on the other. This was the courtyard
> of the counts of Barcelona, and under the paving — literally under your feet — are the
> Roman streets, the laundry, and the vats where they made fish sauce.
>
> **A chapel opens off this courtyard, named for a saint. In fifteen minutes you'll see
> the back of the same chapel from the other side of the block, and it will make a great
> deal more sense then. Name her.**

**Local**

> Downhill from the temple to the courtyard everyone crosses on the way to somewhere else.
>
> **Name the chapel. You'll meet its other end shortly.**

**Answer:** `santa agata` — accept: `agata`, `agatha`, `saint agatha`, `st agatha`, `santa agueda`

**Hints**
1. *Where to stand* — Plaça del Rei, via Baixada de Santa Clara. Two minutes. Stand at the bottom of the big steps and turn around.
2. *What to look at* — The tall narrow building on your left as you enter, with a single great window and a bell tower shaped like a spike. Her name is at the door.
3. *The answer* — Santa Àgata.

**Payoff**

> **Santa Àgata.** Keep hold of her — in fifteen minutes you'll walk around this block and
> see the back of this same chapel from the other side.
>
> What's under your feet is a whole quarter of Barcino, preserved because the medieval city
> didn't clear it away; it built on top and kept going. Roman shopfronts, a dyeing works, a
> laundry that used collected urine as bleach, and the vats for *garum*, the fermented fish
> sauce the Romans put on everything, which smelled exactly as bad as it sounds.
>
> Nothing in this city replaced anything. It was all just stacked.

---

# Act II · The city outgrows its walls
*11th — 15th c.*

## 04 · Plaça de Ramon Berenguer el Gran
*3 min · the Roman wall with the chapel on top*

**Visitor**

> Santa Àgata. Now walk around the block and look at what she's standing on.
>
> That is the Roman wall — not the modest one Augustus's veterans built, but the enormous
> one thrown up around the fourth century when the empire started getting nervous. Eight
> metres thick in places. When medieval Barcelona wanted a royal chapel it didn't clear the
> wall away. It built on its shoulders, which is the single most useful thing to understand
> about this city: nothing here replaced anything. It was all just stacked.
>
> **In the square below the wall, a man sits on a horse. He is the reason this square has
> the name it has. Give me his name.**

**Local**

> Round the block, and there she is on top of eight metres of fourth-century wall. Nothing
> in this city replaced anything — it was stacked.
>
> **The man on the horse. Name.**

**Answer:** `ramon berenguer` — accept: `ramon berenguer iii`, `berenguer`

---

## 05 · Carrer de Montcada
*7 min · corridor stop, walked not stood in*

**Visitor**

> The avenue you're about to cross is younger than your great-grandmother. In 1908 the city
> drove Via Laietana straight through the medieval quarter to connect the new districts to
> the port, and several hundred buildings came down for it. Remember that you crossed it.
> It comes back at the end.
>
> On the far side, the streets stop being Roman and start being medieval, which means they
> are named after whatever was made in them: silversmiths, blanket-makers, hatters. Walk
> down Carrer de Montcada — the palaces on both sides belonged to the merchants who got rich
> on the sea — and come out at the bottom.
>
> **Down there, find the street named for the men who made hats. Type its name.**

**Local**

> Cross Laietana — the 1908 scar. Remember it, it comes back.
>
> Down Montcada, past the palaces, out at the bottom.
>
> **The street named for the hatters. Type it.**

**Answer:** `sombrerers` — accept: `carrer dels sombrerers`, `sombrereres`

---

## 06 · Passeig del Born
*2 min · original clue 1, reopened*

**Visitor**

> Hatters, silversmiths, blanket-makers — you've walked out of the Roman city and into the
> one that paid for itself.
>
> Now step into the wide street just east of the big church. This is El Born, one of the
> busiest few hundred metres in Barcelona, and it is shaped like that for a reason: it was
> a jousting ground. Look past the cocktail bars and the queues and put knights in it, at
> full gallop, with a crowd on both sides where the terraces are now. *Born* is the old word
> for exactly that — the tournament ground. The neighbourhood is named after the sport.
>
> **Beautiful lamps line this stretch. Count them.**

**Local**

> East of the church, into the tournament ground. Same crowd on both sides, different sport.
>
> **Count the lamps.**

**Answer:** *to be filled in on site*

> ⚠️ **Verify on site.** Count them yourself and decide where the Passeig starts and stops
> for counting purposes — then say so in the clue ("between the church end and the old
> market"), or the answer is unwinnable. If the count is ambiguous, swap to the year cast
> into the old market's ironwork.

> **Note.** The Inquisition line from the original draft is cut for now. The Born did host
> public executions, but the tribunal sat at the Palau Reial, and the specific "they hanged
> people in these streets" claim is the kind of thing repeated on tours. Wants a source.

---

## 07 · Santa Maria del Mar
*1 min · original clue 2, intact*

**Visitor**

> Now turn to the church. It went up in fifty-five years in the fourteenth century, which
> for a Gothic building is indecently fast, and it was not built by a king or a bishop with
> a treasury. The parish built it. Fishermen, sailors, and the porters of the port paid for
> it and hauled it — every block of stone carried on human backs from the quarry on
> Montjuïc, across the city, to this spot.
>
> Go to the main door and look at the bronze. Two men are carved there, bent under a block
> of stone.
>
> **They were a guild, and they had a name. What were they called?**

**Local**

> Fifty-five years, no royal money, every stone off Montjuïc on somebody's back.
>
> **The two on the door. Name the guild.**

**Answer:** `bastaixos` — accept: `bastaix`, `els bastaixos`, `bastaixes`

---

# Act III · 1714 and what came after
*1714 — 1888*

## 08 · Fossar de les Moreres
*1 min · original clue 3, split in half*

**Visitor**

> The bastaixos. Their name is still on a bar around the corner from the church — walk to
> it, then turn your back on it.
>
> What you're facing is a graveyard. In September 1714, after fourteen months of siege,
> Barcelona fell to the Bourbon army, and the defenders were buried in this ground under the
> mulberry trees. The date was the eleventh. Catalonia's national day is the anniversary of
> losing — La Diada, every 11 September, the day the city surrendered and the laws, the
> institutions and the language began to be dismantled.
>
> The paving is brick-red on purpose. The flame on the arch has not gone out since it was lit.
>
> **There is an inscription here. It ends by saying that even if the flags are lost, this
> ground will be the urn of something. Type that last word.**

**Local**

> Their name is on the bar. Go to it, then turn around.
>
> You know what this is and you know what date it is.
>
> **Last word of the inscription.**

**Answer:** `honor` — accept: `honour`, `l'honor`, `de l'honor`

---

## 09 · Parc de la Ciutadella
*6 min · the fortress those houses were cleared for*

**Visitor**

> Walk east, past the big hall of iron and glass at the top of the Passeig. After the siege the
> winners flattened a thousand houses of the neighbourhood around it, La Ribera, and gave the
> people who lived in them nothing. Everything green ahead of you is the footprint of the
> fortress they built on the rubble —
> and the important thing about it is not that it was a fortress. It's that it was a fortress
> *facing the wrong way*.
>
> Philip V handed the job to a military engineer called Verboom, and what went up between
> 1714 and the 1720s was, at the time, the largest fortress in Europe: a five-pointed star
> with barracks for eight thousand soldiers. Eight thousand. Barcelona had about thirty-five
> thousand people. One armed man for every four civilians, quartered permanently inside the
> city, in a building designed so that its guns covered the streets rather than the sea.
>
> And they cleared the ground in front of it — the *glacis*, a bare killing field where
> nothing was allowed to be built — so that the fort would be visible from everywhere in the
> neighbourhood and there would be no approach to it under cover. That was the point. It was
> not there to repel an invasion. It was there to be looked at every single day by people who
> had just lost a war, from houses that had been taken from them, so that they would
> understand precisely what their situation was. It was architecture as a boot on a neck, and
> it worked for a hundred and fifty years.
>
> The city was not allowed to touch it until 1869. It demolished it with enthusiasm, made the
> ground a park, and in 1888 threw a World's Fair on top of it. Three buildings survived. One
> was where the garrison kept its weapons.
>
> **The Parliament of Catalonia sits inside that building today. What was it called when it
> belonged to the fortress?**

**Local**

> La Ribera came down in 1716 to clear the ground for it. The green is the footprint. Verboom, 1714, the largest fortress in Europe — barracks for
> eight thousand men in a city of thirty-five thousand, guns laid on the streets, and a
> cleared glacis in front so nobody could forget it was there.
>
> It wasn't built to defend anything. It was built to be looked at, by people standing in
> what was left of their own neighbourhood.
>
> **Three buildings survived 1869. Parliament sits in one. What was it originally?**

**Answer:** `arsenal` — accept: `l'arsenal`, `the arsenal`, `armoury`, `arsenal de la ciutadella`

> **Optional extra beat.** The people cleared out of La Ribera waited about forty years to be
> rehoused, and when Barceloneta was laid out in 1753 the paperwork treats housing them as a
> secondary consideration. The grid of narrow blocks by the port is what they eventually got.

---

# Act IV · The city builds itself a new one
*1888 — 1926*

## 10 · Arc de Triomf
*5 min · gate stop · the whole Modernisme act, compressed*

**Visitor**

> Leave the park by the north gate and walk up the avenue. Note its name as you go: Passeig
> de Lluís Companys, for the president of Catalonia who was arrested in France, handed to
> Franco, and shot at Montjuïc castle in 1940. Hold on to that name — you'll want it shortly.
>
> At the end stands a triumphal arch in red brick, which is not Roman and does not commemorate
> a battle. It was the front door of the World's Fair: the moment this city stopped being a
> garrison town and started selling itself. The frieze shows Barcelona receiving the nations.
>
> **What year was the fair?**

**Local**

> Out the north gate, up Lluís Companys — remember the name, it comes back — to the brick arch
> that isn't Roman and isn't about a war.
>
> **The year of the fair.**

**Answer:** `1888`

---

## 11 · Hotel Continental
*La Rambla 138 · narrated on the walk down Passeig de Gràcia · the Orwell riddle*

**Visitor**

> 1888. Everything the fair promised got built in the forty years after it, in the grid north
> of the old city — straight streets with their corners cut off at forty-five degrees, drawn
> by Cerdà in 1859 for a traffic that had not been invented yet. New money, new district, new
> architecture, and a bourgeoisie competing facade by facade.
>
> Walk down Passeig de Gràcia towards the big square. On your right, at number 43, is a house
> with almost no straight lines in it: the roof is the scaled back of a dragon and the turret
> is the lance driven into it, the balconies are masks or skulls depending who you ask, and
> everyone calls it the house of bones. Its neighbours hired rival architects to out-do it,
> which is why the block is called the block of discord. Look at it as you pass. You'll meet
> the man who built it again at the end of the day.
>
> Keep walking. That house went up in 1906. Thirty years later the city that built it went to
> war with itself.
>
> Catalonia had lost its institutions in 1714 and spent two centuries clawing them back. Then
> Europe turned towards a second great war, and Barcelona fought fascism ahead of everybody
> else — Franco's coup was beaten in these streets in July 1936 by workers with pistols, and
> for the better part of a year the city ran itself.
>
> One of the most famous writers in the world came to support that revolution. He joined the
> POUM militia, fought on the Aragon front, and was shot through the throat — the bullet missed
> his carotid artery by about a millimetre, which is a wound almost nobody survives. He did. He
> went home and wrote two books, one of which is the reason we all have a word for a world where
> fascism has won and people are crushed under a vicious dictatorship. I wonder where he got the
> idea.
>
> **Find his name. Then find the hotel on La Rambla where his wife stayed while he was at the
> front, and type its name.**

**Local**

> Into the grid. Chamfers, new money, one facade shouting at the next.
>
> Number 43 on your right as you go down — dragon's back, lance, house of bones, block of
> discord. Don't stop. You'll meet him again tonight.
>
> 1906 money. Thirty years later the same city was shooting at itself. An Englishman came for
> the revolution, took a bullet through the throat at Huesca that missed the carotid by a
> millimetre, went home and gave us the adjective.
>
> **Not his square — not yet. The hotel on the Rambla where Eileen waited. Name it.**

**Answer:** `continental` — accept: `hotel continental`, `continental barcelona`

> **Note.** The original riddle, almost word for word; only the destination changed. Sending
> them to the hotel instead of the square keeps the walk moving south and saves the square for
> stop 13. Casa Batlló is a waypoint here rather than a stop — the player passes number 43 on
> the only sensible route, so it costs nothing and sets up the callback at stop 15.

---

# Act V · The city at war
*1936 — 1939*

## 12 · Teatre Poliorama
*3 min · La Rambla 115 · plaque in the RACAB lobby*

**Visitor**

> Eileen Blair stayed here while her husband was in the trenches. Look up the Rambla to the
> square at the top: the tall building on the corner is the old telephone exchange, and in May
> 1937 the government sent the police to take it back from the anarchist union that had been
> running it since the revolution. The city went to war with itself for five days over a
> switchboard. Communists, anarchists and the POUM shot at each other in these streets while
> the actual war was going on eighty kilometres away.
>
> Your writer was not in the hotel for that. He was three hundred metres down the Rambla, on a
> roof, at an observatory, guarding his party's building across the street with a rifle for
> three nights.
>
> **Go to number 115 and walk into the lobby. There's a plaque. It names the book he wrote
> about it. Type the title.**

**Local**

> Look up the Rambla — the Telefónica on the corner, and five days of fighting over a
> switchboard while the real war happened at Huesca.
>
> He spent three nights of it on a roof at number 115, under the observatory dome.
>
> **The plaque in the lobby names a book. Title.**

**Answer:** `homage to catalonia` — accept: `homenatge a catalunya`, `homenaje a cataluña`, `homage catalonia`

---

## 13 · Plaça de George Orwell
*6 min · off Carrer dels Escudellers · original clue 4*

**Visitor**

> Within weeks of those five days his militia was declared illegal, its leader died in a cell,
> and he and his wife left Spain with warrants out for them. He had come to fight fascism and
> nearly been shot by his own side for it, which is more or less the engine of everything he
> wrote afterwards.
>
> Decades later Barcelona gave him a square. Walk south and find it, off Escudellers.
>
> They'll tell you it was the first square in the city fitted with round-the-clock cameras.
> Whether that's exactly true or just what the neighbourhood says, the man who wrote about the
> telescreen has a small scruffy plaça watched twenty-four hours a day, and fate, it seems, is
> not without a sense of irony.
>
> **Nobody here calls it by his name. What do they call it?**

**Local**

> Weeks later the POUM was illegal, Nin was dead in a cell, and the Blairs left with warrants out.
>
> The city gave him a square anyway, and then pointed cameras at it.
>
> **You don't call it Plaça de George Orwell. What do you call it?**

**Answer:** `tripi` — accept: `plaça del tripi`, `placa del tripi`, `el tripi`

> ⚠️ **Verify on site.** The nickname isn't written anywhere, so a visitor can't find it by
> looking. Either accept the sculpture in the square as an alternative, or give the visitor
> register a different question — the count of cameras visible from the centre of the square
> would be crueller and funnier, but you'd need to check it's stable.

---

## 14 · Plaça de Sant Felip Neri
*7 min · back up through the Gothic Quarter*

**Visitor**

> The cameras arrived about sixty years too late to see the thing this city actually needed
> watching for.
>
> Walk north, back into the old streets, and find a small square with a fountain, some acacia
> trees and a church. It is one of the quietest places in the centre and you will hear children,
> because there is a school on it.
>
> In January 1938 Italian aircraft flying for Franco bombed the city for three days. One bomb
> fell here. People ran out to help, and a second bomb fell on the people helping. Look at the
> church wall: it is torn with shrapnel from the ground to well above head height. Barcelona has
> been offered the chance to repair that wall many times and has refused every time.
>
> **The dead are counted on the square. How many?**

**Local**

> North, into the quiet square with the school on it, where the wall has never been repaired and
> never will be.
>
> **The number on the square.**

**Answer:** `42` — accept: `forty-two`, `quaranta-dos`

> ⚠️ **Verify on site.** 42 is the standard figure and most of them were children, but check the
> exact wording and number on the memorial marker before making it the answer — sources vary
> between the immediate dead and the final toll.

---

# Act VI · Now
*2026*

## 15 · Sagrada Família
*20 min by metro · Passion facade, from the street · no ticket*

**Visitor**

> Barcelona chose to leave that wall broken. Now go and look at the thing it has spent a hundred
> and forty-four years choosing to finish.
>
> Take the metro. You know the building; everybody does. It's by the same man whose dragon-backed
> house you walked past on Passeig de Gràcia this afternoon — he took this job on in 1883, moved
> onto the site, and by the end was living in the workshop as a shabby recluse who had stopped
> taking other commissions. He was hit by a tram on the Gran Via in 1926 and not recognised for
> two days, because he was dressed like a beggar.
>
> What you may not know is that ten years after that, in July 1936 — the same month, in the same
> wave of burnings that gutted the church you stood in three hours ago — a mob broke into the
> crypt here and destroyed his workshop. The models, the drawings, the plans, all of it. Every
> single stone laid since has been somebody's argument about what a dead man would have wanted.
>
> In February this year the cross went up on the central tower: a hundred and seventy-two metres,
> the tallest church on earth, topped out in the centenary year of his death.
>
> **Go round to the harsh, angular facade — the one that looks nothing like the other. Somewhere
> on it is a grid of sixteen numbers. Every row, every column and both diagonals add up to the
> same total. What is it?**

**Local**

> The wall stays broken. This one gets finished.
>
> Same man as number 43. July 1936, the same month as Santa Maria del Mar: the crypt burned and
> the models went with it. Everything since has been an argument about a dead man's intentions.
> February this year, the cross went up.
>
> **Subirachs' square, on the Passion facade. Sixteen numbers. Give me the total.**

**Answer:** `33` — accept: `trenta-tres`

---

## 16 · Bunkers del Carmel
*35 min · Turó de la Rovira · gates close 19:30 summer, 17:30 winter*

**Visitor**

> Thirty-three. The age they say he was.
>
> One piece of this building is still unbuilt: a great staircase up to the main door, which Gaudí
> drew and nobody has ever built, because the ground it needs is currently a block of flats on
> Carrer de Mallorca. Building it means taking those homes. The figures argued over run into the
> thousands.
>
> You have watched this happen twice already today. In 1716 they cleared a thousand houses in La
> Ribera to build a fortress. In 1908 they cut Via Laietana through the medieval city and took
> several hundred more. The argument doesn't change; only what's being built at the end of it.
>
> **Now go up. Metro L5 to El Coll–La Teixonera, then climb. On top of the hill are the concrete
> rings of an anti-aircraft battery, built in 1937 to shoot at the planes that bombed Sant Felip
> Neri. After the war people moved into the gun emplacements and lived there until 1990 — a whole
> neighbourhood on the summit, with a name. What was it called?**

**Local**

> The staircase is the last piece, and it needs the flats on Mallorca to come down. You've watched
> this twice today: 1716, and 1908.
>
> **Up to Turó de la Rovira. The guns from 1937, then the barracas that lived in them until 1990.
> Name the neighbourhood.**

**Answer:** `els canons` — accept: `canons`, `los cañones`

> ⚠️ **Verify on site.** There's interpretation signage up there from the city history museum;
> check it names Els Canons in a form a player can actually read and type.

> ⚠️ **Timing.** Put the closing-time warning in the clue at stop 14, not here. By the time they're
> at the gate it's too late.

---

## The last screen — no answer required

> You're standing on the guns. Everything you walked through today is in front of you, flattened
> into one view, so find it:
>
> - The two square towers of Santa Maria del Mar, down and to your right, in the dense brown part
>   with no straight streets. The stone in them came up from the hill on the far side of the port,
>   on men's backs.
> - The green rectangle beside them. That was the fortress.
> - The grid — everything with cut corners. 1859, drawn for traffic that didn't exist.
> - The tower you were standing under an hour ago, with a cross on top of it since February.
> - The port. In 1985 there were no beaches there; the city had its back to the sea for a thousand
>   years and turned round in seven.
> - And under all of it, three hundred metres across and sixteen metres up, the hill you couldn't
>   feel yourself climbing at ten o'clock this morning.
>
> Two thousand years, and the argument is still the one you heard at the Fossar: who the city
> belongs to, and who has to move.
