export class AiChefProviderException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiChefProviderException';
  }
}
