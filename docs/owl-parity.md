# Owl parity with Clawd

Everything Clawd does, and what the owl does in his place. Listed from the code; `hooks/parity.test.tsx` fails if something in the lists has no owl drawing, shows Clawd, or holds still.

To see one idle, arrival, computer or silly think on purpose: type `/clawd`, pick **Animations**, and choose **Only this one**. Those marked "extra" must be ticked there first.

A raised wing is spread, feathers and all, and faces you. A wing that holds something is half folded round it.

The table describes the desktop app. The terminal has a smaller owl; its differences are at the end.

## At work

| Action | Clawd | Owl | How to trigger |
|---|---|---|---|
| Think before starting (`ponder`) | Stands under a thought bubble | The same, standing | Send a message |
| Think partway (`think`) | Sits at his desk, hand to chin | Holds a wing under its chin | Claude thinks between tool calls |
| Laptop (computer) | Types on a laptop | Turned to its own monitor, both wings across a keyboard | An answer with work in it |
| Behind the laptop (computer) | Types from behind | The same turned pose | As above |
| Giant keyboard (computer) | Hops from key to key | Faces you and hops | As above |
| Big keyboard (computer) | Types with big presses | Faces you, elbows bent, monitor beside | As above |
| Small keyboard (computer) | Types | Faces you, elbows bent, monitor beside | As above |
| `command`, `code`, `read`, `web`, `reply` | A screen for each | The same screens on its monitor, at the same desk | Claude runs, edits, reads, browses or replies |
| Agents at work (`team`) | Bars with their faces | Bars without faces | Claude waits on subagents |
| Stopped (`pause`) | Waits, hands off the keys | The same, at the desk | Interrupt Claude |
| Never got through (`lost`) | Waits | The same | Interrupt while there is no connection |
| No connection (`stuck`) | Keeps trying | Types and waits, signal on its monitor | Lose the connection |
| Refusal | Shakes his head | Swivels its head | Claude says no |
| Compacting (`compact`) | Hops on a soft laptop | Hops on it and flaps | `/compact` |
| Finished (`done`, cheer "Hops twice") | Two hops and sparks | Two hops, flapping | A response ends |
| Command left running | A small terminal stays on | The same, beside the owl | Run a command in the background |
| Screen off, desk put away, ducking behind the box | Transitions between scenes | The same, with the owl | Change of scene |
| Classic terminal layout: rising and sinking | Comes and goes | The same | `/clawd on` |

## Waiting and resting

| Action | Clawd | Owl | How to trigger |
|---|---|---|---|
| Standing (`idle`) | Blinks, glances | Blinks, turns and bobs its head | Wait |
| Asleep (`sleep`) | Sleeps standing | Eyes shut, the same Zs | Five quiet minutes |
| Out of usage: asleep on his keyboard (`slump`: `nap`, `flop`) | Head goes down on the keys or a box | Nods off the same way, head down gradually | Run out of usage |
| Out of usage: nightcap and cocoa (`spent`) | Cap and cocoa | Cocoa in its wing, no cap | Run out of usage |
| Out of usage: at the bar (`bar`, extra) | Drinks with others | The same, owls for company | Run out of usage |
| Clock and waking | A clock rings, he wakes | The same | Usage comes back |

## Idles (26)

About every 40 seconds while waiting.

