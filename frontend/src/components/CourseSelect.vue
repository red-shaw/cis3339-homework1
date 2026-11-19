<script setup>
import { useId } from 'vue'

defineProps({ courses: { type: Array, required: true } })
const selectedId = defineModel({ type: String, required: true })
const fieldId = useId()
</script>

<template>
  <div class="field">
    <label :for="fieldId">Course</label>
    <select :id="fieldId" v-model="selectedId" required>
      <option value="" disabled>Select a course</option>
      <option v-for="course in courses" :key="course._id" :value="course._id">
        {{ course.name }} ({{ course.courseId }})
      </option>
    </select>
  </div>
</template>
