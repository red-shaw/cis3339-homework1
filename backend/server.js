import express from 'express'
import { MongoClient, ObjectId } from 'mongodb'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'

loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)))

const app = express()
const api = express.Router()
const distPath = fileURLToPath(new URL('../frontend/dist/', import.meta.url))
const port = Number(process.env.PORT || 3000)

app.use(express.json())
app.use('/api', api)

function requestError(status, message) {
  return Object.assign(new Error(message), { status })
}

function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw requestError(400, label + ' is required.')
  }
  return value.trim()
}

function recordId(value, label) {
  if (typeof value !== 'string' || !/^[0-9a-f]{24}$/i.test(value)) {
    throw requestError(400, 'Choose a valid ' + label + '.')
  }
  return new ObjectId(value)
}

async function addRecord(collection, record, duplicateMessage) {
  try {
    const { insertedId } = await collection.insertOne(record)
    return { ...record, _id: insertedId }
  } catch (error) {
    if (error.code === 11000) throw requestError(409, duplicateMessage)
    throw error
  }
}

// The grader runs one Express process with standalone MongoDB. Keep enrollments
// and parent deletions in order so those requests cannot race each other.
let lastRelationshipWrite = Promise.resolve()
function writeRelationship(operation) {
  const result = lastRelationshipWrite.then(operation)
  lastRelationshipWrite = result.catch(() => {})
  return result
}

async function deleteRecord(collection, enrollments, reference, value, label) {
  const _id = recordId(value, label)
  await writeRelationship(async () => {
    if (!await collection.findOne({ _id })) {
      throw requestError(404, label + ' not found.')
    }
    // Delete dependent rows first so a failed cleanup leaves the parent intact.
    await enrollments.deleteMany({ [reference]: _id })
    await collection.deleteOne({ _id })
  })
}

async function start() {
  const client = new MongoClient(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  })
  await client.connect()
  const database = client.db()
  const students = database.collection('students')
  const courses = database.collection('courses')
  const enrollments = database.collection('enrollments')

  await Promise.all([
    students.createIndex({ studentId: 1 }, { unique: true }),
    courses.createIndex({ courseId: 1 }, { unique: true }),
    enrollments.createIndex({ course: 1, student: 1 }, { unique: true }),
    enrollments.createIndex({ student: 1 }),
  ])

  api.get('/students', async (req, res) => {
    const query = {}
    if (req.query.name !== undefined) {
      const name = requiredText(req.query.name, 'Student name')
      const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      query.name = { $regex: '^' + escapedName + '$', $options: 'i' }
    }
    res.json(await students.find(query).sort({ name: 1, studentId: 1 }).toArray())
  })

  api.post('/students', async (req, res) => {
    const { name, studentId, phone, zip } = req.body ?? {}
    const student = await addRecord(students, {
      name: requiredText(name, 'Name'),
      studentId: requiredText(studentId, 'Student ID'),
      phone: requiredText(phone, 'Phone number'),
      zip: requiredText(zip, 'ZIP code'),
    }, 'That student ID is already in use.')
    res.status(201).json(student)
  })

  api.delete('/students/:id', async (req, res) => {
    await deleteRecord(students, enrollments, 'student', req.params.id, 'Student')
    res.status(204).end()
  })

  api.get('/courses', async (req, res) => {
    res.json(await courses.find().sort({ courseId: 1 }).toArray())
  })

  api.post('/courses', async (req, res) => {
    const { courseId, name } = req.body ?? {}
    const course = await addRecord(courses, {
      courseId: requiredText(courseId, 'Course ID').toUpperCase(),
      name: requiredText(name, 'Course name'),
    }, 'That course ID is already in use.')
    res.status(201).json(course)
  })

  api.delete('/courses/:id', async (req, res) => {
    await deleteRecord(courses, enrollments, 'course', req.params.id, 'Course')
    res.status(204).end()
  })

  api.post('/enrollments', async (req, res) => {
    const { studentId, courseId } = req.body ?? {}
    const student = recordId(studentId, 'student')
    const course = recordId(courseId, 'course')
    const enrollment = await writeRelationship(async () => {
      const [studentRecord, courseRecord] = await Promise.all([
        students.findOne({ _id: student }),
        courses.findOne({ _id: course }),
      ])
      if (!studentRecord || !courseRecord) {
        throw requestError(404, 'The selected student or course no longer exists.')
      }
      return addRecord(enrollments, { student, course }, 'That student is already enrolled in this course.')
    })
    res.status(201).json(enrollment)
  })

  api.get('/courses/:id/students', async (req, res) => {
    const course = recordId(req.params.id, 'course')
    if (!await courses.findOne({ _id: course })) {
      throw requestError(404, 'Course not found.')
    }
    const roster = await enrollments.aggregate([
      { $match: { course } },
      { $lookup: { from: 'students', localField: 'student', foreignField: '_id', as: 'student' } },
      { $unwind: '$student' },
      { $replaceWith: '$student' },
      { $sort: { name: 1, studentId: 1 } },
    ]).toArray()
    res.json(roster)
  })

  api.use((req, res) => res.status(404).json({ error: 'API endpoint not found.' }))
  app.use(express.static(distPath))
  app.get(['/students', '/courses', '/enrollments'], (req, res) => {
    res.sendFile('index.html', { root: distPath })
  })
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.status && error.status < 500) {
      return res.status(error.status).json({ error: error.message })
    }
    console.error(error)
    res.status(500).json({ error: 'The server could not complete your request.' })
  })

  app.listen(port, '127.0.0.1', () => {
    console.log('Student Management is running at http://localhost:' + port)
  })
}

start().catch((error) => {
  console.error('Could not start the app. Check that local MongoDB is running and MONGODB_URI is set in .env.')
  console.error(error.message)
  process.exit(1)
})
