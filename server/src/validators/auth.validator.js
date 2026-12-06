const { z } = require('zod');
const validate = require('./validate');

const registerSchema = z.object({
  name: z.string({ error: 'Name is required.' }).trim().min(1, 'Name is required.'),
  email: z
    .string({ error: 'Please enter a valid email.' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email.'),
  password: z
    .string({ error: 'Password must be at least 8 characters.' })
    .min(8, 'Password must be at least 8 characters.'),
});

const loginSchema = z.object({
  email: z
    .string({ error: 'Please enter a valid email.' })
    .trim()
    .toLowerCase()
    .email('Please enter a valid email.'),
  password: z
    .string({ error: 'Password is required.' })
    .min(1, 'Password is required.'),
});

function validateRegister(data) {
  return validate(registerSchema, data);
}

function validateLogin(data) {
  return validate(loginSchema, data);
}

module.exports = {
  validateRegister,
  validateLogin,
};

