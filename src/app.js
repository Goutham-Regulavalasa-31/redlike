const express = require('express');
const app = express();

const requestLogger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const healthRoutes = require('./routes/health.routes');

app.use(express.json());       // 1. parse JSON bodies first
app.use(requestLogger);        // 2. log every incoming request

app.use('/health', healthRoutes); // 3. your actual routes

app.use(errorHandler);         // 4. error handler LAST, catches anything thrown above

module.exports = app;