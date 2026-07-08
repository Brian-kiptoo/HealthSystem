# Hospital and Clinic Management System

A comprehensive web-based Hospital and Clinic Management System built with React, Express.js, and MySQL. This system allows for managing doctors, patients, appointments, departments, and provides an admin dashboard.

## Features

- **User Authentication**: Login and registration with role-based access (Admin, Receptionist, Doctor, Patient)
- **Doctor Management**: View, add, update, and manage doctor information
- **Patient Management**: Register patients and manage medical records
- **Appointment Booking**: Book and manage appointments with doctors
- **Admin Dashboard**: View statistics and manage hospital operations
- **Department Management**: Organize doctors by departments
- **Responsive Design**: Mobile-friendly interface

## Project Structure

```
HealthSystem/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── dashboardController.js
│   │   ├── departmentController.js
│   │   ├── doctorController.js
│   │   ├── patientController.js
│   │   └── userController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── appointments.js
│   │   ├── dashboard.js
│   │   ├── departments.js
│   │   ├── doctors.js
│   │   ├── patients.js
│   │   └── users.js
│   ├── .env
│   ├── package.json
│   ├── schema.sql
│   └── server.js
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── Appointments.js
    │   │   ├── Appointments.css
    │   │   ├── Auth.css
    │   │   ├── Dashboard.js
    │   │   ├── Dashboard.css
    │   │   ├── Doctors.js
    │   │   ├── Doctors.css
    │   │   ├── HomePage.js
    │   │   ├── HomePage.css
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── App.js
    │   │   └── App.css
    │   ├── index.js
    │   └── index.css
    └── package.json
```

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm (comes with Node.js)

## Installation

### 1. Backend Setup

Navigate to the backend directory and install dependencies:

```bash
cd backend
npm install
```

### 2. Database Setup

1. Open MySQL command line or MySQL Workbench
2. Create the database by running the schema:

```bash
mysql -u root -p < schema.sql
```

Or copy the contents of `schema.sql` and run it in MySQL Workbench.

### 3. Environment Configuration

Create or update the `.env` file in the backend directory:

```env
PORT=5000
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=hospital_clinic_db
JWT_SECRET=your_jwt_secret_key_here_change_in_production
```

### 4. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd frontend
npm install
```

## Running the Application

### Start the Backend Server

Open a terminal in the backend directory:

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Start the Frontend Application

Open another terminal in the frontend directory:

```bash
npm start
```

The frontend will automatically open in your browser at `http://localhost:3000`

## Default Users

After running the schema, you can create test users using the registration page or API.

### Test User (via API):

```json
{
  "username": "admin",
  "email": "admin@hospital.com",
  "password": "admin123",
  "full_name": "Admin User",
  "role": "admin",
  "phone": "123-456-7890"
}
```

## API Endpoints

### User Routes
- `POST /api/users/register` - Register new user
- `POST /api/users/login` - Login user
- `GET /api/users/:id` - Get user by ID (Protected)
- `PUT /api/users/:id` - Update user (Protected)
- `GET /api/users` - Get all users (Admin only)

### Doctor Routes
- `GET /api/doctors` - Get all doctors
- `GET /api/doctors/:id` - Get doctor by ID
- `GET /api/doctors/department/:departmentId` - Get doctors by department
- `POST /api/doctors` - Create doctor (Admin/Receptionist only)
- `PUT /api/doctors/:id` - Update doctor (Admin/Doctor only)
- `DELETE /api/doctors/:id` - Delete doctor (Admin only)

### Appointment Routes
- `GET /api/appointments` - Get all appointments
- `POST /api/appointments` - Create appointment (Protected)
- `GET /api/appointments/patient/:patientId` - Get patient appointments
- `GET /api/appointments/doctor/:doctorId` - Get doctor appointments
- `PUT /api/appointments/:id/status` - Update appointment status
- `DELETE /api/appointments/:id` - Delete appointment

### Patient Routes
- `GET /api/patients` - Get all patients
- `GET /api/patients/:id` - Get patient by ID
- `POST /api/patients` - Create patient (Protected)
- `PUT /api/patients/:id` - Update patient

### Department Routes
- `GET /api/departments` - Get all departments
- `GET /api/departments/:id` - Get department by ID
- `POST /api/departments` - Create department (Admin only)
- `PUT /api/departments/:id` - Update department (Admin only)
- `DELETE /api/departments/:id` - Delete department (Admin only)

### Dashboard Routes
- `GET /api/dashboard/stats` - Get dashboard statistics (Protected)
- `GET /api/dashboard/recent-appointments` - Get recent appointments (Protected)
- `GET /api/dashboard/departments-summary` - Get departments summary (Protected)

## Pages

1. **Home Page** - Landing page with features and statistics
2. **Login Page** - User authentication
3. **Register Page** - New user registration
4. **Doctors Page** - View and search doctors by specialty
5. **Appointments Page** - Book and manage appointments
6. **Admin Dashboard** - View statistics and management tools

## User Roles

- **Admin**: Full access to all features and management functions
- **Receptionist**: Can manage appointments and view reports
- **Doctor**: Can view and manage their appointments
- **Patient**: Can book appointments and view medical records

## Technologies Used

### Backend
- Node.js
- Express.js
- MySQL2 (Promise-based)
- JWT (JSON Web Tokens)
- bcryptjs (Password hashing)
- Axios (HTTP client)
- CORS (Cross-Origin Resource Sharing)

### Frontend
- React
- React Router DOM
- Axios
- CSS3 (with responsive design)
- Bootstrap Icons (optional)

## Security Features

- JWT-based authentication
- Password hashing with bcryptjs
- Role-based access control
- Protected API endpoints
- Secure token management
- CORS protection

## Troubleshooting

### Backend Won't Start
- Ensure MySQL server is running
- Check `.env` file configuration
- Verify Node.js and npm are installed
- Clear `node_modules` and reinstall: `npm install`

### Frontend Issues
- Clear browser cache and cookies
- Check if backend is running on port 5000
- Ensure `proxy` in `package.json` points to `http://localhost:5000`
- Clear React cache: `npm install`

### MySQL Connection Error
- Start MySQL server/service
- Verify credentials in `.env`
- Check if database `hospital_clinic_db` exists
- Run schema.sql if database is empty

### CORS Errors
- Ensure CORS is enabled in backend server.js
- Check that frontend and backend URLs are correct
- Clear browser cache

## Future Enhancements

- Medical records management
- Prescription system
- Billing and payment integration
- Email notifications
- SMS notifications
- Video consultation
- Advanced reporting
- Staff management
- Inventory management

## License

This project is licensed under the MIT License.

## Support

For issues and questions, please contact the development team.

## Contributing

Contributions are welcome! Please follow these steps:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request
