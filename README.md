# COMP3123 Assignment 2 — Employee Management System (MERN Stack)

student number: 101331486

employee management app. you sign up, log in, and manage your own employees (add, view, edit, delete, search, profile picture upload). react frontend on top of my secured assignment 1 backend. database is comp3123_assignment2.

---

## Tech Stack

- **Frontend:** React (Vite), React Router (`react-router-dom`), Axios, custom CSS
- **Backend:** Node.js, Express, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`, Helmet, `express-rate-limit`, CORS
- **Database:** MongoDB Atlas (`comp3123_assignment2`)

---

## Architecture & Project Structure

The React frontend sends HTTP requests (with `Authorization: Bearer <token>`) to the Express REST API via a shared Axios client. The backend validates requests, verifies the JWT, enforces per-user ownership on every query, stores uploaded images in `backend/uploads/`, and reads/writes data in MongoDB.

```text
101331486_comp3123_assignment2_reactjs/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── middleware/
│   │   └── authMiddleware.js     # JWT verification middleware
│   ├── models/
│   │   ├── User.js               # User schema + bcrypt password hashing
│   │   └── Employee.js           # Employee schema (linked to User via ObjectId)
│   ├── routes/
│   │   ├── userRoutes.js         # Signup & login endpoints
│   │   └── employeeRoutes.js     # Employee CRUD, search & profile picture upload
│   ├── uploads/                  # Stored employee profile images (gitignored)
│   ├── .env.example              # Backend environment template
│   ├── package.json
│   └── server.js                 # Express app, Helmet, CORS, rate limit, logging, /health
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axiosClient.js    # Shared Axios instance + request/response interceptors
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── EmployeeList.jsx
│   │   │   ├── AddEmployee.jsx
│   │   │   ├── EmployeeDetails.jsx
│   │   │   └── EditEmployee.jsx
│   │   ├── App.jsx               # Routes, ProtectedRoute & GuestRoute wrappers
│   │   └── main.jsx
│   ├── .env.example              # Frontend environment template
│   └── package.json
└── README.md