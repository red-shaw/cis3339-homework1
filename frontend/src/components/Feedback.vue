<script setup>
defineProps({
  error: { type: String, default: '' },
  message: { type: String, default: '' },
})
</script>

<template>
  <p v-if="error" class="feedback error" role="alert">{{ error }}</p>
  <p v-else-if="message" class="feedback success" role="status">{{ message }}</p>
</template>
