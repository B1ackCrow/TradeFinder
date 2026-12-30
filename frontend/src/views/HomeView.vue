<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import IconPlaceholder from '@/components/catalog/IconPlaceholder.vue'
import SupplierCard from '@/components/catalog/SupplierCard.vue'
import OfferCard from '@/components/catalog/OfferCard.vue'
import { useMaterialCatalog } from '@/composables/useMaterialCatalog.js'
import catalogMeta from '@/data/materialCatalogMeta.json'
import { suppliers, previewOffers, formatPrice, formatUnit } from '@/data/catalogPreview.js'
import { matchesSearch } from '@/utils/materialSearch.js'
import '@/styles/catalog.css'

const storageKey = 'tradefinder.preview.saved.v2'

function readSaved() {
    try {
        const value = JSON.parse(localStorage.getItem(storageKey) || '{}')
        return value && typeof value === 'object' ? value : {}
    } catch {
        return {}
    }
}

const saved = readSaved()
const savedSuppliers = ref(Array.isArray(saved.suppliers) ? saved.suppliers.filter(id => suppliers.some(item => item.id === id)) : [])
const savedOffers = ref(Array.isArray(saved.offers) ? saved.offers.filter(id => previewOffers.some(item => item.id === id)) : [])
const savedMaterials = ref(Array.isArray(saved.materials) ? saved.materials.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string') : [])
const comparedSuppliers = ref([])
const comparedOffers = ref([])
const queryInput = ref('')
const query = ref('')
const cities = ref([])
const selectedRoots = ref([])
const inStock = ref(false)
const withPrice = ref(false)
const delivery = ref(false)
const pickup = ref(false)
const view = ref('companies')
const section = ref('search')
const sort = ref('default')
const page = ref(1)
const filtersOpen = ref(false)
const suggestionsOpen = ref(false)
const activeSuggestion = ref(-1)
const dialog = ref(null)
const dialogType = ref('supplier')
const selectedSupplier = ref(null)
const contactsVisible = ref(false)
const categorySearch = ref('')
const comparisonKind = ref('companies')
const authRegister = ref(false)
const authNotice = ref('')
const notice = ref('')
let searchTimer
let noticeTimer

const catalog = useMaterialCatalog(catalogMeta.materialCount)
const cityOptions = ['Владивосток', 'Артём', 'Уссурийск', 'Находка']
const rootsById = Object.fromEntries(catalogMeta.roots.map(root => [root.id, root]))
const popularRoots = ['08', '04', '06', '11', '03', '23', '12', '02'].map(code => catalogMeta.roots.find(root => root.code === code)).filter(Boolean)
const visibleRoots = computed(() => catalogMeta.roots.filter(root => matchesSearch(`${root.name} ${root.code || ''}`, categorySearch.value)))
const extraRoots = computed(() => selectedRoots.value.map(id => rootsById[id]).filter(root => root && !popularRoots.some(item => item.id === root.id)))
const savedCount = computed(() => savedSuppliers.value.length + savedOffers.value.length + savedMaterials.value.length)
const comparisonCount = computed(() => comparedSuppliers.value.length + comparedOffers.value.length)
const citySelect = computed({
    get: () => cities.value.length > 1 ? 'multiple' : cities.value[0] || '',
    set: value => { cities.value = value ? [value] : [] }
})

watch([savedSuppliers, savedOffers, savedMaterials], () => {
    try {
        localStorage.setItem(storageKey, JSON.stringify({
            suppliers: savedSuppliers.value,
            offers: savedOffers.value,
            materials: savedMaterials.value
        }))
    } catch {
        notify('Сохранение в браузере недоступно. Избранное останется до закрытия страницы.')
    }
}, { deep: true })

watch([query, selectedRoots], () => { page.value = 1 }, { deep: true })
watch([query, selectedRoots, page], () => {
    catalog.search(query.value, selectedRoots.value, page.value)
}, { deep: true, immediate: true })

watch(queryInput, value => {
    clearTimeout(searchTimer)
    activeSuggestion.value = -1
    if (value.trim().length < 2) {
        suggestionsOpen.value = false
        return
    }
    searchTimer = setTimeout(() => {
        catalog.suggest(value, selectedRoots.value)
        suggestionsOpen.value = true
    }, 180)
})

watch(view, () => {
    page.value = 1
    if (view.value !== 'offers' && sort.value === 'price') {
        sort.value = 'default'
    }
})

onUnmounted(() => {
    clearTimeout(searchTimer)
    clearTimeout(noticeTimer)
})

const filteredOffers = computed(() => {
    let result = previewOffers.filter(offer => {
        const searchText = `${offer.shortName} ${offer.material.name} ${offer.material.code} ${offer.supplier.name}`
        return matchesSearch(searchText, query.value)
            && (!selectedRoots.value.length || selectedRoots.value.includes(offer.material.rootId))
            && (!cities.value.length || cities.value.includes(offer.supplier.city))
            && (!inStock.value || offer.inStock)
            && (!withPrice.value || offer.price !== null)
            && (!delivery.value || offer.supplier.delivery)
            && (!pickup.value || offer.supplier.pickup)
    })
    if (sort.value === 'price') {
        result = [...result].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
    } else if (sort.value === 'name') {
        result = [...result].sort((a, b) => a.shortName.localeCompare(b.shortName, 'ru'))
    }
    return result
})

const visibleOffers = computed(() => filteredOffers.value.filter(offer => section.value !== 'favorites' || savedOffers.value.includes(offer.id)))
const visibleSuppliers = computed(() => {
    const result = suppliers.filter(supplier => filteredOffers.value.some(offer => offer.supplierId === supplier.id)
        && (section.value !== 'favorites' || savedSuppliers.value.includes(supplier.id)))
    return sort.value === 'name' ? [...result].sort((a, b) => a.name.localeCompare(b.name, 'ru')) : result
})
const favoriteMaterials = computed(() => savedMaterials.value.filter(material => matchesSearch(`${material.name} ${material.code || ''}`, query.value)
    && (!selectedRoots.value.length || selectedRoots.value.includes(material.rootId))))
const visibleMaterials = computed(() => section.value === 'favorites'
    ? favoriteMaterials.value.slice((page.value - 1) * 12, page.value * 12)
    : catalog.materials.value)
const materialCount = computed(() => section.value === 'favorites' ? favoriteMaterials.value.length : catalog.total.value)
const resultCount = computed(() => view.value === 'companies' ? visibleSuppliers.value.length : view.value === 'offers' ? visibleOffers.value.length : materialCount.value)
const pageCount = computed(() => Math.max(1, Math.ceil(materialCount.value / 12)))
const filterCount = computed(() => selectedRoots.value.length + cities.value.length + Number(inStock.value) + Number(withPrice.value) + Number(delivery.value) + Number(pickup.value))
const resultTitle = computed(() => section.value === 'favorites' ? 'Ваше избранное' : view.value === 'materials' ? 'Каталог материалов' : view.value === 'offers' ? 'Предложения поставщиков' : 'Поставщики материалов')
const detailOffers = computed(() => previewOffers.filter(offer => offer.supplierId === selectedSupplier.value?.id))
const compareItems = computed(() => comparisonKind.value === 'companies'
    ? suppliers.filter(supplier => comparedSuppliers.value.includes(supplier.id))
    : previewOffers.filter(offer => comparedOffers.value.includes(offer.id)))
const comparisonMatches = computed(() => comparisonKind.value === 'companies' || compareItems.value.every(offer => offer.material.id === compareItems.value[0]?.material.id))

function number(value) {
    return new Intl.NumberFormat('ru-RU').format(value)
}

function notify(message) {
    notice.value = message
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => { notice.value = '' }, 4500)
}

