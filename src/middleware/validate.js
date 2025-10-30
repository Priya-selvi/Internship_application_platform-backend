// Validation middleware
const { validationResult } = require('express-validator');
module.exports = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    const msg = `${first.param}: ${first.msg}`;
    const err = new Error(msg); err.statusCode = 422; throw err;
  }
  next();
};
