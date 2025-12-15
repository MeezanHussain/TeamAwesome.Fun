function errorHandler(err, req, res, next) {
    console.error(err); // For debugging/server logs

    const status = err.status || 500;

    const errorResponse = {
        success: false,
        error: {
            message: err.message || "Something went wrong",
            code: err.code || "INTERNAL_SERVER_ERROR",
        },
    };

    // Include additional error details
    if (err.details) {
        errorResponse.error.details = err.details;
    }

    // Include remaining seconds for rate limit errors
    if (err.remainingSeconds !== undefined) {
        errorResponse.error.remainingSeconds = err.remainingSeconds;
    }

    // Include remaining attempts for login errors
    if (err.remainingAttempts !== undefined) {
        errorResponse.error.remainingAttempts = err.remainingAttempts;
    }

    // Include lockout duration for rate limit errors
    if (err.lockoutDurationMinutes !== undefined) {
        errorResponse.error.lockoutDurationMinutes = err.lockoutDurationMinutes;
    }

    res.status(status).json(errorResponse);
}

module.exports = errorHandler;
