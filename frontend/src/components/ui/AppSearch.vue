<template>
  <div class="app-search">
    <div class="app-search__input-wrapper">
      <input
          v-model="query"
          class="app-search__input"
          :placeholder="placeholder"
          @focus="handleFocus"
          @keydown.down.prevent="selectNext"
          @keydown.up.prevent="selectPrevious"
          @keydown.enter.prevent="selectActive"
          @keydown.esc="close"
      />

      <span
          v-if="loading"
          class="app-search__loading"
      >
        ...
      </span>
    </div>

    <div
        v-if="isOpen"
        class="app-search__dropdown"
    >
      <button
          v-for="(item, index) in results"
          :key="item.id"
          type="button"
          class="app-search__item"
          :class="{ active: index === activeIndex }"
          @mousedown.prevent="selectItem(item)"
      >
        {{ getLabel(item) }}
      </button>

      <div
          v-if="!loading && results.length === 0"
          class="app-search__empty"
      >
        Ничего не найдено
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";

const props = defineProps({
  placeholder: {
    type: String,
    default: "Поиск"
  },

  search: {
    type: Function,
    required: true
  },

  getLabel: {
    type: Function,
    default: item => item.name
  },

  minLength: {
    type: Number,
    default: 2
  },

  debounce: {
    type: Number,
    default: 300
  }
});

const model = defineModel();

const query = ref("");
const results = ref([]);
const loading = ref(false);
const isOpen = ref(false);
const activeIndex = ref(-1);

let timeout = null;

watch(query, (value) => {
  clearTimeout(timeout);

  activeIndex.value = -1;

  if (value.trim().length < props.minLength) {
    results.value = [];
    isOpen.value = false;
    return;
  }

  timeout = setTimeout(async () => {
    loading.value = true;

    try {
      results.value = await props.search(value.trim());
      isOpen.value = true;
    }
    finally {
      loading.value = false;
    }
  }, props.debounce);
});

const selectItem = (item) => {
  model.value = item;
  query.value = props.getLabel(item);
  isOpen.value = false;
};

const selectNext = () => {
  if (!results.value.length) return;

  activeIndex.value =
      activeIndex.value >= results.value.length - 1
          ? 0
          : activeIndex.value + 1;
};

const selectPrevious = () => {
  if (!results.value.length) return;

  activeIndex.value =
      activeIndex.value <= 0
          ? results.value.length - 1
          : activeIndex.value - 1;
};

const selectActive = () => {
  if (activeIndex.value < 0) return;

  selectItem(results.value[activeIndex.value]);
};

const handleFocus = () => {
  if (results.value.length) {
    isOpen.value = true;
  }
};

const close = () => {
  isOpen.value = false;
};
</script>