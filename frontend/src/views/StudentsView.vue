<script setup>
import { reactive, ref } from 'vue'
import Feedback from '../components/Feedback.vue'
import StudentTable from '../components/StudentTable.vue'
import { useCatalog } from '../stores/catalog.js'

const catalog = useCatalog()
const blankStudent = { name: '', studentId: '', phone: '', zip: '' }
const fields = reactive({ ...blankStudent })
const name = ref('')
const results = ref([])
const searched = ref(false)
const saving = ref(false)
const searching = ref(false)
const deleting = ref(false)
const formError = ref('')
const formMessage = ref('')
const searchError = ref('')
const searchMessage = ref('')

async function addStudent() {
  saving.value = true
  formError.value = ''
  formMessage.value = ''
  try {
    const student = await catalog.addStudent(fields)
    Object.assign(fields, blankStudent)
    formMessage.value = student.name + ' was added.'
  } catch (error) {
    formError.value = error.message
  } finally {
    saving.value = false
  }
}

async function searchStudents() {
  searching.value = true
  searched.value = false
  searchError.value = ''
  searchMessage.value = ''
  try {
    results.value = await catalog.searchStudents(name.value.trim())
    searched.value = true
  } catch (error) {
    searchError.value = error.message
  } finally {
    searching.value = false
  }
}

async function removeStudent(student) {
  if (!window.confirm('Delete ' + student.name + ' and remove their enrollments?')) return
  deleting.value = true
  searchError.value = ''
  searchMessage.value = ''
  try {
    await catalog.deleteStudent(student._id)
    results.value = results.value.filter((result) => result._id !== student._id)
    searchMessage.value = student.name + ' was deleted.'
  } catch (error) {
    searchError.value = error.message
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <h1>Students</h1>
  <div class="view-grid">
    <section class="card" aria-labelledby="student-search-heading">
      <h2 id="student-search-heading">Search for a student</h2>
      <form class="inline-form" @submit.prevent="searchStudents">
        <label>
          Student name
          <input v-model="name" required :disabled="searching || deleting">
        </label>
        <button :disabled="searching || deleting">{{ searching ? 'Searching…' : 'Search' }}</button>
      </form>
      <Feedback :error="searchError" :message="searchMessage" />
      <div class="results" :aria-busy="searching">
        <h3>Results</h3>
        <p v-if="searching" role="status">Searching for students…</p>
        <StudentTable v-else-if="searched && results.length" :students="results"
          :busy="deleting" allow-delete @remove="removeStudent" />
        <p v-else-if="searched" role="status">No matching students found.</p>
        <p v-else-if="!searchError">Search by name to find a student.</p>
      </div>
    </section>

    <section class="card" aria-labelledby="student-add-heading">
      <h2 id="student-add-heading">Add a student</h2>
      <form @submit.prevent="addStudent">
        <fieldset :disabled="saving">
          <label>Name <input v-model="fields.name" required></label>
          <label>Student ID <input v-model="fields.studentId" required></label>
          <label>Phone number <input v-model="fields.phone" type="tel" required></label>
          <label>ZIP code <input v-model="fields.zip" required></label>
          <button>{{ saving ? 'Adding…' : 'Add student' }}</button>
        </fieldset>
      </form>
      <Feedback :error="formError" :message="formMessage" />
    </section>
  </div>
</template>
