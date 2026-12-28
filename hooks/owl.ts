import { barnOwl, coarseAt, turnHead, owlParts, coarseRaise, coarseReach, MIDDLE, newEyes, owlEyes, owners, piece, drawnAs, plumage, smallAt, smallOwl, TALL, terminalInks, wing } from './owlArt'
import type { Drawn, Eyes, Owl, Owner } from './owlArt'
import { TIPS } from './owlSprites'
import { skin, speciesOf } from './owlSkin'
import type { OwlLook, Species } from './owlSkin'
import { half, INK as BLACK, paint, put, r, skinned, WIDTH, within } from './pixels'
import type { Figure, Look } from './pixels'

/**
 * The barn owl in Clawd's place. Every scene draws him out of the same few pieces: his body, his arms, his legs, his hands
 * and his eyes. Here is what each of them is for an owl, so it takes his seat at all five computers and does what he does.
 */

/** How far above where his body begins the top of an owl's head is. */
const ABOVE = 10

/** Where the owl was last drawn, and what of it can be changed, and the wings that were put to work before its body was. */
let at: ({ x: number; body: number; how: Owl } & Drawn) | undefined
let waiting: (() => void)[] = []

const EYES: Readonly<Record<Look, Eyes>> = { open: 'open', shut: 'shut', happy: 'happy', peek: 'peek', stir: 'half' }

/** A wing held up and out from a shoulder. `high` is how far up it is, from 0 to 1. */
const wingUp = (isRight: boolean, high: number): void => {
  if (at === undefined) return
  const { x, body, owner } = at
  wing(owner, isRight ? 1 : 0, () => {
    if (!paint.isCoarse) return piece(`${high > 0.7 ? 'up' : 'mid'}${isRight ? 'R' : 'L'}`, x + MIDDLE, body - ABOVE + TALL)
    const [left, top] = coarseAt(x, body - ABOVE)
    coarseRaise(left, 28, isRight ? 1 : 0, top + 24, high > 0.5 ? 16 : 8, terminalInks().W ?? BLACK)
  })
}

const body = (x: number, y: number, h: number): void => {
  const [left, top] = [Math.round(x), Math.round(y)]
  paint.head = [left, top]
  const how: Owl = { turn: turnOf(), isFootless: true }
  // A taller body of his, as he stretches, has it sit that much lower.
  const low = top + Math.max(0, h - 18)
  at = { x: left, body: low, how, ...barnOwl(left, low - ABOVE, how) }
  for (const use of waiting) use()
  waiting = []
  if ((skin.hi?.wave ?? 0) > 0.2) wingUp(true, skin.hi?.wave ?? 0)
}
/** Its face turns as far as his front does, a lot less far, and past a point all of its head is turned away. */
const turnOf = (): number => (Math.abs(paint.turned) > 12 ? 12 : Math.max(-3, Math.min(3, paint.turned / 3)))

/** His arm is its wing, which is folded away unless it is up. */
const stub = (x: number, y: number, isRight: boolean): void => {
  const arm = Math.round(y - paint.shrug - paint.raised[isRight ? 1 : 0])
  const lift = (): void => {
    if (at === undefined) return
    // As he stands, an arm is 8 below the top of his body.
    const high = at.body + 8 - arm
    if (high > 2) wingUp(isRight, Math.min(1, high / 8))
  }
  // His arms are mostly put out before his body is, which says how high they are.
  if (at === undefined) waiting.push(lift)
  else lift()
}
/** His legs are drawn from where his are, which is a pixel higher than they begin. In a terminal they are part of its picture. */
const feet = (x: number, y: number): void => {
  if (!paint.isCoarse) [0, 3.5].forEach((q, i) => piece('foot', Math.round(x) + MIDDLE + q + (skin.slid?.[i] ?? 0), Math.round(y) + 4 - (skin.step?.[i] ?? 0)))
}

