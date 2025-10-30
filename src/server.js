// Server entry point
require('dotenv').config();
const connectDB = require('./config/db');
const app = require('./app');

connectDB()
  .then(() => {
    const port = process.env.PORT || 5000;
    app.listen(port, () => console.log(`🚀 Server running on http://localhost:${port}`));
  })
  .catch(err => {
    console.error('Mongo connection failed', err);
    process.exit(1);
  });
