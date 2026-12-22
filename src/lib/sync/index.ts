import { API_URL } from '@/constants/envConstants'
import { SyncClient } from './client'

export const sync = new SyncClient((API_URL ?? '').replace(/\/$/, ''))