/** How far the nearest wing may fall short of what there is to reach, before it rather stays folded. */
const SHORT = 16
/** What a hand does, a wing does: whichever way of holding it comes nearest to there, and it is no longer folded. */
const hand = (x: number, y: number): void => {
  const [left, top] = [Math.round(x), Math.round(y - paint.shrug)]
  const { lid } = paint
  const reachOut = (): void => {
    if (at === undefined) return
    const { x: its, body, owner } = at
    const isRight = left + 2 > its + 12
    // Its right one is under its chin.
    if (skin.isMusing === true && isRight) return
    if (paint.isCoarse) {
      const [edge, high] = coarseAt(its, body - ABOVE)
      // Over its own body there is nothing to reach for.
      if (left + 2 > edge && left + 2 < edge + 28) return
      return wing(owner, isRight ? 1 : 0, () => coarseReach(edge + (isRight ? 24 : 4), high + 24, isRight ? left + 4 : left, terminalInks().W ?? BLACK))
    }
    const [middle, floor] = [its + MIDDLE, body - ABOVE + TALL]
    const off = (pose: string): number => {
      const [px, py] = TIPS[pose] ?? [0, 0]

      return Math.hypot(left + 2 - middle - px, top + 2 - floor - py)
    }
    const [best = 'lowR'] = Object.keys(TIPS)
      .filter(pose => pose.endsWith(isRight ? 'R' : 'L'))
      .sort((one, other) => off(one) - off(other))
    // Further than a wing reaches, it stays folded.
    if (off(best) > SHORT) return
    // Behind a laptop it goes down behind the lid.
    wing(owner, isRight ? 1 : 0, () => {
      if (lid === undefined) return piece(best, middle, floor)
      within(-WIDTH, 0, WIDTH * 2, lid, () => piece(best, middle, floor))
    })
  }
  if (at === undefined) waiting.push(reachOut)
  else reachOut()
}

const eyes = (left: number, y: number, look: Look): void => {
  if (at === undefined) return
  const { x, body: top, how } = at
  if (Math.abs(paint.turned) > 12) return
  const its: Eyes = skin.hi?.peek === true ? 'peek' : skin.hi?.glad === true ? 'happy' : look === 'open' && paint.isBlinking ? 'shut' : EYES[look]
  // Its eyes hardly move in its face, so where it looks it turns its head, and bobs it.
  const [across, down] = [left - x - 4, y - top - 4]
  const [dx, dy] = paint.isCoarse ? [0, 0] : [Math.max(-2, Math.min(2, half(across / 1.5))), Math.max(-1, Math.min(1.5, half(down / 2)))]
  if (!paint.isCoarse) turnHead(at, dx, dy)
  newEyes(at, () => owlEyes(x + dx, top - ABOVE + dy, { ...how, eyes: its, ex: across, turn: turnOf() }))
}
/**
 * The owl at its desk says where it is, so that a wing can come off the keys for what there is to hold there. `floor` is what
 * it stands on.
 */
export const seated = (middle: number, floor: number, owner: Owner): void => {
  at = { x: middle - MIDDLE, body: floor - TALL + ABOVE, how: {}, owner, eyes: [], head: [], moved: [0, 0] }
}
/** Its beak open, `size` pixels, for a yawn. */
export const gape = (size: number): void => {
  if (at === undefined || size < 1 || paint.isCoarse) return
  const [x, y] = [at.x + MIDDLE + at.moved[0], at.body - ABOVE + 8 + at.moved[1]]
  const { length } = paint.parts
  put(x - 1.5, y, 2.5, Math.min(4, size) / 1.5 + 0.5, BLACK)
  put(x - 1, y + Math.min(4, size) / 1.5 + 0.5, 1.5, 0.5, '#d9913f')
  owlParts.push(...paint.parts.slice(length))
}
/** Its wing tips over an edge that it holds on to, `high` pixels of them, with `x` their left side. */
export const clings = (x: number, high: number): void => {
  const ink = terminalInks().W ?? BLACK
  const { length } = paint.parts
  ;[0, 2, 4].forEach((q, i) => put(x + q, 48 - high + (i === 1 ? 0 : 0.5), 1.5, high, ink))
  owlParts.push(...paint.parts.slice(length))
}

