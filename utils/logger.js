const winston = require("winston");
const dayjs = require("dayjs");
const fs = require("fs-extra");
const path = require("path");

const isServerless = Boolean(
  process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME
);

const loggerCache = new Map();

function getLogDirectory(pageName) {
  const currentYear = dayjs().format("YYYY");
  const currentMonth = dayjs().format("MM");
  const currentDate = dayjs().format("DD");

  const logDir = path.join(
    __dirname,
    "..",
    "logs",
    pageName,
    currentYear,
    currentMonth,
    currentDate
  );

  fs.ensureDirSync(logDir);
  return logDir;
}

const customLogFormat = winston.format.printf(({ timestamp, message }) => {
  return JSON.stringify({
    timestamp: timestamp,
    level: message.level,
    ApiMethodName: message.ApiMessage,
    code: message.code,
    numberOfRecords: message.numberOfRecords,
    data: message.data || {},
  });
});

function createPageLogger(pageName) {
  const dateKey = dayjs().format("YYYY-MM-DD");
  const cacheKey = isServerless ? pageName : `${pageName}:${dateKey}`;

  if (loggerCache.has(cacheKey)) {
    return loggerCache.get(cacheKey);
  }

  const transports = [
    new winston.transports.Console({
      level: "info",
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ];

  // File logging only in non-serverless environments with a writable filesystem
  if (!isServerless) {
    try {
      const logDirectory = getLogDirectory(pageName);
      transports.unshift(
        new winston.transports.File({
          filename: path.join(logDirectory, `${pageName}.log`),
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
            customLogFormat
          ),
        })
      );
    } catch (err) {
      console.warn("File logger disabled (filesystem not writable):", err.message);
    }
  }

  const logger = winston.createLogger({
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json(),
      customLogFormat
    ),
    transports,
  });

  loggerCache.set(cacheKey, logger);
  return logger;
}

const safeLog = (pageName, levelMethod, logData) => {
  try {
    const logger = createPageLogger(pageName);
    logger[levelMethod](logData);
  } catch (err) {
    console[levelMethod === "error" ? "error" : "log"](JSON.stringify(logData));
  }
};

const logSuccessResponse = (pageName, method, response) => {
  safeLog(pageName, "info", {
    level: "SuccessResponse",
    ApiMessage: method,
    code: 200,
    numberOfRecords:
      response?.data?.numberOfRecords ||
      (Array.isArray(response?.data) ? response.data.length : 1),
    data: response?.data || response || {},
  });
};

const logErrorResponse = (pageName, method, res) => {
  safeLog(pageName, "error", {
    level: "ErrorResponse",
    ApiMessage: method,
    code: res?.error?.errorCode || res?.statusCode || 500,
    data:
      res?.response?.data !== null && res?.response?.data !== undefined
        ? res.response.data
        : res?.message !== null && res?.message !== undefined
        ? res.message
        : res?.data !== null && res?.data !== undefined
        ? res.data
        : res !== null && res !== undefined
        ? res
        : res?.error !== null && res?.error !== undefined
        ? res.error
        : {},
  });
};

const logRequest = (pageName, method, res) => {
  safeLog(pageName, "info", {
    level: "RequestResponse",
    ApiMessage: method,
    data: res || {},
  });
};

const logwarningResponse = (pageName, method, res) => {
  safeLog(pageName, "warn", {
    level: "WarningResponse",
    ApiMessage: method,
    data: res?.data || res || {},
  });
};

module.exports = {
  logSuccessResponse,
  logErrorResponse,
  logRequest,
  logwarningResponse,
};
