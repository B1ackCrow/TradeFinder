<script setup>
import IconPlaceholder from './IconPlaceholder.vue'
import { formatPrice, formatUnit } from '@/data/catalogPreview.js'

defineProps({
    offer: { type: Object, required: true },
    saved: Boolean,
    compared: Boolean
})

defineEmits(['favorite', 'compare', 'details'])
</script>

<template>
  <article class="supplier-card offer-card">
    <div class="supplier-card-heading">
      <span class="company-logo">
        <!-- Здесь будет иконка категории материала. Пока — квадрат. -->
        <IconPlaceholder name="material-category" :size="24"/>
      </span>
      <div class="supplier-card-name">
        <h3>{{ offer.shortName }}</h3>
        <button class="offer-supplier-link" @click="$emit('details')">{{ offer.supplier.name }}</button>
      </div>
      <button
          class="catalog-icon-button favorite-button"
          :class="{ 'is-active': saved }"
          :aria-label="`Сохранить предложение ${offer.shortName} от ${offer.supplier.name}`"
          :aria-pressed="saved"
          @click="$emit('favorite')"
      >
        <!-- Здесь будет иконка «Избранное». Пока — квадрат. -->
        <IconPlaceholder name="favorite" :size="17"/>
      </button>
      <button
          class="catalog-icon-button compare-icon-button"
          :class="{ 'is-active': compared }"
          :aria-label="`Сравнить предложение ${offer.shortName} от ${offer.supplier.name}`"
          :aria-pressed="compared"
          @click="$emit('compare')"
      >
        <!-- Здесь будет иконка «Сравнение». Пока — квадрат. -->
        <IconPlaceholder name="compare" :size="15"/>
      </button>
    </div>
    <div class="supplier-tags">
      <span>{{ offer.supplier.city }}</span>
      <span class="tag-orange">{{ offer.inStock ? 'В наличии' : 'Под заказ' }}</span>
    </div>
    <p class="offer-full-name" :title="offer.material.name">{{ offer.material.name }}</p>
    <div class="offer-code">Код: {{ offer.material.code }}</div>
    <div class="supplier-card-footer">
      <div class="supplier-price-block">
        <div class="supplier-card-price">
          <strong>{{ formatPrice(offer.price) }}</strong>
          <span v-if="offer.price !== null">/ {{ formatUnit(offer.material.unit) }}</span>
        </div>
        <p class="offer-vat">{{ offer.price === null ? 'Условия уточняются' : offer.vat ? 'НДС включён' : 'Без НДС' }}</p>
      </div>
      <button class="supplier-details-button" @click="$emit('details')">Поставщик</button>
    </div>
  </article>
</template>
