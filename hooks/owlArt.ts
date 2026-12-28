import { half, HEIGHT, HELPER_WIDTH, INK, paint, put, r, WIDTH, within } from './pixels'
import type { Part } from './pixels'
import * as drawings from './owlSprites'
import type { Art, Drawings } from './owlSprites'
import { skin } from './owlSkin'
import type { OwlLook, Species } from './owlSkin'

/**
 * The owls. The pictures in `owlSprites.ts` have dots half the size of Clawd's pixels, and there is a set of them for each
 * look. The big one is a barn owl, turned a little as it stands. A terminal has room for only a quarter of that detail, so
 * there is another picture of each owl for one, drawn on its own grid.
 */

const SETS: Readonly<Record<OwlLook, { big: Drawings; small: Drawings }>> = {
  field: { big: drawings.FIELD, small: drawings.FIELD_SMALL },
  facet: { big: drawings.FACET, small: drawings.FACET_SMALL },
  woodcut: { big: drawings.WOODCUT, small: drawings.WOODCUT_SMALL },
  velvet: { big: drawings.VELVET, small: drawings.VELVET_SMALL },
}
/** A shut eye in a terminal: as dark as an open one, it would look wide awake. */
const LID = '#7c4b3a'

type Block = readonly [x: number, y: number, width: number, height: number, ink: string]

/** A rectangle of each color in turn. Each may run on under whatever is laid after it, so specks don't break up what is behind them. */
const cover = (art: Art, order: readonly string[]): Block[] => {
  const rank = art.map(row => [...row].map(ink => order.indexOf(ink)))
  const found: Block[] = []
  order.forEach((ink, its) => {
    const done = new Set<number>()
    const may = (x: number, y: number): boolean => (rank[y]?.[x] ?? -1) >= its
    const column = (x: number, top: number, bottom: number): boolean => Array.from({ length: bottom - top + 1 }, (_, i) => may(x, top + i)).every(Boolean)
    const row = (y: number, left: number, right: number): boolean => Array.from({ length: right - left + 1 }, (_, i) => may(left + i, y)).every(Boolean)
    /** As far as it goes from one dot, widening first or heightening first. */
    const grown = (x: number, y: number, isWideFirst: boolean): [number, number, number, number] => {
      let [left, top, right, bottom] = [x, y, x, y]
      for (const isWide of [isWideFirst, !isWideFirst]) {
        if (isWide) {
          while (column(left - 1, top, bottom)) left--
          while (column(right + 1, top, bottom)) right++
        } else {
          while (row(top - 1, left, right)) top--
          while (row(bottom + 1, left, right)) bottom++
        }
      }

      return [left, top, right, bottom]
    }
    rank.forEach((line, y) =>
      line.forEach((own, x) => {
        if (own !== its || done.has(y * 100 + x)) return
        const [best = []] = [true, false]
          .map(isWideFirst => {
            const [left, top, right, bottom] = grown(x, y, isWideFirst)
            const mine: [number, number][] = []
            for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) if (rank[j]?.[i] === its && !done.has(j * 100 + i)) mine.push([i, j])

            return mine
          })
          .sort((one, other) => other.length - one.length)
        for (const [i, j] of best) done.add(j * 100 + i)
        // No further than the last dot of its own color, either way.
        const [across, down] = [best.map(([i]) => i), best.map(([, j]) => j)]
        const [left, top] = [Math.min(...across), Math.min(...down)]
        found.push([left, top, Math.max(...across) - left + 1, Math.max(...down) - top + 1, ink])
      }),
    )
  })

  return found
}
/** The fewest it takes, of the orders tried: from the commonest color to the rarest, and the same with each of them brought first. */
const blocks = (art: Art): readonly Block[] => {
  const amount = new Map<string, number>()
  for (const row of art) for (const ink of row) if (ink !== '.') amount.set(ink, (amount.get(ink) ?? 0) + 1)
  const common = [...amount].sort(([, a], [, b]) => b - a).map(([ink]) => ink)
  const [best = []] = common.map(first => cover(art, [first, ...common.filter(ink => ink !== first)])).sort((one, other) => one.length - other.length)

  return best
}
/** A picture with each patch of no more than `n` dots taken into what is around it. Its edge stays as it is. */
const merged = (art: Art, n: number): Art => {
  const rows = art.map(row => [...row])
  const seen = new Set<number>()
  rows.forEach((row, y) =>
    row.forEach((ink, x) => {
      if (ink === '.' || seen.has(y * 100 + x)) return
      const patch: [number, number][] = [[x, y]]
      const around = new Map<string, number>()
      seen.add(y * 100 + x)
      for (const [a, b] of patch) {
        for (const [i, j] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]] as const) {
          const next = rows[j]?.[i] ?? '.'
          if (next !== ink) around.set(next, (around.get(next) ?? 0) + 1)
          else if (!seen.has(j * 100 + i)) {
            seen.add(j * 100 + i)
            patch.push([i, j])
          }
        }
      }
      if (patch.length > n || around.has('.')) return
      const [most] = [...around].sort(([, a], [, b]) => b - a)[0] ?? [ink]
      for (const [a, b] of patch) (rows[b] as string[])[a] = most
    }),
  )

  return rows.map(row => row.join(''))
}
const plainer = new Map<number, WeakMap<Art, Art>>()
/** With helpers beside it there is not room for every speck, so the finest of them go. */
const crowded = (art: Art, most = 8): Art => {
  const beside = skin.beside ?? 0
  if (beside < 2) return art
  // With four or five there is room for less of their markings, and of its own.
  const n = Math.min(most, beside > 4 ? 8 : beside > 3 ? 4 : 1)
  const known = plainer.get(n) ?? new WeakMap<Art, Art>()
  plainer.set(n, known)
  const its = known.get(art) ?? merged(art, n)
  known.set(art, its)

  return its
}
const made = new WeakMap<Art, readonly Block[]>()
/** Draws a picture with its left top corner at `x`, `y`. */
export const sprite = (x: number, y: number, art: Art, inks: Drawings['inks']): void => {
  let its = made.get(art)
  if (its === undefined) made.set(art, (its = blocks(art)))
  const [left, top] = [half(x), half(y)]
  for (const [i, j, w, h, ink] of its) put(left + i / 2, top + j / 2, w / 2, h / 2, inks[ink] ?? INK)
}
/**
 * Puts one of the pictures by the middle of its owl, `x`, and what that stands on, `floor`. It is the barn owl's unless it
 * is one of the small ones.
 */
