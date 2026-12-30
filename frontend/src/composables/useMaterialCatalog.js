import { onUnmounted, ref } from 'vue'

export function useMaterialCatalog(initialCount = 0) {
    const materials = ref([])
    const total = ref(initialCount)
    const loading = ref(false)
    const error = ref('')
    const suggestions = ref([])
    const suggesting = ref(false)
    let worker
    const sequence = { catalog: 0, suggestions: 0 }

    function search(query = '', rootIds = [], page = 1, channel = 'catalog') {
        if (channel === 'catalog') {
            loading.value = true
        } else {
            suggesting.value = true
        }
        error.value = ''

        if (!worker) {
            worker = new Worker(new URL('../workers/materialCatalog.worker.js', import.meta.url), { type: 'module' })
            worker.onmessage = ({ data }) => {
                if (data.requestId !== sequence[data.channel]) {
                    return
                }
                error.value = data.error || ''
                if (data.channel === 'suggestions') {
                    suggesting.value = false
                    suggestions.value = data.results || []
                } else {
                    loading.value = false
                    materials.value = data.results || []
                    total.value = data.total || 0
                }
            }
            worker.onerror = () => {
                loading.value = false
                suggesting.value = false
                error.value = 'Не удалось открыть локальный каталог. Попробуйте загрузить его ещё раз.'
                worker.terminate()
                worker = null
            }
        }

        sequence[channel] += 1
        worker.postMessage({
            requestId: sequence[channel],
            channel,
            url: `${import.meta.env.BASE_URL}catalog/materials.json.gz`,
            query,
            rootIds: [...rootIds],
            page,
            pageSize: channel === 'suggestions' ? 5 : 12
        })
    }

    onUnmounted(() => worker?.terminate())

    function suggest(query, rootIds = []) {
        search(query, rootIds, 1, 'suggestions')
    }

    return { materials, total, loading, error, search, suggest, suggestions, suggesting }
}
