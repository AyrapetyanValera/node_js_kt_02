const multer = require('multer');

function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'Размер файла превышает максимально допустимый лимит в 2 МБ',
        details: [err.message],
      });
    }
    return res.status(400).json({
      message: 'Ошибка загрузки файла',
      details: [err.message],
    });
  }

  const statusCode = err.status || 500;
  res.status(statusCode).json({
    message: err.message || 'Внутренняя ошибка сервера',
    ...(err.details ? { details: err.details } : {}),
  });
}

module.exports = errorHandler;
