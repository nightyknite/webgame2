const path = (process.env.PAGES_BASE_PATH ?? '/webgame2').replace(/^\/+|\/+$/g, '')

export const siteBase = path ? `/${path}/` : '/'
