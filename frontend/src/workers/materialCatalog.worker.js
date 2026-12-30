import { createSearchMatcher, normalizeSearch } from '../utils/materialSearch.js'

let materials = []
let loading

async function loadCatalog(url) {
    const response = await fetch(url)
    if (!response.ok) {
        throw new Error('Не удалось загрузить локальный каталог материалов.')
    }

    const bytes = new Uint8Array(await response.arrayBuffer())
    const blob = new Blob([bytes])
    const stream = bytes[0] === 31 && bytes[1] === 139
        ? blob.stream().pipeThrough(new DecompressionStream('gzip'))
        : blob.stream()
    const rows = await new Response(stream).json()

    materials = rows.map(([id, name, rootId, unit, code]) => ({
        id,
        name,
        rootId,
        unit,
        code,
        searchable: normalizeSearch(name)
    }))
}

self.onmessage = async ({ data }) => {
    const { requestId, channel, url, query = '', rootIds = [], page = 1, pageSize = 12 } = data

    try {
        loading ||= loadCatalog(url)
        await loading

        const matches = createSearchMatcher(query)
        const codeQuery = /^\d{2}\.\d/.test(query.trim())
        const normalizedCode = normalizeSearch(query)
        const start = (page - 1) * pageSize
        const results = []
        let total = 0

        for (const material of materials) {
            if (rootIds.length && !rootIds.includes(material.rootId)) {
                continue
            }
            if (codeQuery ? !material.code?.includes(normalizedCode) : !matches(material.searchable)) {
                continue
            }
            if (total >= start && results.length < pageSize) {
                const { searchable, ...result } = material
                results.push(result)
            }
            total += 1
        }

        self.postMessage({ requestId, channel, results, total, page })
    } catch (error) {
        loading = null
        self.postMessage({ requestId, channel, error: error.message })
    }
}
