import { ref } from 'vue'
import { defineStore } from 'pinia'

async function request(path, method = 'GET', body) {
  const options = { method }
  if (body) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }
  const response = await fetch('/api' + path, options)
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) throw new Error(result.error)
  return result
}

export const useCatalog = defineStore('catalog', () => {
  const students = ref([])
  const courses = ref([])

  async function loadStudents() {
    students.value = await request('/students')
  }

  async function loadCourses() {
    courses.value = await request('/courses')
  }

  async function addStudent(fields) {
    const student = await request('/students', 'POST', fields)
    students.value.push(student)
    return student
  }

  async function deleteStudent(id) {
    await request('/students/' + id, 'DELETE')
    students.value = students.value.filter((student) => student._id !== id)
  }

  async function addCourse(fields) {
    const course = await request('/courses', 'POST', fields)
    courses.value.push(course)
    courses.value.sort((a, b) => a.courseId.localeCompare(b.courseId))
  }

  async function deleteCourse(id) {
    await request('/courses/' + id, 'DELETE')
    courses.value = courses.value.filter((course) => course._id !== id)
  }

  return {
    students,
    courses,
    loadStudents,
    loadCourses,
    addStudent,
    deleteStudent,
    addCourse,
    deleteCourse,
    searchStudents: (name) => request('/students?name=' + encodeURIComponent(name)),
    enrollStudent: (studentId, courseId) => request('/enrollments', 'POST', { studentId, courseId }),
    loadRoster: (courseId) => request('/courses/' + courseId + '/students'),
  }
})
