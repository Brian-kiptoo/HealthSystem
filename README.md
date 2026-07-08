# HealthSystem

A comprehensive full-stack healthcare management system built with React and Node.js. This application enables hospitals and clinics to manage patients, appointments, medical records, staff, and payments efficiently.

## Features

- **Patient Management**: Register and manage patient information, medical history, and records
- **Appointment Scheduling**: Book, track, and manage appointments between patients and healthcare providers
- **Staff Management**: Handle doctor, nurse, and administrative staff profiles and roles
- **Medical Records**: Create and access patient medical records and prescriptions
- **Department Management**: Organize and manage different hospital departments
- **Payments**: Process and track patient payments and billing
- **Dashboard**: Role-based dashboards for patients, doctors, nurses, and administrators
- **Authentication**: Secure user authentication and role-based access control

## Tech Stack

### Frontend
- **React** - UI library
- **CSS3** - Styling
- **Node.js/npm** - Package management

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MySQL** - Database
- **JWT** - Authentication

## Project Structure

```
HealthSystem/
├── frontend/                 # React frontend application
│   ├── public/              # Static assets
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── pages/           # Page components
│   │   ├── App.js           # Main app component
│   │   └── index.js         # Entry point
│   └── package.json
├── backend/                  # Node.js backend application
│   ├── config/              # Configuration files
│   ├── controllers/         # Request handlers
│   ├── middleware/          # Custom middleware
│   ├── routes/              # API routes
│   ├── server.js            # Server entry point
│   ├── schema.sql           # Database schema
│   └── package.json
├── README.md
├── LICENSE
└── .gitignore
```

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MySQL (v5.7 or higher)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Brian-kiptoo/HealthSystem.git
   cd HealthSystem
   ```

2. **Setup Backend**
   ```bash
   cd HealthSystem/backend
   npm install
   
   # Configure database connection in config/database.js
   # Import schema.sql into your MySQL database
   
   npm start
   ```
   The backend server will run on `http://localhost:5000`

3. **Setup Frontend**
   ```bash
   cd HealthSystem/frontend
   npm install
   npm start
   ```
   The frontend will run on `http://localhost:3000`

## Configuration

### Database Setup
1. Create a MySQL database for the project
2. Import the `HealthSystem/backend/schema.sql` file
3. Update the database connection details in `HealthSystem/backend/config/database.js`

### Environment Variables
Create a `.env` file in the backend directory with:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=health_system
JWT_SECRET=your_secret_key
PORT=5000
```

## API Endpoints

### Authentication
- `POST /api/users/login` - User login
- `POST /api/users/register` - User registration

### Patients
- `GET /api/patients` - List all patients
- `POST /api/patients` - Create new patient
- `GET /api/patients/:id` - Get patient details
- `PUT /api/patients/:id` - Update patient

### Appointments
- `GET /api/appointments` - List appointments
- `POST /api/appointments` - Book appointment
- `PUT /api/appointments/:id` - Update appointment

### Doctors
- `GET /api/doctors` - List doctors
- `POST /api/doctors` - Add doctor

### Medical Records
- `GET /api/medical-records` - Get records
- `POST /api/medical-records` - Create record

### Payments
- `GET /api/payments` - List payments
- `POST /api/payments` - Process payment

## User Roles

- **Admin**: Full system access, manage all resources
- **Doctor**: View patients, create prescriptions, manage appointments
- **Nurse**: Assist with patient care, manage records
- **Patient**: View own records, book appointments, make payments

## Development

### Running in Development Mode

Backend:
```bash
cd HealthSystem/backend
npm run dev  # if dev script is configured, otherwise npm start
```

Frontend:
```bash
cd HealthSystem/frontend
npm start
```

### Database
The schema is provided in `HealthSystem/backend/schema.sql`. Import it into your MySQL database:
```bash
mysql -u root -p health_system < HealthSystem/backend/schema.sql
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For issues and questions, please open an issue on the GitHub repository.

## Authors

- **Brian Kiptoo** - Initial development

## Acknowledgments

- Healthcare system design patterns
- React and Node.js best practices
- Open source community contributions
