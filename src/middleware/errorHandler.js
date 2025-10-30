// Error handler middleware
const notFound = (req, res, _next) => res.status(404).json({ message: `Not Found: ${req.originalUrl}` });

const errorHandler = (err, _req, res, _next) => {
  console.error('Error:', err);
  const code = err.statusCode || 500;
  res.status(code).json({ message: err.message || 'Server Error' });
};

module.exports = { notFound, errorHandler };
