require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const connectDB = require('./config/db');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { startCronJobs } = require('./utils/cronJobs');

const app = express();
const server = http.createServer(app);

// Parse allowed origins from environment variable
const getAllowedOrigins = () => {
  const origins = process.env.ALLOWED_ORIGINS;
  if (origins) {
    return origins.split(',').map(origin => origin.trim());
  }
  // Default origins if not specified
  return [
    'https://cbt-test-b.vercel.app', // Replace with your actual Vercel domain
    'https://cbt-test-b-git-main-mcdi.vercel.app', // Example domain
    'http://localhost:3000',
    'http://localhost:9002'
  ];
};

const allowedOrigins = getAllowedOrigins();

// CORS configuration for production
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
};

const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        console.log('Socket.io CORS blocked origin:', origin);
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST'],
    credentials: true
  },
});

// Connect Database
connectDB();

// Init Middleware
app.use(express.json({ extended: false }));
app.use(cookieParser());
app.use(cors(corsOptions));

// Socket.io middleware to attach io to req
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Define Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/cities', require('./routes/cities'));
app.use('/api/subareas', require('./routes/subAreas'));
app.use('/api/vehicle-categories', require('./routes/vehicleCategories'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/terms-and-conditions', require('./routes/termsAndConditions'));
app.use('/api/vehicle-status', require('./routes/vehicleStatus'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/app-commission', require('./routes/appCommission'));
app.use('/api/bids', require('./routes/bids'));
app.use('/api/bid-limits', require('./routes/bidLimits'));
app.use('/api/reject-reasons', require('./routes/rejectReasons'));
app.use('/health', require('./routes/health'));

io.on('connection', (socket) => {
  console.log('a user connected');
  socket.on('disconnect', () => {
    console.log('user disconnected');
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
  console.log('Allowed CORS origins:', allowedOrigins);
  // Start cron jobs after server starts
  startCronJobs();
});
