<script setup>
defineProps({
  students: { type: Array, required: true },
  allowDelete: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
})
defineEmits(['remove'])
</script>

<template>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">Student ID</th>
          <th scope="col">Phone</th>
          <th scope="col">ZIP code</th>
          <th v-if="allowDelete" scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="student in students" :key="student._id">
          <td>{{ student.name }}</td>
          <td>{{ student.studentId }}</td>
          <td>{{ student.phone }}</td>
          <td>{{ student.zip }}</td>
          <td v-if="allowDelete">
            <button class="danger" type="button" :disabled="busy"
              :aria-label="'Delete ' + student.name + ', ID ' + student.studentId"
              @click="$emit('remove', student)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
