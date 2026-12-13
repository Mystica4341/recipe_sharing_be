export class ReviewAccessDeniedException extends Error {
  constructor(reviewId: string, userId: string) {
    super(`User '${userId}' does not have permission to modify review '${reviewId}'.`);
    this.name = 'ReviewAccessDeniedException';
  }
}
