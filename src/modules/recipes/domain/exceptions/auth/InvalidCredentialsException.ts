export class InvalidCredentialsException extends Error {
  constructor(message = 'Invalid email/username or password') {
    super(message);
    this.name = 'InvalidCredentialsException';
  }
}
