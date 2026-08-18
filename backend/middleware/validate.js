const { validateObject } = require("../validators/schemaValidator");

/**
 * Express Middleware for Input Schema Validation
 * Enforces type, length, format, and value matching on req.body, req.query, and req.params.
 * Rejects non-matching payloads with HTTP 400 Bad Request.
 *
 * @param {Object} schemas - Object containing optional body, query, and params schema definitions
 */
const validate = (schemas = {}) => {
  return (req, res, next) => {
    const errors = [];

    if (schemas.params) {
      const paramErrors = validateObject(req.params, schemas.params);
      errors.push(...paramErrors);
    }

    if (schemas.query) {
      const queryErrors = validateObject(req.query, schemas.query);
      errors.push(...queryErrors);
    }

    if (schemas.body) {
      const bodyErrors = validateObject(req.body, schemas.body);
      errors.push(...bodyErrors);
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Validation Error: ${errors[0]}`,
        details: errors,
      });
    }

    next();
  };
};

module.exports = validate;
