<script setup>
defineProps({
    name: { type: String, required: true },
    size: { type: [Number, String], default: 16 }
})
</script>

<template>
  <!-- Здесь будет пользовательская иконка с именем name. До её добавления — квадрат. -->
  <span
      class="icon-placeholder"
      :data-icon="name"
      :style="{ width: `${size}px`, height: `${size}px` }"
      aria-hidden="true"
  ></span>
</template>

<style scoped>
.icon-placeholder {
    display: inline-block;
    flex-shrink: 0;
    border: 1.5px solid currentColor;
    border-radius: 2px;
    opacity: .7;
}
</style>