function toggle(list, value) {
    list.value = list.value.includes(value) ? list.value.filter(item => item !== value) : [...list.value, value]
}

function saveSupplier(id) {
    toggle(savedSuppliers, id)
}

function saveOffer(id) {
    toggle(savedOffers, id)
}

function saveMaterial(material) {
    savedMaterials.value = savedMaterials.value.some(item => item.id === material.id)
        ? savedMaterials.value.filter(item => item.id !== material.id)
        : [...savedMaterials.value, material]
}

function compare(kind, id) {
    const list = kind === 'companies' ? comparedSuppliers : comparedOffers
    if (list.value.length >= 4 && !list.value.includes(id)) {
        notify('Можно сравнить до четырёх компаний или до четырёх предложений одновременно.')
        return
    }
    toggle(list, id)
}

function offersFor(id) {
    return filteredOffers.value.filter(offer => offer.supplierId === id)
}

function submitSearch() {
    clearTimeout(searchTimer)
    const suggestion = catalog.suggestions.value[activeSuggestion.value]
    if (suggestionsOpen.value && suggestion) {
        chooseMaterial(suggestion)
        return
    }
    query.value = queryInput.value.trim()
    suggestionsOpen.value = false
    activeSuggestion.value = -1
}

function searchExample(text) {
    queryInput.value = text
    query.value = text
    suggestionsOpen.value = false
    activeSuggestion.value = -1
    nextTick(() => {
        clearTimeout(searchTimer)
        suggestionsOpen.value = false
    })
}