/** Which of its spread pictures a wing takes, raised `lift` pixels: with both out it flaps and stretches, with one it waves. */
export const spreadOf = (lift: number, isBoth: boolean): string => {
  const step = (from: number, size: number, most: number): number => Math.max(0, Math.min(most, Math.floor((lift - from) / size + 0.001)))

  return isBoth || lift < 5 ? `w${step(3, 1.2, 5)}` : `h${step(5, 2, 2)}`
}
export const piece = (key: string, x: number, floor: number, isSmall = false, isMirrored = false): void => {
  const { length } = paint.parts
  const { inks, pieces } = (SETS[skin.look ?? 'field'] ?? SETS.field)[isSmall ? 'small' : 'big']
  const its = pieces[key]
  // A face is what it is known by, so it is never made plainer.
  if (its === undefined) return
  const art = /eyes/i.test(key) ? its.art : crowded(its.art, /head/i.test(key) ? 3 : 8)
  const across = isMirrored ? -its.at[0] - (art[0]?.length ?? 0) : its.at[0]
  sprite(half(x) + across / 2, half(floor) + its.at[1] / 2, isMirrored ? mirrored(art) : art, inks)
  owlParts.push(...paint.parts.slice(length))
}
/** What has been drawn of any owl in the drawing under way, for the tests to see that it moves. */
export const owlParts: Part[] = []
const flipped = new WeakMap<Art, Art>()
const mirrored = (art: Art): Art => {
  const its = flipped.get(art) ?? art.map(row => [...row].reverse().join(''))
  flipped.set(art, its)

  return its
}

// ---- Wings in use ----

/**
 * An owl has two wings and no arms: whatever it does with them, the folded one on that side is gone. Every wing of every
 * owl is drawn through `wing`, which takes away what was there before, so there is no way to have both.
 */
