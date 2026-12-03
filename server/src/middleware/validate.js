// Parse req.body with a zod schema. Invalid input throws a ZodError,
// which the error handler turns into a 400 response.
export const validateBody = (schema) => (req, res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};
