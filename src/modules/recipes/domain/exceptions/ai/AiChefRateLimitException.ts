export class AiChefRateLimitException extends Error {
  readonly retryAfterSeconds: number;
  readonly quotaLimit: number;

  constructor(params: { retryAfterSeconds: number; quotaLimit: number; lang: 'vi' | 'en' }) {
    const minutes = Math.max(1, Math.ceil(params.retryAfterSeconds / 60));
    const message =
      params.lang === 'vi'
        ? `Bạn đã đạt giới hạn ${params.quotaLimit} câu hỏi / 10 phút. Vui lòng thử lại sau khoảng ${minutes} phút.`
        : `You have reached the limit of ${params.quotaLimit} questions per 10 minutes. Please try again in about ${minutes} minute(s).`;
    super(message);
    this.name = 'AiChefRateLimitException';
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.quotaLimit = params.quotaLimit;
  }
}
