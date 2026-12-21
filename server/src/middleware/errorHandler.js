export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;
  const isBadRequest = error.type === 'entity.parse.failed' || error.name === 'ValidationError' || error.name === 'CastError';
  const status = error.statusCode ?? (isBadRequest ? 400 : error.code === 11000 ? 409 : 500);
  if (status >= 500) console.error(error);
  const message = status >= 500
    ? 'Internal server error'
    : error.code === 11000
      ? 'An account with this email already exists'
      : error.name === 'CastError'
        ? 'Invalid identifier format'
        : error.message;
  response.status(status).json({
    success: false,
    message,
  });
}
