import { seated } from './owl'
import { newOwl, peeks, piece, wing } from './owlArt'
import type { Eyes } from './owlArt'
import { skin } from './owlSkin'
import { half, paint, put } from './pixels'

/**
 * The barn owl at its desk, which takes the place of Clawd and his computer wherever there is room for the whole picture.
 * At a laptop it is turned to a monitor of its own, with a keyboard apart from it and both wings reaching across. At the
 * others it faces us, elbows bent, with the monitor beside it.
 */

/** Where the middle of the owl is, and what it stands on: turned, its tail reaches below its feet. */
const MIDDLE = 27
const BEZEL = '#7f978a'
const FOOT = '#c9d6cd'
const DARK = '#22323a'

type Box = readonly [x: number, y: number, width: number, height: number]
type Monitor = { bezel: Box; glass: readonly [number, number, number, number]; stand: Box; base: Box }
const MONITORS: Readonly<Record<'turned' | 'facing', Monitor>> = {
  turned: { bezel: [45, 22, 16, 16.5], glass: [46, 23, 14, 14.5], stand: [52, 37.5, 2, 6.5], base: [49, 44, 8, 1.5] },
  facing: { bezel: [38.5, 24.5, 13, 14.5], glass: [39.5, 25.5, 11, 12.5], stand: [44.5, 38.5, 2, 6], base: [42, 43.5, 7, 1.5] },
}
/** Which way it sits at the computer of that name. */
export const sitting = (computer: string): 'turned' | 'facing' => (computer === 'laptop' || computer === 'behind' ? 'turned' : 'facing')
export const glassOf = (computer: string): Monitor['glass'] => MONITORS[sitting(computer)].glass

export type Sitting = {
  /** Which wing is down on the keys: 0 the left one, 1 the right one, -1 neither. */
  tap: number
  eyes: Eyes
  /** A glance away from where it looks. */
  aside?: boolean
  /** Where it looks, in pixels off straight ahead, which turns and bobs its head. */
  ex?: number
  ey?: number
  /** How far its head has sunk. */
  dip?: number
  /** How far round it is, in pixels, and past 12 it shows the back of its head. */
  turned?: number
  /** One wing under its chin. */
  isMusing?: boolean
  /** How high each wing is off the keys, the left one first, such as for a wave or a shrug. */
  arms?: readonly [number, number]
  /** How far below the keys each wing has gone. */
  low?: readonly [number, number] | undefined
  /** How far it is off the floor, such as when it hops from key to key. */
  hop?: number
  screen: (x: number, y: number, width: number, height: number) => void
}

const within2 = (n: number, most: number): number => Math.max(-most, Math.min(most, half(n)))

export const owlDesk = (computer: string, { tap, eyes, aside = false, ex = 0, ey = 0, dip = 0, turned = 0, isMusing = false, arms = [0, 0], low = [0, 0], hop = 0, screen }: Sitting): void => {
  const way = sitting(computer)
  const { bezel, glass, stand, base } = MONITORS[way]
  put(...bezel, BEZEL)
  put(...glass, DARK)
  screen(...glass)
  put(...stand, BEZEL)
  put(...base, FOOT)

  const at = way === 'turned' ? 'a' : 'b'
  const floor = (way === 'turned' ? 46 : 48) - hop
  const [dx, dy] = [within2(ex / 1.5 + turned / 6, 3), within2(dip / 2 + ey / 2, 4)]
  paint.head = [MIDDLE - 12, floor - 28]
  const owner = newOwl()
  const frame = tap < 0 ? 2 : tap
  const looks = skin.hi?.glad === true ? 'happy' : eyes
  piece(`${at}Body`, MIDDLE, floor)
  if (Math.abs(turned) > 12) piece('headBack', MIDDLE + dx, floor + dy + (way === 'turned' ? 1 : 0))
  else {
    piece(`${at}Head`, MIDDLE + dx, floor + dy)
    const look = MIDDLE + dx + (aside ? -0.5 : 0)
    if (skin.hi?.peek === true || looks === 'peek') peeks(`${at}Eyes`, look, floor + dy)
    else piece(`${at}Eyes_${looks}`, look, floor + dy)
  }
  piece(`${at}Kb`, MIDDLE, floor + hop)

  // A click's wave swings the wing up and down, and so does whatever else lifts one.
  const wave = skin.hi?.wave ?? 0
  const lift: readonly [number, number] = [arms[0], Math.max(arms[1], wave * 9)]
  /** The left (0) or right (1) wing: where `keys` has it, or `up`, or under its chin. */
  const put1 = (side: 0 | 1, keys: string, up: string, isMirrored = false): void =>
    wing(owner, side, () => {
      if (side === 1 && isMusing && lift[1] <= 2) return piece(`${at}Chin`, MIDDLE, floor + dy / 2)
      // Up, it flaps a little with how high it is asked for.
      if (lift[side] > 2) return piece(up, MIDDLE, floor + within2((7 - lift[side]) / 3, 1.5), false, isMirrored)
      piece(keys, MIDDLE, floor + within2(low[side] / 4, 3))
    })
  if (way === 'turned') {
    // Its near wing is on the left here, and the far one on the right.
    wing(owner, 1, () => piece(`aFar${frame}`, MIDDLE, floor + within2(low[1] / 4, 3) - (arms[0] > 2 || arms[1] > 2 ? 2 : 0)))
    wing(owner, 0, () => {
      if (isMusing) return piece('aChin', MIDDLE, floor + dy / 2)
      if (Math.max(lift[0], lift[1]) > 2) return piece('aUp', MIDDLE, floor + within2((7 - Math.max(...lift)) / 3, 1.5))
      piece(`aNear${frame}`, MIDDLE, floor + within2(low[0] / 4, 3))
    })
  } else {
    put1(0, `bL${frame}`, 'bUpR', true)
    put1(1, `bR${frame}`, 'bUpR')
  }
  seated(MIDDLE, floor, owner)
}
