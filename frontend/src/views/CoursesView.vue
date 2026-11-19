<script setup>
import { onMounted, reactive, ref } from 'vue'
import Feedback from '../components/Feedback.vue'
import { useCatalog } from '../stores/catalog.js'

const catalog = useCatalog()
const fields = reactive({ courseId: '', name: '' })
const loading = ref(true)
const saving = ref(false)
const deleting = ref(false)
const formError = ref('')
const formMessage = ref('')
const listError = ref('')
const listMessage = ref('')

async function listCourses() {
  loading.value = true
  listError.value = ''
  listMessage.value = ''
  try {
    await catalog.loadCourses()
  } catch (error) {
    listError.value = error.message
  } finally {
    loading.value = false
  }
}

async function addCourse() {
  saving.value = true
  formError.value = ''
  formMessage.value = ''
  try {
    await catalog.addCourse(fields)
    formMessage.value = fields.name.trim() + ' was added.'
    Object.assign(fields, { courseId: '', name: '' })
  } catch (error) {
    formError.value = error.message
  } finally {
    saving.value = false
  }
}

async function removeCourse(course) {
  if (!window.confirm('Delete ' + course.courseId + ' and remove its enrollments?')) return
  deleting.value = true
  listError.value = ''
  listMessage.value = ''
  try {
    await catalog.deleteCourse(course._id)
    listMessage.value = course.courseId + ' was deleted.'
  } catch (error) {
    listError.value = error.message
  } finally {
    deleting.value = false
  }
}

onMounted(listCourses)
</script>

<template>
  <h1>Courses</h1>
  <div class="view-grid">
    <section class="card" aria-labelledby="course-list-heading">
      <div class="section-heading">
        <h2 id="course-list-heading">Course list</h2>
        <button class="secondary" type="button" :disabled="loading || deleting || saving"
          @click="listCourses">List courses</button>
      </div>
      <Feedback :error="listError" :message="listMessage" />
      <p v-if="loading" role="status">Loading courses…</p>
      <div v-else-if="catalog.courses.length" class="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Course ID</th>
              <th scope="col">Course name</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="course in catalog.courses" :key="course._id">
              <td>{{ course.courseId }}</td>
              <td>{{ course.name }}</td>
              <td>
                <button class="danger" type="button" :disabled="deleting"
                  :aria-label="'Delete ' + course.courseId" @click="removeCourse(course)">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="!listError" role="status">No courses have been added yet.</p>
    </section>

    <section class="card" aria-labelledby="course-add-heading">
      <h2 id="course-add-heading">Add a course</h2>
      <form @submit.prevent="addCourse">
        <fieldset :disabled="loading || saving">
          <label>Course ID <input v-model="fields.courseId" required></label>
          <label>Course name <input v-model="fields.name" required></label>
          <button>{{ saving ? 'Adding…' : 'Add course' }}</button>
        </fieldset>
      </form>
      <Feedback :error="formError" :message="formMessage" />
    </section>
  </div>
</template>