export type Owner = { has: [Part[], Part[]]; drawn: [Part[][], Part[][]] }
/** Every owl in the drawing under way, for the tests to count its wings. */
export const owners: Owner[] = []
const newOwner = (): Owner => {
  const owner: Owner = { has: [[], []], drawn: [[], []] }
  owners.push(owner)

  return owner
}
/** An owl that is about to be drawn, with no wing yet on either side. */
export const newOwl = (): Owner => newOwner()
/** Takes these pieces out of the drawing, and answers where the first of them was. */
const remove = (pieces: readonly Part[]): number => {
  const gone = new Set(pieces)
  const first = paint.parts.findIndex(part => gone.has(part))
  for (let i = paint.parts.length - 1; i >= 0; i--) if (gone.has(paint.parts[i] as Part)) paint.parts.splice(i, 1)

  return first
}
/** Draws an owl's left (0) or right (1) wing, in place of the one it had. */
export const wing = (owner: Owner, side: 0 | 1, draw: () => void): void => {
  remove(owner.has[side])
  const { length } = paint.parts
  draw()
  owner.has[side] = paint.parts.slice(length)
  owner.drawn[side].push(owner.has[side])
}

/*
 * A terminal's picture is designed on its own grid: a dot of `quarters` is two of his pixels wide and four high, and a
 * character is two dots each way with two colors at most. It faces us, the same on both sides, and only ever moves by whole
 * characters, so its face never changes.
 */

/** Where `x` comes out at the left of a character. */
export const snapX = (x: number): number => {
  const shift = half(paint.origin) - (skin.room ?? 0) * HELPER_WIDTH

  return Math.round((x + shift) / 4) * 4 - shift
}
/** Where `y` comes out at the top of one. */
export const snapY = (y: number): number => Math.round((y + paint.drop) / 8) * 8 - paint.drop
/** The top left of the big one in a terminal: its head is a row down, and two rows down when it has lain down to sleep. */
export const coarseAt = (x: number, top: number): readonly [number, number] => [snapX(x - 2), snapY(top > 20 ? 16 : 8)]

/** Dark rim, face, beak, breast and wing, in the colors of each look. */
const TERMINAL: Readonly<Record<OwlLook, Readonly<Record<string, string>>>> = {
  field: { R: '#8d5536', F: '#fbeedb', B: '#c98a62', C: '#e3c6a2', W: '#a56a3c' },
  facet: { R: '#6b3f22', F: '#f4efe8', B: '#3b2015', C: '#e6b75f', W: '#a8672c' },
  woodcut: { R: '#4a2a22', F: '#fff3dc', B: '#c97b3a', C: '#ecd9b4', W: '#c97b3a' },
  velvet: { R: '#b57c50', F: '#fdf3e4', B: '#bd8a74', C: '#eed4b8', W: '#935a3b' },
}
export const terminalInks = (): Readonly<Record<string, string>> => TERMINAL[skin.look ?? 'field'] ?? TERMINAL.field
/** A heart of a face with its brow in a V, and under it the breast. Its eyes and wings are drawn over it. */
const COARSE_BIG = ['..RRRRRRRRRR..', '.RFFFFRRFFFFR.', 'RFFFFFRRFFFFFR', 'RFFFFFBBFFFFFR', '.RFFFFFFFFFFR.', '..RRRRRRRRRR..', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '....BB..BB....']
/** One letter to a dot. */
const coarse = (x: number, y: number, rows: readonly string[], inks: Readonly<Record<string, string>> = terminalInks()): void =>
  rows.forEach((row, j) => {
    for (const run of row.matchAll(/([^.])\1*/g)) r(x + run.index * 2, y + j * 4, run[0].length * 2, 4, inks[run[1] ?? ''] ?? INK)
  })