function chooseMaterial(material) {
    clearTimeout(searchTimer)
    queryInput.value = material.name
    query.value = material.name
    suggestionsOpen.value = false
    activeSuggestion.value = -1
    nextTick(() => {
        clearTimeout(searchTimer)
        suggestionsOpen.value = false
    })
}

function moveSuggestion(direction) {
    if (!catalog.suggestions.value.length) {
        return
    }
    suggestionsOpen.value = true
    activeSuggestion.value = (activeSuggestion.value + direction + catalog.suggestions.value.length) % catalog.suggestions.value.length
}

function resetFilters() {
    cities.value = []
    selectedRoots.value = []
    inStock.value = false
    withPrice.value = false
    delivery.value = false
    pickup.value = false
}

function clearSearch() {
    queryInput.value = ''
    query.value = ''
    suggestionsOpen.value = false
}

function navigate(destination, nextView) {
    section.value = destination
    clearSearch()
    resetFilters()
    page.value = 1
    if (nextView) {
        view.value = nextView
    } else if (destination === 'favorites') {
        view.value = savedSuppliers.value.length ? 'companies' : savedOffers.value.length ? 'offers' : savedMaterials.value.length ? 'materials' : 'companies'
    }
}

async function openDialog(type, supplier = null) {
    suggestionsOpen.value = false
    dialogType.value = type
    selectedSupplier.value = supplier
    contactsVisible.value = false
    authNotice.value = ''
    authRegister.value = false
    if (type === 'comparison') {
        comparisonKind.value = view.value === 'companies' ? 'companies' : 'offers'
        if (!compareItems.value.length) {
            comparisonKind.value = comparedSuppliers.value.length ? 'companies' : 'offers'
        }
    }
    await nextTick()
    dialog.value.showModal()
}

function closeBackdrop(event) {
    if (event.target !== dialog.value) {
        return
    }
    const box = dialog.value.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
        dialog.value.close()
    }
}

function showMaterialOffers(material) {
    chooseMaterial(material)
    section.value = 'search'
    view.value = 'offers'
}
</script>

