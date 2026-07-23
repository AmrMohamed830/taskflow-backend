const dotenv = require('dotenv');

// Load env vars
dotenv.config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// Connect to database then start server
connectDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 TaskFlow API Server`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   Port:        ${PORT}`);
    console.log(`   API:         http://localhost:${PORT}/api`);
    console.log(`   Swagger:     http://localhost:${PORT}/api-docs`);
    console.log(`   Health:      http://localhost:${PORT}/api/health\n`);
  });
});