/** A wing put out level to something: from the body to there, in one row of characters. */
export const coarseReach = (from: number, y: number, to: number, color: string): void => {
  const end = snapX(to)
  const long = Math.max(4, Math.abs(end - from))
  r(Math.min(from, end), y, long, 8, color)
  // Its flight feathers hang under the near half, so that it is a wing and not a stick.
  const half_ = Math.max(4, Math.round(long / 8) * 4)
  if (long >= 12) r(end < from ? from - half_ : from, y + 8, half_, 8, color)
}
/** A wing held up: a broad triangle, wide at the shoulder and coming to its point up and out, clear of the head. */
export const coarseRaise = (x: number, wide: number, side: 0 | 1, shoulder: number, high: number, color: string): void => {
  const rows = high > 8 ? [[-4, 12], [0, 12], [4, 12]] : [[-4, 12], [0, 12]]
  rows.forEach(([from = 0, to = 0], i) => r(side === 1 ? x + wide + from : x - to, shoulder - i * 8, to - from, 8, color))
}
/** How far from where the barn owl's left side is said to be its middle is, and how high it stands. */
export const MIDDLE = 11
export const TALL = 29

export type Eyes = 'open' | 'shut' | 'happy' | 'half' | 'peek'
export type Owl = {
  eyes?: Eyes
  /** Where its eyes go, a little off straight ahead. */
  ex?: number
  /** How far its face is turned, in pixels, and past 6 it shows the back of its head. */
  turn?: number
  /** Without its feet, such as when it is given them separately. */
  isFootless?: boolean
  /** Facing us, as it does with a wing out, and not turned a little aside. */
  isFront?: boolean
}
/** Its eyes alone, so that they can be drawn again shut. Where they are is where `barnOwl` was last told to draw it. */
export const owlEyes = (x: number, top: number, { eyes = 'open', ex = 0, turn = 0, isFront = false }: Owl): void => {
  if (Math.abs(turn) > 6) return
  if (paint.isCoarse) {
    // Two dots square with face all round. Shut, a lid under where it was, and higher up for a smile.
    const [left, high] = coarseAt(x, top)
    ;([6, 18] as const).forEach((q, i) => {
      if (eyes === 'open' || (eyes === 'peek' && i === 1)) return r(left + q, high + 8, 4, 4, INK)
      r(left + q - (i === 0 ? 2 : 0), high + (eyes === 'happy' ? 8 : 12), 6, 4, LID)
    })
    return
  }
  // A dot to either side at most, or one would be off its face.
  const look = Math.max(-0.5, Math.min(0.5, half(ex / 2 + turn / 2)))
  const [middle, floor] = [x + MIDDLE + look, top + TALL]
  const name = isFront ? 'bEyes' : 'eyes'
  if (eyes !== 'peek') return piece(`${name}_${eyes}`, middle, floor)
  peeks(name, middle, floor)
}
/** One eye open, the other still shut. `name` is what the pictures of those eyes begin with. */
export const peeks = (name: string, middle: number, floor: number): void => {
  piece(`${name}_shut`, middle, floor)
  within(middle, -HEIGHT, middle + WIDTH, HEIGHT, () => piece(`${name}_open`, middle, floor))
}

