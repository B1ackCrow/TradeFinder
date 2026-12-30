import catalog from './materialCatalogMeta.json'

// Демонстрационные компании и цены. Названия и ID материалов взяты из локальной БД.
export const suppliers = [
    {
        id: 'preview-1',
        name: 'Восток Металл',
        city: 'Владивосток',
        description: 'Металлопрокат со склада. Резка в размер и комплектация строительных объектов.',
        delivery: true,
        pickup: true,
        tags: ['Металлопрокат', 'Резка в размер'],
        offerKeys: ['steel', 'pipe'],
        schedule: 'Пн–пт, 09:00–18:00',
        deliveryArea: 'Владивосток и Приморский край'
    },
    {
        id: 'preview-2',
        name: 'Приморье Стройснаб',
        city: 'Артём',
        description: 'Материалы для общестроительных работ. Оптовые партии и небольшие заказы.',
        delivery: true,
        pickup: true,
        tags: ['Комплектация', 'Опт и розница'],
        offerKeys: ['steel', 'brick', 'cement'],
        schedule: 'Пн–сб, 08:00–18:00',
        deliveryArea: 'Артём, Владивосток и пригород'
    },
    {
        id: 'preview-3',
        name: 'Бетон Приморья',
        city: 'Владивосток',
        description: 'Товарный бетон для фундаментов и перекрытий. Доставка миксерами на объект.',
        delivery: true,
        pickup: false,
        tags: ['Бетон и растворы', 'На объект'],
        offerKeys: ['concrete'],
        schedule: 'Ежедневно, 08:00–20:00',
        deliveryArea: 'Владивосток и пригород'
    },
    {
        id: 'preview-4',
        name: 'Уссури Комплект',
        city: 'Уссурийск',
        description: 'Кирпич и цемент для стройки. Подбор партии, погрузка и доставка материалов.',
        delivery: true,
        pickup: true,
        tags: ['Кирпич', 'Цемент'],
        offerKeys: ['brick', 'cement'],
        schedule: 'Пн–сб, 09:00–17:00',
        deliveryArea: 'Уссурийск и ближайшие районы'
    },
    {
        id: 'preview-5',
        name: 'Артём Лес',
        city: 'Артём',
        description: 'Хвойные пиломатериалы для опалубки и каркасов. Самовывоз с лесного склада.',
        delivery: false,
        pickup: true,
        tags: ['Пиломатериалы', 'Самовывоз'],
        offerKeys: ['wood'],
        schedule: 'Пн–сб, 09:00–18:00',
        deliveryArea: 'Самовывоз со склада в Артёме'
    },
    {
        id: 'preview-6',
        name: 'Находка Снаб',
        city: 'Находка',
        description: 'Сталь и трубы для строительных и монтажных работ. Поставка под заказ.',
        delivery: true,
        pickup: true,
        tags: ['Металлопрокат', 'Трубы'],
        offerKeys: ['steel', 'pipe'],
        schedule: 'Пн–пт, 09:00–18:00',
        deliveryArea: 'Находка и ближайшие районы'
    }
]

const prices = [
    [54900, 280],
    [53200, 26400, 8900],
    [7100],
    [25100, 9200],
    [19200],
    [null, 295]
]

const shortNames = {
    steel: 'Арматура А-III, 12 мм',
    concrete: 'Бетон В22,5, F100, W4',
    brick: 'Кирпич полнотелый М150',
    wood: 'Доска обрезная, 25 мм, II сорт',
    pipe: 'Труба стальная 57×3 мм',
    cement: 'Портландцемент ЦЕМ I 32,5Б'
}

export const previewOffers = suppliers.flatMap((supplier, supplierIndex) =>
    supplier.offerKeys.map((key, index) => ({
        id: `${supplier.id}-${key}`,
        supplierId: supplier.id,
        material: catalog.featured[key],
        shortName: shortNames[key],
        price: prices[supplierIndex][index],
        inStock: supplierIndex !== 5,
        vat: supplierIndex !== 4,
        supplier
    }))
)

export function formatPrice(price) {
    return price === null ? 'По запросу' : `${new Intl.NumberFormat('ru-RU').format(price)} ₽`
}

export function formatUnit(unit) {
    return ({ м3: 'м³', м2: 'м²', '1000 шт': '1 000 шт.' })[unit] || unit || 'ед.'
}
