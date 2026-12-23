export class InvalidAiChatRequestException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidAiChatRequestException';
  }
}