<template>
  <div class="trade-catalog" @keydown.esc="suggestionsOpen = false">
    <a class="catalog-skip" href="#catalog-results">Перейти к результатам</a>

    <header class="catalog-header">
      <div class="catalog-width catalog-header-content">
        <button class="catalog-brand" aria-label="TradeFinder — на главную" @click="navigate('search', 'companies')">
          <!-- Здесь будет логотип TradeFinder. Пока — квадрат-заглушка. -->
          <span class="brand-placeholder"><IconPlaceholder name="brand" :size="23"/></span>
          <span>TradeFinder</span>
        </button>

        <nav class="catalog-navigation" aria-label="Основная навигация">
          <button :class="{ 'is-current': section === 'search' && view !== 'materials' }" @click="navigate('search', 'companies')">Поставщики</button>
          <button :class="{ 'is-current': section === 'search' && view === 'materials' }" @click="navigate('search', 'materials')">Каталог материалов</button>
          <button :class="{ 'is-current': section === 'favorites' }" @click="navigate('favorites')">Избранное <span v-if="savedCount" class="header-count">{{ savedCount }}</span></button>
        </nav>

        <div class="catalog-header-actions">
          <button class="header-comparison" :aria-label="comparisonCount ? `Сравнение ${comparisonCount}` : 'Сравнение'" @click="openDialog('comparison')">
            <!-- Здесь будет иконка «Сравнение». Пока — квадрат. -->
            <IconPlaceholder name="compare" :size="17"/>
            <span>Сравнение</span>
            <span v-if="comparisonCount" class="header-count">{{ comparisonCount }}</span>
          </button>
          <button class="header-account" @click="openDialog('account')">
            <!-- Здесь будет иконка пользователя. Пока — квадрат. -->
            <IconPlaceholder name="account" :size="16"/>
            Войти
          </button>
        </div>
      </div>
    </header>

    <section class="catalog-hero" aria-labelledby="catalog-title">
      <div class="catalog-width">
        <div class="hero-region">Приморский край</div>
        <h1 id="catalog-title">Найдите материалы для вашего объекта</h1>
        <p>Поставщики, предложения и контакты. Всё, что нужно для начала работы.</p>

        <form class="catalog-search" role="search" @submit.prevent="submitSearch">
          <div class="search-material-field">
            <!-- Здесь будет иконка поиска. Пока — квадрат. -->
            <IconPlaceholder name="search" :size="19"/>
            <input
                v-model="queryInput"
                type="search"
                role="combobox"
                aria-label="Материал или название компании"
                aria-autocomplete="list"
                aria-controls="material-suggestions"
                :aria-expanded="suggestionsOpen && queryInput.trim().length >= 2"
                :aria-activedescendant="activeSuggestion >= 0 ? `suggestion-${activeSuggestion}` : undefined"
                placeholder="Материал, товар или название компании"
                autocomplete="off"
                @keydown.down.prevent="moveSuggestion(1)"
                @keydown.up.prevent="moveSuggestion(-1)"
                @focus="suggestionsOpen = queryInput.trim().length >= 2"
                @blur="suggestionsOpen = false"
            >
            <button v-if="queryInput" type="button" class="catalog-icon-button search-clear" aria-label="Очистить поиск" @click="clearSearch">
              <!-- Здесь будет иконка очистки поля. Пока — квадрат. -->
              <IconPlaceholder name="clear" :size="12"/>
            </button>
          </div>
          <label class="search-city-field">
            <!-- Здесь будет иконка местоположения. Пока — квадрат. -->
            <IconPlaceholder name="location" :size="18"/>
            <span class="catalog-sr-only">Город поставщика</span>
            <select v-model="citySelect">
              <option value="">Весь Приморский край</option>
              <option v-if="cities.length > 1" value="multiple" disabled>Выбрано городов: {{ cities.length }}</option>
              <option v-for="city in cityOptions" :key="city" :value="city">{{ city }}</option>
            </select>
          </label>
          <button class="catalog-search-button" type="submit">Найти</button>

          <div v-if="suggestionsOpen && queryInput.trim().length >= 2" class="material-suggestions" @mousedown.prevent>
            <div class="suggestions-label">Материалы из вашего каталога</div>
            <p v-if="catalog.suggesting.value" class="suggestions-state">Ищем в каталоге…</p>
            <p v-else-if="catalog.error.value" class="suggestions-state">{{ catalog.error.value }}</p>
            <ul v-else id="material-suggestions" role="listbox" aria-label="Подходящие материалы">
              <li v-for="(material, index) in catalog.suggestions.value" :key="material.id" role="presentation">
                <button
                    :id="`suggestion-${index}`"
                    type="button"
                    role="option"
                    :aria-selected="activeSuggestion === index"
                    :class="{ 'is-highlighted': activeSuggestion === index }"
                    @click="chooseMaterial(material)"
                >
                  <span>{{ material.name }}</span>
                  <small>{{ material.code }} · {{ formatUnit(material.unit) }}</small>
                </button>
              </li>
              <li v-if="!catalog.suggestions.value.length" class="suggestions-state">Совпадений в каталоге нет. Можно искать по названию компании.</li>
            </ul>
          </div>
        </form>

        <div class="catalog-search-examples">
          <span>Например:</span>
          <button v-for="example in ['Арматура', 'Бетон', 'Кирпич', 'Трубы']" :key="example" @click="searchExample(example)">{{ example }}</button>
        </div>
      </div>
    </section>

    <main class="catalog-width catalog-main">
      <div class="catalog-results-top">
        <div>
          <h2>{{ resultTitle }}</h2>
          <p v-if="view === 'materials'">{{ number(catalogMeta.materialCount) }} позиций из вашего каталога материалов</p>
          <p v-else-if="section === 'favorites'">Компании и товары, которые вы сохранили в этом браузере</p>
          <p v-else>Выберите компанию и свяжитесь с поставщиком напрямую</p>
        </div>
        <label v-if="view !== 'materials'" class="catalog-sort">
          <span class="catalog-sr-only">Сортировка</span>
          <select v-model="sort">
            <option value="default">По умолчанию</option>
            <option value="name">По названию</option>
            <option v-if="view === 'offers'" value="price">Сначала дешевле</option>
          </select>
          <!-- Здесь будет иконка сортировки. Пока — квадрат. -->
          <IconPlaceholder name="sort" :size="13"/>
        </label>
      </div>

      <div class="catalog-layout">
        <button class="catalog-mobile-filter" :aria-expanded="filtersOpen" @click="filtersOpen = !filtersOpen">
          <!-- Здесь будет иконка фильтров. Пока — квадрат. -->
          <IconPlaceholder name="filters" :size="15"/>
          Фильтры <span v-if="filterCount">{{ filterCount }}</span>
        </button>

        <aside class="catalog-filters" :class="{ 'is-open': filtersOpen }" aria-label="Фильтры каталога">
          <div class="filter-heading"><h3>Фильтры</h3><button @click="resetFilters">Сбросить</button></div>

          <fieldset class="catalog-filter-group">
            <legend>Материалы</legend>
            <label v-for="root in [...popularRoots, ...extraRoots]" :key="root.id" class="catalog-checkbox" :title="root.name">
              <input v-model="selectedRoots" type="checkbox" :value="root.id">
              <span>{{ root.shortName }}</span>
            </label>
            <button class="all-categories-button" @click="categorySearch = ''; openDialog('categories')">Все {{ catalogMeta.roots.length }} категории</button>
          </fieldset>

          <fieldset v-if="view !== 'materials'" class="catalog-filter-group">
            <legend>Город поставщика</legend>
            <label v-for="city in cityOptions" :key="city" class="catalog-checkbox"><input v-model="cities" type="checkbox" :value="city"><span>{{ city }}</span></label>
          </fieldset>

          <fieldset v-if="view !== 'materials'" class="catalog-filter-group">
            <legend>Условия поставки</legend>
            <label class="catalog-checkbox"><input v-model="inStock" type="checkbox"><span>В наличии</span></label>
            <label class="catalog-checkbox"><input v-model="withPrice" type="checkbox"><span>С указанной ценой</span></label>
            <label class="catalog-checkbox"><input v-model="delivery" type="checkbox"><span>Доставка</span></label>
            <label class="catalog-checkbox"><input v-model="pickup" type="checkbox"><span>Самовывоз</span></label>
          </fieldset>

          <div class="filter-catalog-note">
            <!-- Здесь будет информационная иконка. Пока — квадрат. -->
            <IconPlaceholder name="information" :size="16"/>
            <p>Материалы — из вашего каталога.<br>Компании и цены — примеры для макета.</p>
          </div>
          <button class="catalog-button filter-apply" @click="filtersOpen = false">Показать результаты</button>
        </aside>

        <section id="catalog-results" class="catalog-results" aria-label="Результаты поиска" tabindex="-1">
          <div class="catalog-view-tabs" role="group" aria-label="Вид результатов">
            <button :class="{ 'is-current': view === 'companies' }" :aria-pressed="view === 'companies'" @click="view = 'companies'">Компании <span>{{ visibleSuppliers.length }}</span></button>
            <button :class="{ 'is-current': view === 'offers' }" :aria-pressed="view === 'offers'" @click="view = 'offers'">Предложения <span>{{ visibleOffers.length }}</span></button>
            <button :class="{ 'is-current': view === 'materials' }" :aria-pressed="view === 'materials'" @click="view = 'materials'">Материалы <span>{{ number(materialCount) }}</span></button>
          </div>

          <div v-if="query || filterCount" class="catalog-active-filters">
            <span v-if="query" class="active-query">Поиск: {{ query }}<button aria-label="Убрать поисковый запрос" @click="clearSearch"><!-- Здесь будет иконка удаления запроса. --><IconPlaceholder name="close" :size="9"/></button></span>
            <span v-for="rootId in selectedRoots" :key="rootId">{{ rootsById[rootId]?.shortName }}<button :aria-label="`Убрать категорию ${rootsById[rootId]?.shortName}`" @click="selectedRoots = selectedRoots.filter(id => id !== rootId)"><!-- Здесь будет иконка удаления фильтра. --><IconPlaceholder name="close" :size="9"/></button></span>
            <span v-for="city in cities" :key="city">{{ city }}<button :aria-label="`Убрать город ${city}`" @click="cities = cities.filter(item => item !== city)"><!-- Здесь будет иконка удаления фильтра. --><IconPlaceholder name="close" :size="9"/></button></span>
            <span v-if="inStock">В наличии</span><span v-if="withPrice">С ценой</span><span v-if="delivery">Доставка</span><span v-if="pickup">Самовывоз</span>
          </div>

          <div v-if="view !== 'materials'" class="catalog-demo-caption">Демонстрационные компании и цены</div>
          <div v-if="view === 'offers' && sort === 'price'" class="catalog-context-note">Сравнивайте цену за одинаковую единицу и на одинаковый материал.</div>

          <div v-if="view === 'materials' && catalog.loading.value && section !== 'favorites'" class="catalog-state" role="status"><span class="catalog-loading-square"></span><h3>Загружаем каталог материалов</h3><p>Поиск работает с локальной копией вашего справочника.</p></div>
          <div v-else-if="view === 'materials' && catalog.error.value && section !== 'favorites'" class="catalog-state"><h3>Каталог не загрузился</h3><p>{{ catalog.error.value }}</p><button class="catalog-button" @click="catalog.search(query, selectedRoots, page)">Попробовать ещё раз</button></div>
          <div v-else-if="!resultCount" class="catalog-state">
            <!-- Здесь будет иконка пустого результата. Пока — квадрат. -->
            <IconPlaceholder name="empty-results" :size="32"/>
            <h3>{{ section === 'favorites' ? 'Пока ничего не сохранено' : 'По этим условиям ничего не найдено' }}</h3>
            <p>{{ section === 'favorites' ? 'Сохраните компанию, предложение или материал кнопкой в верхнем углу карточки.' : view === 'materials' ? 'Попробуйте другое название или код материала.' : 'Сейчас показаны только примеры поставщиков. Полный каталог материалов доступен в отдельной вкладке.' }}</p>
            <button class="catalog-button" @click="section === 'favorites' ? navigate('search', view) : view === 'materials' ? (clearSearch(), resetFilters()) : view = 'materials'">{{ section === 'favorites' ? 'Перейти к поиску' : view === 'materials' ? 'Сбросить поиск' : 'Посмотреть материалы' }}</button>
          </div>

          <div v-else-if="view === 'companies'" class="supplier-grid">
            <SupplierCard
                v-for="supplier in visibleSuppliers"
                :key="supplier.id"
                :supplier="supplier"
                :offers="offersFor(supplier.id)"
                :saved="savedSuppliers.includes(supplier.id)"
                :compared="comparedSuppliers.includes(supplier.id)"
                @favorite="saveSupplier(supplier.id)"
                @compare="compare('companies', supplier.id)"
                @details="openDialog('supplier', supplier)"
            />
          </div>
          <div v-else-if="view === 'offers'" class="supplier-grid">
            <OfferCard
                v-for="offer in visibleOffers"
                :key="offer.id"
                :offer="offer"
                :saved="savedOffers.includes(offer.id)"
                :compared="comparedOffers.includes(offer.id)"
                @favorite="saveOffer(offer.id)"
                @compare="compare('offers', offer.id)"
                @details="openDialog('supplier', offer.supplier)"
            />
          </div>
          <div v-else class="supplier-grid material-grid">
            <article v-for="material in visibleMaterials" :key="material.id" class="supplier-card material-card">
              <div class="material-card-top"><span class="material-category-label">{{ rootsById[material.rootId]?.shortName }}</span><button class="catalog-icon-button favorite-button" :class="{ 'is-active': savedMaterials.some(item => item.id === material.id) }" :aria-label="`Сохранить материал ${material.name}`" :aria-pressed="savedMaterials.some(item => item.id === material.id)" @click="saveMaterial(material)"><!-- Здесь будет иконка «Избранное». Пока — квадрат. --><IconPlaceholder name="favorite" :size="17"/></button></div>
              <h3>{{ material.name }}</h3>
              <div class="material-card-code">{{ material.code || 'Без кода' }}</div>
              <div class="material-card-bottom"><span>Ед. изм.: <strong>{{ formatUnit(material.unit) }}</strong></span><button @click="showMaterialOffers(material)">Предложения</button></div>
            </article>
          </div>

          <div v-if="view === 'materials' && pageCount > 1 && !catalog.loading.value" class="catalog-pagination">
            <button :disabled="page === 1" @click="page -= 1">Назад</button>
            <span aria-live="polite">{{ number(page) }} из {{ number(pageCount) }}</span>
            <button :disabled="page >= pageCount" @click="page += 1">Далее</button>
          </div>
          <div class="catalog-results-summary" aria-live="polite">{{ view === 'materials' ? `Найдено материалов: ${number(materialCount)}` : `${view === 'companies' ? 'Показано компаний' : 'Показано предложений'}: ${resultCount}` }}</div>
        </section>
      </div>
    </main>

    <footer class="catalog-footer"><div class="catalog-width"><span class="footer-brand">TradeFinder</span><span>Материалы и поставщики Приморского края</span><span>Макет интерфейса</span></div></footer>
    <div v-if="notice" class="catalog-notice" role="status">{{ notice }}</div>

    <dialog ref="dialog" class="catalog-dialog" :class="{ 'wide-dialog': dialogType === 'comparison' || dialogType === 'categories' }" aria-labelledby="catalog-dialog-title" @click="closeBackdrop">
      <div class="catalog-dialog-header">
        <span>{{ dialogType === 'supplier' ? 'Демонстрационная компания' : dialogType === 'categories' ? 'Каталог материалов' : dialogType === 'comparison' ? 'Сравнение' : 'Личный кабинет' }}</span>
        <button class="catalog-icon-button" aria-label="Закрыть окно" autofocus @click="dialog.close()"><!-- Здесь будет иконка закрытия окна. Пока — квадрат. --><IconPlaceholder name="close" :size="17"/></button>
      </div>

      <template v-if="dialogType === 'supplier' && selectedSupplier">
        <div class="supplier-dialog-title"><span class="company-logo"><!-- Здесь будет логотип компании. Пока — квадрат. --><IconPlaceholder name="company-logo" :size="29"/></span><div><h2 id="catalog-dialog-title">{{ selectedSupplier.name }}</h2><p>{{ selectedSupplier.city }}</p></div></div>
        <p class="catalog-dialog-description">{{ selectedSupplier.description }}</p>
        <div class="dialog-actions"><button class="catalog-button" @click="contactsVisible = !contactsVisible">{{ contactsVisible ? 'Скрыть контакты' : 'Показать контакты' }}</button><button class="catalog-secondary-button" :aria-pressed="savedSuppliers.includes(selectedSupplier.id)" @click="saveSupplier(selectedSupplier.id)">{{ savedSuppliers.includes(selectedSupplier.id) ? 'В избранном' : 'В избранное' }}</button></div>
        <div v-if="contactsVisible" class="supplier-contact-preview"><strong>Контакты поставщика</strong><dl><div><dt>Телефон</dt><dd>+7 (423) XXX-XX-XX</dd></div><div><dt>Почта</dt><dd>sales@supplier.example</dd></div><div><dt>Сайт</dt><dd>supplier.example</dd></div></dl><p>Здесь показан пример оформления. Контакты вымышлены.</p></div>
        <dl class="supplier-dialog-details"><div><dt>Город</dt><dd>{{ selectedSupplier.city }}</dd></div><div><dt>Режим работы</dt><dd>{{ selectedSupplier.schedule }}</dd></div><div><dt>Доставка</dt><dd>{{ selectedSupplier.deliveryArea }}</dd></div><div><dt>Самовывоз</dt><dd>{{ selectedSupplier.pickup ? 'Доступен' : 'Не указан' }}</dd></div></dl>
        <h3 class="dialog-section-title">Предложения компании</h3>
        <div v-for="offer in detailOffers" :key="offer.id" class="dialog-offer"><div><strong>{{ offer.shortName }}</strong><p>{{ offer.material.name }}</p></div><div><strong>{{ formatPrice(offer.price) }}<small v-if="offer.price !== null"> / {{ formatUnit(offer.material.unit) }}</small></strong><span>{{ offer.inStock ? 'В наличии' : 'Под заказ' }}</span><button class="compare-button" :class="{ 'is-active': comparedOffers.includes(offer.id) }" :aria-pressed="comparedOffers.includes(offer.id)" @click="compare('offers', offer.id)">{{ comparedOffers.includes(offer.id) ? 'В сравнении' : 'Сравнить' }}</button></div></div>
        <p class="dialog-small-note">Материалы взяты из вашего каталога. Цены и условия показаны для оценки интерфейса.</p>
      </template>

      <template v-else-if="dialogType === 'categories'">
        <h2 id="catalog-dialog-title">Все категории материалов</h2>
        <p class="catalog-dialog-description">{{ number(catalogMeta.materialCount) }} конечных позиций в {{ catalogMeta.roots.length }} категориях.</p>
        <input v-model="categorySearch" class="catalog-text-input category-search-input" aria-label="Найти категорию" placeholder="Название или код категории">
        <div class="all-categories-grid"><label v-for="root in visibleRoots" :key="root.id" class="catalog-checkbox"><input v-model="selectedRoots" type="checkbox" :value="root.id"><span>{{ root.shortName }}<small>{{ root.code || 'Без кода' }} · {{ number(root.count) }} позиций</small></span></label></div>
        <p v-if="!visibleRoots.length" class="catalog-dialog-description">Таких категорий нет.</p>
        <button class="catalog-button categories-apply" @click="dialog.close()">Применить</button>
      </template>

      <template v-else-if="dialogType === 'comparison'">
        <h2 id="catalog-dialog-title">Сравнение</h2>
        <div class="catalog-view-tabs comparison-tabs"><button :class="{ 'is-current': comparisonKind === 'companies' }" @click="comparisonKind = 'companies'">Компании <span>{{ comparedSuppliers.length }}</span></button><button :class="{ 'is-current': comparisonKind === 'offers' }" @click="comparisonKind = 'offers'">Предложения <span>{{ comparedOffers.length }}</span></button></div>
        <div v-if="!compareItems.length" class="catalog-state"><h3>Добавьте позиции для сравнения</h3><p>Нажмите «Сравнить» в карточке компании или предложения. В одной таблице может быть до четырёх позиций.</p></div>
        <template v-else>
          <p v-if="!comparisonMatches" class="catalog-context-note">Это разные материалы. Их цены нельзя сравнивать напрямую.</p>
          <div class="comparison-table-scroll"><table class="comparison-table"><thead><tr><th scope="col">{{ comparisonKind === 'companies' ? 'Компания' : 'Предложение' }}</th><th v-for="item in compareItems" :key="item.id" scope="col"><span>{{ comparisonKind === 'companies' ? item.name : item.shortName }}</span><button class="catalog-icon-button" :aria-label="`Убрать из сравнения ${comparisonKind === 'companies' ? item.name : item.shortName}`" @click="compare(comparisonKind, item.id)"><!-- Здесь будет иконка удаления из сравнения. Пока — квадрат. --><IconPlaceholder name="close" :size="11"/></button></th></tr></thead><tbody v-if="comparisonKind === 'companies'"><tr><th scope="row">Город</th><td v-for="item in compareItems" :key="item.id">{{ item.city }}</td></tr><tr><th scope="row">Доставка</th><td v-for="item in compareItems" :key="item.id">{{ item.deliveryArea }}</td></tr><tr><th scope="row">Самовывоз</th><td v-for="item in compareItems" :key="item.id">{{ item.pickup ? 'Доступен' : 'Не указан' }}</td></tr><tr><th scope="row">Режим работы</th><td v-for="item in compareItems" :key="item.id">{{ item.schedule }}</td></tr><tr><th scope="row">Материалы</th><td v-for="item in compareItems" :key="item.id"><p v-for="offer in previewOffers.filter(offer => offer.supplierId === item.id)" :key="offer.id">{{ offer.shortName }}</p></td></tr></tbody><tbody v-else><tr><th scope="row">Поставщик</th><td v-for="item in compareItems" :key="item.id">{{ item.supplier.name }}</td></tr><tr><th scope="row">Цена</th><td v-for="item in compareItems" :key="item.id"><strong>{{ formatPrice(item.price) }}</strong><small v-if="item.price !== null"> / {{ formatUnit(item.material.unit) }}</small></td></tr><tr><th scope="row">НДС</th><td v-for="item in compareItems" :key="item.id">{{ item.price === null ? 'Не указан' : item.vat ? 'Включён' : 'Без НДС' }}</td></tr><tr><th scope="row">Наличие</th><td v-for="item in compareItems" :key="item.id">{{ item.inStock ? 'В наличии' : 'Под заказ' }}</td></tr><tr><th scope="row">Материал</th><td v-for="item in compareItems" :key="item.id">{{ item.material.name }}</td></tr><tr><th scope="row">Город</th><td v-for="item in compareItems" :key="item.id">{{ item.supplier.city }}</td></tr><tr><th scope="row">Доставка</th><td v-for="item in compareItems" :key="item.id">{{ item.supplier.deliveryArea }}</td></tr></tbody></table></div>
          <p class="dialog-small-note">Компании, цены и условия — демонстрационные.</p>
        </template>
      </template>

      <template v-else>
        <h2 id="catalog-dialog-title">{{ authRegister ? 'Создать аккаунт' : 'Войти в TradeFinder' }}</h2>
        <p class="catalog-dialog-description">Сохраняйте компании и материалы, чтобы быстро вернуться к ним.</p>
        <form class="catalog-account-form" @submit.prevent="authNotice = 'Это макет формы. Вход и регистрация пока недоступны.'">
          <label>Электронная почта<input type="email" class="catalog-text-input" placeholder="you@company.ru" autocomplete="email" required></label>
          <label>Пароль<input type="password" class="catalog-text-input" placeholder="Введите пароль" :autocomplete="authRegister ? 'new-password' : 'current-password'" required></label>
          <p class="dialog-small-note">Макет формы. Отправка данных отключена.</p>
          <button class="catalog-button" type="submit">{{ authRegister ? 'Зарегистрироваться' : 'Войти' }}</button>
          <p v-if="authNotice" class="account-preview-notice" role="status">{{ authNotice }}</p>
          <button class="account-switch" type="button" @click="authRegister = !authRegister; authNotice = ''">{{ authRegister ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться' }}</button>
        </form>
      </template>
    </dialog>
  </div>
</template>
