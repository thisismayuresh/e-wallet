import Joi from 'joi';

export function validateEnvironment(
  environment: Record<string, unknown>,
): Record<string, unknown> {
  const schema = Joi.object({
    NODE_ENV: Joi.string()
      .valid('development', 'test', 'production')
      .default('development'),
    PORT: Joi.number().integer().min(1).max(65535).default(3000),

    DATABASE_HOST: Joi.string().required(),
    DATABASE_PORT: Joi.number().integer().default(5432),
    DATABASE_NAME: Joi.string().required(),
    DATABASE_USER: Joi.string().required(),
    DATABASE_PASSWORD: Joi.string().allow('').required(),
    DATABASE_MIGRATIONS_RUN: Joi.boolean().default(true),
    DATABASE_SSL: Joi.boolean().default(false),

    JWT_SECRET: Joi.string().min(32).required().messages({
      'string.min': 'JWT_SECRET must be at least 32 characters long.',
    }),
    JWT_EXPIRES_IN_SECONDS: Joi.number().integer().positive().default(86400),

    REDIS_HOST: Joi.string().default('localhost'),
    REDIS_PORT: Joi.number().integer().min(1).max(65535).default(6379),
    REDIS_PASSWORD: Joi.string().allow('').optional(),
    REDIS_DB: Joi.number().integer().min(0).default(0),

    CORS_ORIGIN: Joi.string().default('http://localhost:5173'),

    DAILY_TRANSACTION_LIMIT_USD: Joi.number().positive().default(10000),
    HIGH_VALUE_THRESHOLD_USD: Joi.number().positive().default(2500),
    VELOCITY_WINDOW_MINUTES: Joi.number().integer().positive().default(10),
    VELOCITY_MAX_OUTGOING_TRANSACTIONS: Joi.number()
      .integer()
      .positive()
      .default(5),
    HIGH_VALUE_VELOCITY_COUNT: Joi.number().integer().positive().default(3),
  });

  const validationResult = schema.validate(environment, {
    abortEarly: false,
    allowUnknown: true,
    convert: true,
  });

  if (validationResult.error) {
    throw new Error(
      `Environment validation failed: ${validationResult.error.message}`,
    );
  }

  return validationResult.value as Record<string, unknown>;
}
