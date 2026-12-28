/**
 * Who is being drawn: Clawd, or the owl of this fork. It is set by whoever is about to draw, `clawd.tsx` and the wardrobe,
 * and read where the drawing parts ways. Left alone it is Clawd, who stays exactly as he was.
 */

export const SPECIES = ['snowy', 'tawny', 'burrowing', 'horned', 'little', 'sawWhet'] as const
export type Species = (typeof SPECIES)[number]

/** The ways the owls can be drawn. */
export const LOOKS = ['field', 'facet', 'woodcut', 'velvet'] as const
export type OwlLook = (typeof LOOKS)[number]

/** What a click asks of someone just now: how high a wing is raised, from 0 to 1, whether he is glad, and whether he only peeks. */
export type Hi = { wave: number; glad: boolean; peek?: boolean }

export const skin: {
  isOwl: boolean
  look?: OwlLook
  /** How high each of its feet is off the ground, and how far each has slid, while it is drawn. */
  step?: readonly [number, number]
  slid?: readonly [number, number]
  /** How many helpers stand beside it, for a crowd is drawn with less detail. */
  beside?: number
  /** For how many there is room beside it, which says where a terminal's characters fall. */
  room?: number
  /** Its right wing is under its chin, so it is not on the keys as well. */
  isMusing?: boolean
  /** The species of each helper whose kind of agent is known, by its number. */
  species: Readonly<Record<number, Species>>
  /** The helper whose work is just now coming to nothing. */
  helper: Species
  hi?: Hi | undefined
  mini?: ((id: number) => Hi | undefined) | undefined
} = { isOwl: false, species: {}, helper: 'sawWhet' }

/** Which owl a helper is: by the kind of its agent if that is known, or else by the order they came in. */
export const speciesOf = (id: number): Species => skin.species[id] ?? SPECIES[id % SPECIES.length] ?? 'sawWhet'

/** Which owl goes with a kind of agent, by the name of that kind. */
export const speciesForType = (type: string): Species => {
  const name = type.toLowerCase()
  if (/explore|search/.test(name)) return 'snowy'
  if (/plan/.test(name)) return 'tawny'
  if (/review|secur|test|audit|verif/.test(name)) return 'horned'
  if (/doc|design|writ/.test(name)) return 'little'

  return /general|worker|^claude$/.test(name) ? 'burrowing' : 'sawWhet'
}
