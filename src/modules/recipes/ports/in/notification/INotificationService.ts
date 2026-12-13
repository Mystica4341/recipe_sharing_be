import { ISendNotificationUseCase } from './ISendNotificationUseCase.js';
import { IGetNotificationUseCase } from './IGetNotificationUseCase.js';
import { IManageNotificationUseCase } from './IManageNotificationUseCase.js';

export const NOTIFICATION_SERVICE_PORT = Symbol('NOTIFICATION_SERVICE_PORT');

export interface INotificationService
  extends
    ISendNotificationUseCase,
    IGetNotificationUseCase,
    IManageNotificationUseCase {}
