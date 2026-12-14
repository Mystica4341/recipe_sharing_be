import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/prisma/PrismaService.js';
import { ITagRepository } from '../../../ports/out/tag/ITagRepository.js';
import { Tag } from '../../../domain/entities/tag/Tag.js';
import type { Tag as PrismaTag } from '../../../../../generated/prisma/client.js';

@Injectable()
export class TagRepository implements ITagRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(tag: Tag): Promise<Tag> {
    const record = await this.prisma.tag.upsert({
      where: { id: tag.id },
      create: {
        id: tag.id,
        name: tag.name,
        slug: tag.slug,
        createdAt: tag.createdAt,
      },
      update: {
        name: tag.name,
        slug: tag.slug,
      },
    });
    return this.toDomain(record);
  }

  async findById(id: string): Promise<Tag | null> {
    const record = await this.prisma.tag.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  async findBySlug(slug: string): Promise<Tag | null> {
    const record = await this.prisma.tag.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
    return record ? this.toDomain(record) : null;
  }

  async findByName(name: string): Promise<Tag | null> {
    const record = await this.prisma.tag.findFirst({
      where: { name: { equals: name.trim(), mode: 'insensitive' } },
    });
    return record ? this.toDomain(record) : null;
  }

  async findAll(): Promise<Tag[]> {
    const records = await this.prisma.tag.findMany({
      orderBy: { name: 'asc' },
    });
    return records.map((record) => this.toDomain(record));
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.prisma.tag.deleteMany({ where: { id } });
    return result.count > 0;
  }

  private toDomain(record: PrismaTag): Tag {
    return new Tag({
      id: record.id,
      name: record.name,
      slug: record.slug,
      createdAt: record.createdAt,
    });
  }
}
