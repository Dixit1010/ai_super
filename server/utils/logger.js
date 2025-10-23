const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Simple logger implementation
class Logger {
  constructor() {
    this.logFile = path.join(logsDir, 'app.log');
  }

  _formatMessage(level, message, meta = null) {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}\n`;
  }

  _writeToFile(message) {
    fs.appendFileSync(this.logFile, message);
  }

  info(message, meta = null) {
    const formattedMessage = this._formatMessage('info', message, meta);
    console.log(formattedMessage.trim());
    this._writeToFile(formattedMessage);
  }

  error(message, meta = null) {
    const formattedMessage = this._formatMessage('error', message, meta);
    console.error(formattedMessage.trim());
    this._writeToFile(formattedMessage);
  }

  warn(message, meta = null) {
    const formattedMessage = this._formatMessage('warn', message, meta);
    console.warn(formattedMessage.trim());
    this._writeToFile(formattedMessage);
  }

  debug(message, meta = null) {
    if (process.env.NODE_ENV === 'development') {
      const formattedMessage = this._formatMessage('debug', message, meta);
      console.log(formattedMessage.trim());
      this._writeToFile(formattedMessage);
    }
  }
}

module.exports = new Logger();
