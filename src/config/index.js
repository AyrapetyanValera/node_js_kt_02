const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: Number(process.env.PORT) || 3000,
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads/products'),
  maxFileSize: Number(process.env.MAX_FILE_SIZE) || 2 * 1024 * 1024, // 2 МБ
};

module.exports = config;
