export type ProcessState = 'none' | 'loading' | 'success'

export type ActiveAction =
  { type: 'none' }
| { type: 'clearing' | 'applying', state: ProcessState }
