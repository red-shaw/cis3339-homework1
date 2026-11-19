# CIS 3339 Homework 1

Student Management is a Vue 3 application with an Express API and a local MongoDB database. It supports student searches, course management, and course enrollment and rosters.

## Requirements

- Node.js 22.12 or newer and npm
- MongoDB Community Edition installed locally
- A web browser

## Run the production build

1. Start the local MongoDB service on port 27017. If MongoDB was installed as a service on Windows, open **Services**, find **MongoDB Server**, and start it if it is stopped. On Linux systems that installed the MongoDB service, run `sudo systemctl start mongod`.
2. Open a terminal in the repository root and run:

   ```sh
   npm ci
   npm run build
   npm start
   ```

3. Open [http://localhost:3000](http://localhost:3000).

The committed `.env` sets `MONGODB_URI` to `mongodb://127.0.0.1:27017/cis3339_homework1`. Express creates the collections and indexes on startup, and the app can start with an empty database. No seed data or manual database setup is required. Express serves the bundled Vue app and the API on the same port.

To edit the Vue interface with live reload, leave the Express server running and start `npm run dev` in a second terminal. Vite forwards API requests to Express.

## How it works

- **Students** adds students, searches by name, and deletes the selected record by its database ID.
- **Courses** adds, lists, and deletes courses.
- **Enrollments** loads students and courses from the API, links an existing student and course, and displays the selected course roster.
- MongoDB indexes enforce unique student IDs, course IDs, and student/course pairs. The API checks that both records exist before enrolling a student and removes related enrollments when a student or course is deleted.

Vue Router handles the three views, and the Pinia catalog store manages shared student and course data and API requests. The Express routes in `backend/server.js` validate requests and read or write the MongoDB collections.
