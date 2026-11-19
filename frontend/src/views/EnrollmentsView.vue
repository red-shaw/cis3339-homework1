<script setup>
import { onMounted, ref } from 'vue'
import CourseSelect from '../components/CourseSelect.vue'
import Feedback from '../components/Feedback.vue'
import StudentTable from '../components/StudentTable.vue'
import { useCatalog } from '../stores/catalog.js'

const catalog = useCatalog()
const studentId = ref('')
const courseId = ref('')
const rosterCourseId = ref('')
const shownCourseId = ref('')
const roster = ref([])
const loading = ref(true)
const saving = ref(false)
const listing = ref(false)
const loadError = ref('')
const formError = ref('')
const formMessage = ref('')
const rosterError = ref('')

async function loadOptions() {
  loading.value = true
  loadError.value = ''
  try {
    await Promise.all([catalog.loadStudents(), catalog.loadCourses()])
  } catch (error) {
    loadError.value = error.message
  } finally {
    loading.value = false
  }
}

async function listStudents() {
  listing.value = true
  rosterError.value = ''
  shownCourseId.value = ''
  try {
    roster.value = await catalog.loadRoster(rosterCourseId.value)
    shownCourseId.value = rosterCourseId.value
  } catch (error) {
    rosterError.value = error.message
  } finally {
    listing.value = false
  }
}

async function enrollStudent() {
  saving.value = true
  formError.value = ''
  formMessage.value = ''
  try {
    await catalog.enrollStudent(studentId.value, courseId.value)
    formMessage.value = 'Student enrolled successfully.'
    studentId.value = ''
    if (shownCourseId.value === courseId.value && rosterCourseId.value === courseId.value) {
      await listStudents()
    }
  } catch (error) {
    formError.value = error.message
  } finally {
    saving.value = false
  }
}

onMounted(loadOptions)
</script>

<template>
  <h1>Enrollments</h1>
  <p v-if="loading" role="status">Loading students and courses…</p>
  <div v-else-if="loadError">
    <Feedback :error="loadError" />
    <button class="secondary" type="button" @click="loadOptions">Try again</button>
  </div>
  <div v-else class="view-grid">
    <section class="card" aria-labelledby="roster-heading">
      <h2 id="roster-heading">Students in course</h2>
      <p v-if="!catalog.courses.length">Add a course to view its roster.</p>
      <form v-else @submit.prevent="listStudents">
        <fieldset class="inline-form" :disabled="listing || saving">
          <CourseSelect v-model="rosterCourseId" :courses="catalog.courses"
            @update:model-value="shownCourseId = ''; rosterError = ''" />
          <button>{{ listing ? 'Listing…' : 'List students' }}</button>
        </fieldset>
      </form>
      <Feedback :error="rosterError" />
      <div class="results" :aria-busy="listing">
        <p v-if="listing" role="status">Loading roster…</p>
        <StudentTable v-else-if="shownCourseId && roster.length" :students="roster" />
        <p v-else-if="shownCourseId" role="status">No students are enrolled in this course yet.</p>
      </div>
    </section>

    <section class="card" aria-labelledby="enroll-heading">
      <h2 id="enroll-heading">Enroll a student</h2>
      <p v-if="!catalog.students.length || !catalog.courses.length">
        Add at least one student and one course to enroll a student.
      </p>
      <form v-else @submit.prevent="enrollStudent">
        <fieldset :disabled="saving || listing">
          <div class="field">
            <label for="enrollment-student">Student</label>
            <select id="enrollment-student" v-model="studentId" required>
              <option value="" disabled>Select a student</option>
              <option v-for="student in catalog.students" :key="student._id" :value="student._id">
                {{ student.name }} ({{ student.studentId }})
              </option>
            </select>
          </div>
          <CourseSelect v-model="courseId" :courses="catalog.courses" />
          <button>{{ saving ? 'Enrolling…' : 'Enroll student' }}</button>
        </fieldset>
      </form>
      <Feedback :error="formError" :message="formMessage" />
    </section>
  </div>
</template>
