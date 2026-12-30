export function normalizeSearch(value) {
    return value.toLocaleLowerCase('ru')
        .replaceAll('ё', 'е')
        .replace(/[×х]/g, 'x')
        .replace(/[^\p{L}\p{N}.,-]+/gu, ' ')
        .trim()
}

export function searchTerms(value) {
    return normalizeSearch(value).split(/\s+/).filter(Boolean).map(term => {
        return term.length > 4 ? term.replace(/[аыяи]$/, '') : term
    })
}

export function matchesSearch(text, query) {
    const normalized = normalizeSearch(text)
    return createSearchMatcher(query)(normalized)
}

export function createSearchMatcher(query) {
    const terms = searchTerms(query).map(term => {
        if (/^\d+(?:[.,]\d+)?$/.test(term)) {
            const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const pattern = new RegExp(`(^|[^\\d.,])${escaped}($|[^\\d.,])`)
            return text => pattern.test(text)
        }
        return text => text.includes(term)
    })

    return normalized => terms.every(matches => matches(normalized))
}
