<template>
  <div class="company-contacts-input">

    <div
        v-for="(contact, index) in model"
        :key="contact.id"
        class="contact"
    >
      <select
          v-model="contact.type"
          class="contact__type"
          @change="changeType(contact)"
      >
        <option
            v-for="type in contactTypes"
            :key="type.code"
            :value="type.code"
        >
          {{ type.name }}
        </option>
      </select>

      <AppInput
          v-model="contact.value"
          :type="getContactType(contact.type).inputType"
          :placeholder="getContactType(contact.type).placeholder"
          :mask="getContactType(contact.type).mask"
          class="contact__input"
      />

      <button
          type="button"
          class="contact__remove"
          @click="removeContact(index)"
      >
        ×
      </button>
    </div>

    <button
        type="button"
        class="contact__add"
        @click="addContact"
    >
      + Добавить контакт
    </button>

  </div>
</template>

<script setup>
import AppInput from "@/components/ui/AppInput.vue";

const model = defineModel({
  type: Array,
  default: () => []
});

const contactTypes = [
  {
    code: "phone",
    name: "Телефон",
    inputType: "tel",
    placeholder: "+7 (999) 999-99-99",
    mask: "+7 (###) ###-##-##"
  },
  {
    code: "email",
    name: "Email",
    inputType: "email",
    placeholder: "company@example.ru",
    mask: null
  },
  {
    code: "telegram",
    name: "Telegram",
    inputType: "text",
    placeholder: "@company",
    mask: null
  },
  {
    code: "whatsapp",
    name: "WhatsApp",
    inputType: "tel",
    placeholder: "+7 (999) 999-99-99",
    mask: "+7 (###) ###-##-##"
  },
  {
    code: "website",
    name: "Сайт",
    inputType: "url",
    placeholder: "https://company.ru",
    mask: null
  }
];

const getContactType = (code) => {
  return contactTypes.find(x => x.code === code)
      ?? contactTypes[0];
};

const addContact = () => {
  model.value.push({
    id: crypto.randomUUID(),
    type: "phone",
    value: ""
  });
};

const removeContact = (index) => {
  model.value.splice(index, 1);
};

const changeType = (contact) => {
  contact.value = "";
};
</script>

<style scoped>
.company-contacts-input {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.contact {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.contact__type {
  width: 170px;
  height: 50px;

  padding: 0 15px;

  background: #fff;

  border: 1px solid rgba(200, 200, 200, 0.5);
  border-radius: 5px;

  font-size: 15px;
  font-weight: 300;

  outline: none;
}

.contact__input {
  flex: 1;
}

.contact__remove {
  width: 50px;
  height: 50px;

  border: 1px solid rgba(200, 200, 200, 0.5);
  border-radius: 5px;

  background: #fff;

  cursor: pointer;

  font-size: 20px;
}

.contact__add {
  align-self: flex-start;

  padding: 10px 15px;

  border: none;
  border-radius: 5px;

  cursor: pointer;
}
</style>