/**
 * Schema Validation Engine
 * Validates request payload objects (body, query, params) against strict type, length, format, and value schemas.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Validates 10-digit Indian mobile number starting with 6, 7, 8, or 9
const PHONE_REGEX = /^[6-9]\d{9}$/;
// Validates 5 to 6-digit numeric OTP
const OTP_REGEX = /^\d{5,6}$/;
// Validates 24-character hexadecimal MongoDB ObjectId
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

/**
 * Validates a value against a single field schema rule
 */
function validateField(fieldName, value, schema) {
  const errors = [];

  // Check required
  const isUndefined = value === undefined;
  const isNull = value === null;
  const isEmptyString = typeof value === "string" && value.trim() === "";

  if (schema.required) {
    if (isUndefined || isNull || (schema.type === "string" && isEmptyString && !schema.allowEmpty)) {
      errors.push(`Field '${fieldName}' is required.`);
      return errors;
    }
  }

  // If value is optional and not provided (undefined/null), pass
  if (isUndefined || (isNull && schema.allowNull !== false)) {
    return errors;
  }

  const type = schema.type || "string";

  switch (type) {
    case "string": {
      if (typeof value !== "string") {
        errors.push(`Field '${fieldName}' must be a string.`);
        break;
      }
      const valStr = schema.trim !== false ? value.trim() : value;
      if (schema.min !== undefined && valStr.length < schema.min) {
        errors.push(`Field '${fieldName}' length must be at least ${schema.min} characters.`);
      }
      if (schema.max !== undefined && valStr.length > schema.max) {
        errors.push(`Field '${fieldName}' length cannot exceed ${schema.max} characters.`);
      }
      if (schema.regex && !schema.regex.test(valStr)) {
        errors.push(`Field '${fieldName}' format is invalid.`);
      }
      break;
    }

    case "number": {
      let numVal = value;
      if (schema.coerce && typeof value === "string") {
        numVal = Number(value);
      }
      if (typeof numVal !== "number" || isNaN(numVal)) {
        errors.push(`Field '${fieldName}' must be a valid number.`);
        break;
      }
      if (schema.min !== undefined && numVal < schema.min) {
        errors.push(`Field '${fieldName}' must be at least ${schema.min}.`);
      }
      if (schema.max !== undefined && numVal > schema.max) {
        errors.push(`Field '${fieldName}' cannot exceed ${schema.max}.`);
      }
      break;
    }

    case "boolean": {
      let boolVal = value;
      if (schema.coerce && typeof value === "string") {
        if (value === "true") boolVal = true;
        if (value === "false") boolVal = false;
      }
      if (typeof boolVal !== "boolean") {
        errors.push(`Field '${fieldName}' must be a boolean.`);
      }
      break;
    }

    case "email": {
      if (typeof value !== "string" || !EMAIL_REGEX.test(value.trim())) {
        errors.push(`Field '${fieldName}' must be a valid email address.`);
        break;
      }
      const emailStr = value.trim();
      if (schema.max !== undefined && emailStr.length > schema.max) {
        errors.push(`Field '${fieldName}' length cannot exceed ${schema.max} characters.`);
      }
      break;
    }

    case "phone": {
      if (typeof value !== "string" || !PHONE_REGEX.test(value.trim())) {
        errors.push(`Field '${fieldName}' must be a valid 10-digit Indian mobile number.`);
      }
      break;
    }

    case "otp": {
      if (typeof value !== "string" || !OTP_REGEX.test(value.trim())) {
        errors.push(`Field '${fieldName}' must be a valid 6-digit numeric OTP.`);
      }
      break;
    }

    case "objectId": {
      if (typeof value !== "string" || !OBJECT_ID_REGEX.test(value.trim())) {
        errors.push(`Field '${fieldName}' must be a valid MongoDB ObjectId (24 hex characters).`);
      }
      break;
    }

    case "enum": {
      if (!schema.values || !Array.isArray(schema.values)) {
        break;
      }
      if (!schema.values.includes(value)) {
        errors.push(`Field '${fieldName}' must be one of: ${schema.values.join(", ")}.`);
      }
      break;
    }

    case "date": {
      const parsedDate = Date.parse(value);
      if (isNaN(parsedDate)) {
        errors.push(`Field '${fieldName}' must be a valid ISO date.`);
      }
      break;
    }

    case "array": {
      if (!Array.isArray(value)) {
        errors.push(`Field '${fieldName}' must be an array.`);
        break;
      }
      if (schema.min !== undefined && value.length < schema.min) {
        errors.push(`Field '${fieldName}' must contain at least ${schema.min} items.`);
      }
      if (schema.max !== undefined && value.length > schema.max) {
        errors.push(`Field '${fieldName}' cannot contain more than ${schema.max} items.`);
      }
      if (schema.items) {
        value.forEach((item, index) => {
          const itemErrors = validateField(`${fieldName}[${index}]`, item, schema.items);
          errors.push(...itemErrors);
        });
      }
      break;
    }

    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        errors.push(`Field '${fieldName}' must be an object.`);
        break;
      }
      if (schema.properties) {
        const objErrors = validateObject(value, schema.properties);
        errors.push(...objErrors);
      }
      break;
    }

    default:
      break;
  }

  return errors;
}

/**
 * Validates an input object against a schema definition
 */
function validateObject(data, schemaDef) {
  const errors = [];
  if (!schemaDef || typeof schemaDef !== "object") return errors;

  const targetData = data || {};

  for (const [fieldName, fieldSchema] of Object.entries(schemaDef)) {
    const value = targetData[fieldName];
    const fieldErrors = validateField(fieldName, value, fieldSchema);
    errors.push(...fieldErrors);
  }

  return errors;
}

module.exports = {
  validateObject,
  validateField,
  EMAIL_REGEX,
  PHONE_REGEX,
  OTP_REGEX,
  OBJECT_ID_REGEX,
};
