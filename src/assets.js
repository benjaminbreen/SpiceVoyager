// The portable HTML export embeds these files. On Vercel they load on demand.
export const asset = (name) => globalThis.monsoonFiles?.[name] ?? '/art/' + name