/** An owl that has been drawn: its wings, and the pieces that are its head and eyes, so that any of them can be changed. */
export type Drawn = {
  owner: Owner
  eyes: Part[]
  head: Part[]
  moved: readonly [number, number]
  /** What it stands with, but for its head, and how its eyes were last drawn. */
  trunk: Part[]
  look: () => void
}
/** Turns and bobs a head that is already drawn, to so far from where it was first drawn. */
export const turnHead = (drawn: Drawn, x: number, y: number): void => {
  const [was, wasDown] = drawn.moved
  if (x === was && y === wasDown) return
  drawn.head = drawn.head.map(part => {
    const at = paint.parts.indexOf(part)
    const [left, top, width, height, color] = part
    const next: Part = [left + x - was, top + y - wasDown, width, height, color]
    if (at >= 0) paint.parts[at] = next
    owlParts.push(next)

    return next
  })
  drawn.moved = [x, y]
}
/** Puts new eyes where the old ones are, under whatever has come in front of them since. */
export const newEyes = (drawn: Drawn, draw: () => void): void => {
  const from = remove(drawn.eyes)
  const { length } = paint.parts
  draw()
  drawn.eyes = paint.parts.slice(length)
  if (from >= 0) paint.parts.splice(from, 0, ...paint.parts.splice(length))
}
/** The barn owl, `x` its left side: what it stands on is `TALL` under `top`. */
export const barnOwl = (x: number, top: number, how: Owl = {}): Drawn => {
  const { turn = 0, isFootless = false } = how
  const isBack = Math.abs(turn) > 6
  const owner = newOwner()
  let head: Part[] = []
  let trunk: Part[] = []
  if (paint.isCoarse) {
    const [left, high] = coarseAt(x, top)
    coarse(left, high, isBack ? COARSE_BIG.map(row => row.replace(/F/g, 'W').replace(/B(?=.*R)/g, 'W')) : COARSE_BIG)
    ;([0, 1] as const).forEach(side => wing(owner, side, () => r(left + side * 24, high + 24, 4, 12, terminalInks().W ?? INK)))
  } else {
    const [middle, floor] = [x + MIDDLE, top + TALL]
    if (!isFootless) [0, 3.5].forEach(q => piece('foot', middle + q, floor))
    const start = paint.parts.length
    piece('sBody', middle, floor)
    trunk = paint.parts.slice(start)
    // The one on the far side is hidden behind it until it is put to work.
    wing(owner, 1, () => piece('sWing', middle, floor))
    const from = paint.parts.length
    piece(isBack ? 'headBack' : 'head', middle, floor)
    head = paint.parts.slice(from)
  }
  const { length } = paint.parts
  owlEyes(x, top, how)

  return { owner, head, trunk, eyes: paint.parts.slice(length), moved: [0, 0], look: () => owlEyes(x, top, how) }
}
/**
 * Has a standing barn owl face us, which it does for as long as a wing is out: its body, both folded wings, head and eyes
 * are drawn again from the front, where the others were. Its head is where it was turned to.
 */
export const faceFront = (drawn: Drawn, x: number, top: number, how: Owl): void => {
  if (how.isFront === true || paint.isCoarse) return
  how.isFront = true
  const [middle, floor] = [x + MIDDLE, top + TALL]
  const from = remove([...drawn.trunk, ...drawn.owner.has[0], ...drawn.owner.has[1], ...drawn.head, ...drawn.eyes])
  const { length } = paint.parts
  piece('fBody', middle, floor)
  drawn.trunk = paint.parts.slice(length)
  wing(drawn.owner, 0, () => piece('fFoldL', middle, floor))
  wing(drawn.owner, 1, () => piece('fFoldR', middle, floor))
  const start = paint.parts.length
  if (Math.abs(how.turn ?? 0) > 6) piece('headBack', middle + 1, floor)
  else piece('bHead', middle, floor)
  drawn.head = paint.parts.slice(start)
  const [dx, dy] = drawn.moved
  drawn.moved = [0, 0]
  turnHead(drawn, dx, dy)
  const eyes = paint.parts.length
  drawn.look()
  drawn.eyes = paint.parts.slice(eyes)
  if (from >= 0) paint.parts.splice(from, 0, ...paint.parts.splice(length))
}

// ---- The smaller ones ----

const HEAD_TOP = ['.DDDDDD.', 'DDDDDDDD']
/** Its eyes go in the upper of these, with no rim there, so that each has a character of its own. */
const FACE_ROWS = ['LLLLLLLL', 'LLLBBLLL']
const BREAST = ['LLLLLLLL', '..B..B..']
type Coat = { dark: string; light: string; rows: readonly string[] }
const COATS: Readonly<Record<Species, Coat>> = {
  // Not quite white, or there would be nothing of it on a white screen.
  snowy: { dark: '#9fa9bf', light: '#dde3ee', rows: [...HEAD_TOP, 'DLLLLLLD', 'DLLBBLLD', 'DLLLLLLD', '..B..B..'] },
  tawny: { dark: '#7a4a2e', light: '#e0b88a', rows: ['..DDDD..', 'DDDDDDDD', 'DLLDDLLD', 'DLLBBLLD', 'DLLLLLLD', '..B..B..'] },
  burrowing: { dark: '#5d4632', light: '#dcc39c', rows: [...HEAD_TOP, ...FACE_ROWS, '..L..L..', '..L..L..'] },
  horned: { dark: '#4a3324', light: '#d68e4c', rows: ['DD....DD', 'DDDDDDDD', ...FACE_ROWS, ...BREAST] },
  little: { dark: '#554636', light: '#a8957c', rows: ['DDDDDDDD', 'DPPDDPPD', ...FACE_ROWS, ...BREAST] },
  sawWhet: { dark: '#93532f', light: '#f6efe0', rows: ['DDDDDDDD', 'DDDPPDDD', ...FACE_ROWS, ...BREAST] },
}
const inksOf = ({ dark, light }: Coat): Readonly<Record<string, string>> => ({ D: dark, L: light, P: '#fdf8ec', B: '#d9913f', W: dark })
/** The top left of a small one in a terminal. */
export const smallAt = (x: number, floor: number): readonly [number, number] => [snapX(x), snapY(floor - 24)]

