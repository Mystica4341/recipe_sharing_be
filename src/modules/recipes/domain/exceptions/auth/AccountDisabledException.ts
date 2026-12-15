export class AccountDisabledException extends Error {
  constructor(message = 'This account is banned or disabled') {
    super(message);
    this.name = 'AccountDisabledException';
  }
}
