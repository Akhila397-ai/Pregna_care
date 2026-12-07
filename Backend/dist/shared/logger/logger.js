const SENSITIVE_KEYS = new Set([
    'password',
    'token',
    'refreshtoken',
    'accesstoken',
    'resettoken',
    'otphash',
    'secret',
    'authorization',
    'email_pass',
    'aws_secret_access_key',
    'aws_access_key_id',
    'b2_application_key',
    'b2_key_id',
]);
function sanitizeData(data) {
    if (data === null || data === undefined)
        return data;
    if (typeof data !== 'object')
        return data;
    if (data instanceof Error) {
        return {
            name: data.name,
            message: data.message,
            stack: process.env.NODE_ENV !== 'production' ? data.stack : undefined,
        };
    }
    if (Array.isArray(data)) {
        return data.map(sanitizeData);
    }
    const sanitized = {};
    for (const [key, value] of Object.entries(data)) {
        if (SENSITIVE_KEYS.has(key.toLowerCase())) {
            sanitized[key] = '[REDACTED]';
        }
        else if (typeof value === 'object') {
            sanitized[key] = sanitizeData(value);
        }
        else {
            sanitized[key] = value;
        }
    }
    return sanitized;
}
export class Logger {
    formatPrefix(level, contextId) {
        const timestamp = new Date().toISOString();
        const ctx = contextId ? ` [${contextId}]` : '';
        return `[${timestamp}] [${level.toUpperCase()}]${ctx}`;
    }
    debug(message, ...args) {
        if (process.env.NODE_ENV === 'development' || process.env.DEBUG === 'true') {
            console.debug(this.formatPrefix('debug'), message, ...args.map(sanitizeData));
        }
    }
    info(message, ...args) {
        console.info(this.formatPrefix('info'), message, ...args.map(sanitizeData));
    }
    warn(message, ...args) {
        console.warn(this.formatPrefix('warn'), message, ...args.map(sanitizeData));
    }
    error(message, ...args) {
        console.error(this.formatPrefix('error'), message, ...args.map(sanitizeData));
    }
    withContext(contextId) {
        return {
            debug: (msg, ...args) => console.debug(this.formatPrefix('debug', contextId), msg, ...args.map(sanitizeData)),
            info: (msg, ...args) => console.info(this.formatPrefix('info', contextId), msg, ...args.map(sanitizeData)),
            warn: (msg, ...args) => console.warn(this.formatPrefix('warn', contextId), msg, ...args.map(sanitizeData)),
            error: (msg, ...args) => console.error(this.formatPrefix('error', contextId), msg, ...args.map(sanitizeData)),
        };
    }
}
export const logger = new Logger();
//# sourceMappingURL=logger.js.map