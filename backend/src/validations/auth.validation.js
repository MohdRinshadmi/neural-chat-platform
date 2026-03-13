import Joi from 'joi';

// ─── Shared Rules ─────────────────────────────────────────────────────────────

const emailRule = Joi.string().email().required();
const passwordRule = Joi.string().min(8).max(128).required();

// ─── Schemas ──────────────────────────────────────────────────────────────────

export const registerSchema = Joi.object({
    username: Joi.string().alphanum().min(3).max(30).required().messages({
        'string.alphanum': 'Username must only contain alphanumeric characters',
        'string.min': 'Username must be at least 3 characters',
        'string.max': 'Username cannot exceed 30 characters',
        'any.required': 'Username is required',
    }),
    email: emailRule,
    password: passwordRule,
}).options({ abortEarly: false });

export const loginSchema = Joi.object({
    email: emailRule,
    password: Joi.string().required(),
}).options({ abortEarly: false });

export const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().required().messages({
        'any.required': 'Refresh token is required',
    }),
}).options({ abortEarly: false });

export const validate = (schema) => (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (!error) return next();

    const errors = error.details.map(({ message }) => message);
    return res.status(422).json({ success: false, message: 'Validation failed', errors });
};
