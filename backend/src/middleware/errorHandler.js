export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: 'Request payload is too large.',
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON request body.',
    });
  }

  const statusCode = err?.statusCode || 500;
  const safeMessage =
    statusCode >= 500 && !err?.statusCode
      ? 'Internal server error.'
      : err?.message || 'Internal server error.';

  return res.status(statusCode).json({
    error: safeMessage,
  });
}
