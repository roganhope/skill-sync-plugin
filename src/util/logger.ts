import chalk from 'chalk';

/**
 * Minimal structured logger wrapping chalk + console.log.
 * Exported as a singleton — import `logger` directly rather than instantiating.
 */
export interface Logger {
  /** Print a plain message to stdout. */
  log(msg: string): void;
  /** Print a green success message to stdout. */
  success(msg: string): void;
  /** Print a yellow warning message to stdout. */
  warn(msg: string): void;
  /** Print a red error message to stdout. */
  error(msg: string): void;
  /** Print a cyan informational message to stdout. */
  info(msg: string): void;
}

const logger: Logger = {
  log(msg: string): void {
    console.log(msg);
  },

  success(msg: string): void {
    console.log(chalk.green(msg));
  },

  warn(msg: string): void {
    console.log(chalk.yellow(msg));
  },

  error(msg: string): void {
    console.log(chalk.red(msg));
  },

  info(msg: string): void {
    console.log(chalk.cyan(msg));
  },
};

export { logger };
