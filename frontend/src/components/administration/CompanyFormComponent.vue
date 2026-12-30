<template>
<div class="company-form-component">
  <div class="company-form-component__header">
    <div class="header-left">
      <AppImageInput
          v-model="imageFile"
          :image-url="imagePreview"
          placeholder="Выберите изображение логотипа"
          alt="Изображение продукта"
          @error="error = $event"
      />
    </div>

    <div class="header-right">
      <AppInput
          v-model="companyName"
          label="Название компании"
          :clearable="true"
          placeholder="ООО Компания"
      />

      <AppInput
          class="input-description"
          label="Описание"
          :clearable="true"
          placeholder="Деятельность компании"
          multiline
      />
    </div>
  </div>

  <div class="company-form-component__body">
    <div class="body-left">
      <h3>Контакты</h3>
      <CompanyContactInput v-model="contacts"/>
    </div>
    <div class="body-right">
      <div>Локации</div>
    </div>
  </div>

  <div>Продукты</div>
</div>
</template>

<script setup>
import {ref} from "vue";
import AppImageInput from "@/components/ui/AppImageInput.vue";
import AppInput from "@/components/ui/AppInput.vue";
import CompanyContactInput from "@/components/administration/company/CompanyContactInput.vue";

const imageFile = ref(null);
const imagePreview = ref(null);

const error = ref("");

const companyName = ref("");

const contacts = ref([]);
</script>

<style scoped>
.company-form-component {}
.company-form-component__header {
  display: flex;
  flex-direction: row;
  gap: 20px;
}

.header-right {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}

.input-description {
  display: flex;
}

</style>