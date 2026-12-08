function errorHandler(err, req, res, next) {
  // Mongoose schema validation error -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  // MongoDB duplicate key error (e.g., email already registered) -> 409
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${fieldLabel}. Resource already exists.`,
    });
  }

  // Mongoose invalid ObjectId CastError -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path || 'ID'}.`,
    });
  }

  // Invalid JSON body syntax -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error.' : err.message,
  });
}

module.exports = errorHandler;
