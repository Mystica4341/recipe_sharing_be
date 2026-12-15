import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '../../../ports/out/auth/IPasswordHasher.js';

const SALT_ROUNDS = 10;

@Injectable()
export class BcryptPasswordHasher implements IPasswordHasher {
  async hash(plainText: string): Promise<string> {
    return await bcrypt.hash(plainText, SALT_ROUNDS);
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    if (!plainText || !hash) {
      return false;
    }
    return await bcrypt.compare(plainText, hash);
  }
}
