import { placement } from './placement.mjs'
import { rehearsalA } from './form-a.mjs'
import { rehearsalB } from './form-b.mjs'

// Preserve exhibit groups and ordinal IDs when assembling a timed form.
export const items = [...placement, ...rehearsalA, ...rehearsalB]
