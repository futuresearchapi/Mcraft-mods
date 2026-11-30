//@ts-check

export const DEFAULT_COMMAND_PREFIX = '.'

/** KaboomServerList's `SERVER_LIST_API` default. */
export const DEFAULT_API = 'https://api.optmstc.dev/server-list/v1/servers'

/**
 * The Java mod caches to `cache/kaboom-server-list-mod/cache.json`; a browser has localStorage.
 * Version 3 drops caches whose addresses carried a port (`norat.pw:10169`).
 */
export const CACHE_KEY = 'kaboomserverlist:cache'
export const CACHE_VERSION = 3

/** Yggdrasil profile names do not change; the Java mod caches them for the process. */
export const OWNERS_KEY = 'kaboomserverlist:owners'
export const OWNER_TTL_MS = 6 * 60 * 60 * 1000

/** The Java mod resolves every owner each minute; Mojang rate limits, so this is capped. */
export const MAX_OWNER_LOOKUPS = 8

export const SESSIONSERVER_PROFILE = 'https://sessionserver.mojang.com/session/minecraft/profile/'