/** Its right wing under its chin as it thinks, its head level. It goes over everything on it, so it is drawn after the face. */
export const chin = (): void => {
  if (at === undefined) return
  const { x, body: top, owner } = at
  wing(owner, 1, () => {
    if (!paint.isCoarse) return piece('chin', x + MIDDLE, top - ABOVE + TALL)
    // Up its side and in under its chin.
    const [left, high] = coarseAt(x, top - ABOVE)
    r(left + 24, high + 24, 4, 12, terminalInks().W ?? BLACK)
    r(left + 16, high + 24, 8, 4, terminalInks().W ?? BLACK)
  })
}

const OWL: Figure = { body, stub, legs: feet, hand, eyes }

/** Has whatever is drawn from here on be the owl, or Clawd again. */
export const wearOwl = (isOwl: boolean, species: typeof skin.species = {}, look: OwlLook = 'field'): void => {
  Object.assign(skin, { isOwl, look, species, isMusing: false, beside: 0, room: 0, hi: undefined, mini: undefined })
  skinned.as = isOwl ? OWL : undefined
  owners.length = 0
}
/** A new drawing begins, and nothing of the last one says where the owl is. */
export const startOwl = (): void => {
  at = undefined
  waiting = []
  owners.length = 0
  owlParts.length = 0
  skin.isMusing = false
}

// ---- The helpers ----

/**
 * A small owl that stands where a mini would, its left side at `x`: which one it is goes by the helper's number. It types at
 * its laptop with a wing, hops when it is done, and holds what it reads.
 */
export const owlHelper = (x: number, id: number, { isDown, isDone, isNodding, holds, grip, up, stride, isBlinking }: { isDown: boolean; isDone: boolean; isNodding: boolean; holds: boolean; grip: number; up: number; stride: number; isBlinking: boolean }): void => {
  const species = speciesOf(id)
  const hi = skin.mini?.(id)
  const { drop } = paint
  paint.drop = drop - up
  const eyes: Eyes = hi?.glad === true || (isDone && !paint.isCoarse) ? 'happy' : isBlinking || isNodding ? 'shut' : 'open'
  const owner = smallOwl(x, 48, species, { eyes, ex: hi?.glad === true || isDone ? 0 : 1, give: isDown && !paint.isCoarse ? 1 : 0, stride })
  if (isDone || (hi?.wave ?? 0) > 0.2) {
    const high = hi?.wave === undefined ? (up > 2 ? 3 : 2) : Math.round(hi.wave * 3)
    raise(owner, x, 48, species, 1, high)
    // With four or five of them hopping there is only room for one wing each to go up.
    if (isDone && (skin.beside ?? 0) < 4) raise(owner, x, 48, species, 0, high)
  }
  if (!isDone) reachTo(owner, x, 48, species, 1, [x + 15, Math.round(isDown ? 43 : holds ? grip : 41)])
  paint.drop = drop
}
/** A small one's wing put out to something: its keys, a page, a letter. */
export const reachTo = (owner: Owner, x: number, floor: number, species: Species, side: 0 | 1, to: readonly [number, number]): void =>
  wing(owner, side, () => {
    if (paint.isCoarse) {
      const [left, high] = smallAt(x, floor)

      return coarseReach(left + (side === 1 ? 14 : 2), high + 16, to[0] + (side === 1 ? 2 : 0), plumage(species))
    }
    // What comes from the other side is met by the other wing held out.
    if (side === 0) return piece(`${drawnAs(species)}_upL`, x + 7, floor, true)
    // Higher than its keys, such as a page it holds up.
    const isHigh = to[1] < floor - 8
    // Down on its key, the wing goes down with it.
    piece(`${drawnAs(species)}_${isHigh ? 'hold' : 'keys'}R`, x + 7, floor + (isHigh ? 0 : Math.max(0, Math.min(1, (to[1] - 41) / 2))), true)
  })
/** A small one's wing up, for a hop, a wave or a glass. `high` is how far, from 0 to 3. */
export const raise = (owner: Owner, x: number, floor: number, species: Species, side: 0 | 1, high: number): void =>
  wing(owner, side, () => {
    if (!paint.isCoarse) return piece(`${drawnAs(species)}_${side === 0 ? 'upL' : high > 2 ? 'upR' : 'holdR'}`, x + 7, floor, true)
    const [left, up] = smallAt(x, floor)
    coarseRaise(left, 16, side, up + 16, 8, plumage(species))
  })