/** Which pictures a small one is made of: with three or more beside the barn owl there is only room for plainer ones. */
export const drawnAs = (species: Species): string => ((skin.beside ?? 0) > 2 ? `${species}Lite` : species)
/** What a small one's wing is in a terminal. */
export const plumage = (species: Species): string => COATS[species].dark
/** A small owl of one of the species, 14 wide, with `x` its left side and `floor` what it stands on. */
export type Small = {
  eyes?: Eyes
  /** Toward its laptop, or away from it. */
  ex?: number
  give?: number
  /** Which foot is off the ground. */
  stride?: number
}
export const smallOwl = (x: number, floor: number, species: Species, { eyes = 'open', ex = 0, give = 0, stride = 0 }: Small = {}): Owner => {
  const owner = newOwner()
  if (paint.isCoarse) {
    const coat = COATS[species]
    const inks = inksOf(coat)
    const [left, high] = smallAt(x, floor)
    coarse(left, high, coat.rows, inks)
    // Long legs leave no room for wings lower down.
    const at = species === 'burrowing' ? 8 : 16
    ;([0, 1] as const).forEach(i => wing(owner, i, () => r(left + i * 14, high + at, 2, 8, inks.W ?? INK)))
    ;[2, 12].forEach(q => (eyes === 'shut' || eyes === 'happy' ? r(left + q, high + 8, 2, 2, LID) : r(left + q, high + 8, 2, 4, INK)))

    return owner
  }
  const [middle, low] = [x + 7, floor + give]
  const its = drawnAs(species)
  piece(`${its}_feet`, middle, floor - (stride > 0 ? 0.5 : 0), true)
  piece(`${its}_body`, middle, low, true)
  ;(['L', 'R'] as const).forEach((side, i) => wing(owner, i === 0 ? 0 : 1, () => piece(`${its}_wing${side}`, middle, low, true)))
  piece(`${its}_head`, middle, low, true)
  piece(`${its}_eyes_${eyes === 'shut' || eyes === 'happy' ? eyes : 'open'}`, middle + Math.max(-0.5, Math.min(0.5, half(ex / 2))), low, true)

  return owner
}

/** A tiny owlet, 6 wide and 7 high, for an agent of an agent. */
export const owlet = (x: number, top: number, species: Species, isShut: boolean, isOut = false, swings = 0): void => {
  const { length } = paint.parts
  const { dark, light } = COATS[species]
  r(x + 1, top, 4, 1, dark)
  r(x, top + 1, 6, 4, dark)
  put(x + 0.5, top + 5, 5, 1, dark)
  put(x + 1.5, top + 6, 3, 0.5, dark)
  put(x + 0.5, top + 1.5, 5, 2.5, light)
  put(x + 1.5, top + 4.5, 3, 1.5, light)
  if (species === 'horned') [0, 5].forEach(q => put(x + q, top - 1, 1, 2, dark))
  ;[1, 3.5].forEach(q => put(x + q, top + 2.5, 1.5, isShut ? 0.5 : 1, INK))
  put(x + 2.5, top + 3.5, 1, 1, '#d9a45a')
  // It holds its wings out when its work comes to nothing, and swings its feet as it works.
  if (isOut) [-1, 6].forEach(q => put(x + q, top + 1, 1, 2, dark))
  ;[1.5, 3.5].forEach((q, i) => put(x + q, top + 6.5, 1, swings === i + 1 ? 1 : 0.5, '#f3dfc2'))
  owlParts.push(...paint.parts.slice(length))
}
