import { ApiProperty } from '@nestjs/swagger';

export class ReorderRecipeStepsDto {
  @ApiProperty({
    type: [String],
    example: ['step-id-2', 'step-id-1', 'step-id-3'],
    description: 'Danh sách đầy đủ ID các bước nấu theo thứ tự mới (1..N)',
  })
  stepIds!: string[];
}
