const authService = require('../services/auth.service');
const { validateRegister, validateLogin } = require('../validators/auth.validator');

async function register(req, res) {
  const input = validateRegister(req.body);
  const result = await authService.register(input);
  res.status(201).json(result);
}

async function login(req, res) {
  const input = validateLogin(req.body);
  const result = await authService.login(input);
  res.status(200).json(result);
}

async function me(req, res) {
  const result = await authService.getMe(req.userId);
  res.status(200).json(result);
}

module.exports = {
  register,
  login,
  me,
};

