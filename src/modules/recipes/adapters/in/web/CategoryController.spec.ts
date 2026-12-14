import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CategoryController } from './CategoryController.js';
import { CategoryService } from '../../../application/CategoryService.js';
import { InMemoryCategoryRepository } from '../../out/persistence/InMemoryCategoryRepository.js';

describe('CategoryController (Inbound Web Adapter)', () => {
  let controller: CategoryController;

  beforeEach(() => {
    const repo = new InMemoryCategoryRepository();
    const service = new CategoryService(repo);
    controller = new CategoryController(service);
  });

  it('should create, list, find by slug/id, update, and delete category', async () => {
    const created = await controller.create({
      name: 'Món Chay',
      description: 'Đồ ăn chay ngon',
    });
    expect(created.slug).toBe('mon-chay');

    expect(await controller.findAll()).toHaveLength(1);
    expect((await controller.findBySlug('mon-chay')).id).toBe(created.id);

    const updated = await controller.update(created.id, { name: 'Món Chay Thanh Đạm' });
    expect(updated.slug).toBe('mon-chay-thanh-dam');

    await controller.delete(created.id);
    expect(await controller.findAll()).toHaveLength(0);
  });

  it('should map domain exceptions to HTTP 400, 404, 409', async () => {
    await expect(controller.create({ name: '   ' })).rejects.toThrow(BadRequestException);

    await controller.create({ name: 'Soup' });
    await expect(controller.create({ name: 'Soup' })).rejects.toThrow(ConflictException);
    await expect(controller.findOne('missing-id')).rejects.toThrow(NotFoundException);
  });
});
