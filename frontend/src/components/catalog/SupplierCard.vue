<script setup>
import IconPlaceholder from './IconPlaceholder.vue'
import { formatPrice, formatUnit } from '@/data/catalogPreview.js'

defineProps({
    supplier: { type: Object, required: true },
    offers: { type: Array, required: true },
    saved: Boolean,
    compared: Boolean
})

defineEmits(['favorite', 'compare', 'details'])
</script>

<template>
  <article class="supplier-card">
    <div class="supplier-card-heading">
      <button class="company-logo" :aria-label="`О компании ${supplier.name}`" @click="$emit('details')">
        <!-- Здесь будет логотип компании. Пока — квадрат-заглушка. -->
        <IconPlaceholder name="company-logo" :size="24"/>
      </button>
      <div class="supplier-card-name">
        <h3><button @click="$emit('details')">{{ supplier.name }}</button></h3>
        <span>{{ supplier.city }}</span>
      </div>
      <button
          class="catalog-icon-button favorite-button"
          :class="{ 'is-active': saved }"
          :aria-label="`${saved ? 'Убрать из избранного' : 'Сохранить компанию'}: ${supplier.name}`"
          :aria-pressed="saved"
          @click="$emit('favorite')"
      >
        <!-- Здесь будет иконка «Избранное». Пока — квадрат. -->
        <IconPlaceholder name="favorite" :size="17"/>
      </button>
      <button
          class="catalog-icon-button compare-icon-button"
          :class="{ 'is-active': compared }"
          :aria-label="`Сравнить компанию ${supplier.name}`"
          :aria-pressed="compared"
          @click="$emit('compare')"
      >
        <!-- Здесь будет иконка «Сравнение». Пока — квадрат. -->
        <IconPlaceholder name="compare" :size="15"/>
      </button>
    </div>

    <div class="supplier-tags">
      <span>{{ supplier.tags[0] }}</span>
      <span class="tag-orange">{{ supplier.delivery ? 'Доставка' : 'Самовывоз' }}</span>
    </div>

    <p class="supplier-description">{{ supplier.description }}</p>

    <div class="supplier-card-footer">
      <div v-if="offers[0]" class="supplier-price-block">
        <span class="supplier-featured-material">{{ offers[0].shortName }}</span>
        <div class="supplier-card-price">
          <strong>{{ formatPrice(offers[0].price) }}</strong>
          <span v-if="offers[0].price !== null">/ {{ formatUnit(offers[0].material.unit) }}</span>
        </div>
      </div>
      <button class="supplier-details-button" @click="$emit('details')">Подробнее</button>
    </div>
  </article>
</template>