| Idle | Clawd | Owl |
|---|---|---|
| `around` Looks around | Eyes left and right | Head swivels |
| `box` Looks at the message box | Looks down | Head dips |
| `yawn` Yawns | Arms out, mouth | Wing stretch, beak gapes |
| `stretch` Stretches | Arms up | Both wings up |
| `tap` Taps his foot | One foot | One talon |
| `sway` Sways | Leans | Leans |
| `hum` Hums a tune | Notes | Notes, sways |
| `wave` Waves | One arm | One wing, wider beat |
| `coffee` Has a coffee | Cup in hand | Cup in wing |
| `book` Reads a little book | Holds it | Holds it in its wings |
| `butterfly` Meets a butterfly | Watches it | Head follows it |
| `sit` Sits down for a bit | Sits | Settles |
| `stroll` Goes for a little stroll | Walks | Steps talon by talon |
| `sneeze` Sneezes | Jolts | Jolts |
| `balance` Balances on one side | Leans on one leg | On one talon, wings out |
| `ball` Bounces a ball | Pats it | Pats it with a half folded wing |
| `sprout` Watches a sprout grow | Watches | Watches |
| `music` Listens to music | Headphones | Owl-sized headphones, head bob |
| `leaf` Catches a leaf on his head | Catches it | Catches it |
| `peek` Hides, then peeks | Ducks, one eye up | Ducks, one eye up |
| `scratch` Scratches his head | Hand to head | Tip of a half folded wing to its head |
| `turn` Turns round | Shows his back | Shows the back of its head |
| `bubble` Blows a bubble | From his mouth | From its beak |
| `sweep` Sweeps up | Broom | Broom in its wing |
| `moonwalk` Moonwalks | Glides, in fedora, glove and shoes | Glides, bare |
| `trip` Trips over nothing | Falls flat, gets up | Falls flat, wings out, gets up |

## Arrivals (9)

When a session starts.

| Arrival | Owl |
|---|---|
| `climb` Climbs up | Spreads its wings along the edge |
| `drop` Drops in | Drops and lands |
| `switch` Switches on | The same |
| `lift` Comes up in a lift | The same |
| `wave` Pops up and waves | Waves a wing |
| `spring` Springs up | Wings up |
| `sprout` Sprouts | The same |
| `build` Builds up | The same |
| `parcel` Is delivered | Comes out of the parcel |

## Silly thinks (6)

While thinking at the desk.

| Silly | Owl |
|---|---|
| `bonk` Bonks his forehead on the desk | Head drops to the desk |
| `spin` Spins slowly round | Head turns right round |
| `juggle` Juggles his three dots | Lifts a wing to the dots (mostly one wing shows at the desk) |
| `tangle` Gets tangled in his thought | The same tangle |
| `blow` Blows it up until it pops | The same |
| `rain` Gets rained on | Head down under the cloud |

## Messages

| Action | Clawd | Owl | How to trigger |
|---|---|---|---|
| `plane` A paper plane | Throws it | Throws it with a wing; the helper reads it | Claude messages a subagent |
| `call` A call | Faces on the screens | Owl faces on the screens | As above |
| `jelly` Pushed through the screen, both ways | Gives or takes a letter | The same, in its wings | A message to or from another session |
| `walk` Handed over, both ways | Gives or takes a letter | The same | As above |

## Helpers

Each subagent is an owl of one of six species, in the chosen look's shading.

| State | Mini Clawd | Owl helper |
|---|---|---|
| Arrives, takes its place, walks along | Pops up, walks | The same, stepping |
| Working | Types, blinks | Types with one wing, blinks |
| Reading a message | Holds the page, nods | Holds it in its wings, nods |
| Done | Hops | Raises both wings |
| Failed | Shrugs, red cross, ducks away | Shrugs its wings, red cross, ducks away |
| Stopped | Screen goes dark | The same |
| Agents of an agent | Tiny minis | Owlets that swing their wings and feet |

## Clicks and keys

| Action | Clawd | Owl | How to trigger |
|---|---|---|---|
| Click him | Looks up, smiles, waves | The same, with a wing | Left click, standing |
| Click while working or asleep | Looks up, smiles; sleeper wakes | The same | Left click |
| Click a napper | One eye opens | One eye opens | Left click during a nap |
| Click a helper | Waves | Raises a wing | Left click on it |
| Wardrobe | Opens | Opens | Right click, or `/clawd` |

Neither has a hover, drag, petting or key reaction: the mod only listens for presses of the left and right button.

## In the terminal

The owl is drawn on the character grid, front on, and uses Clawd's computers instead of the monitor desk. It moves only by whole characters, so small glances don't turn its head and its face changes less (eyes open or shut). All four looks change its colours only.

## Costumes

Hidden on the owl: every hat, piece of clothing and accessory in the wardrobe, the nightcap, the moonwalk's fedora, glove and shoes, and the minis' outfits and coloured hats (species tell helpers apart). What you dressed Clawd in is kept for when you switch back.

Props that could suit an owl later (none are built): small round reading glasses, a soft nightcap, a short scarf, a mortarboard. It already has headphones for `music`.
