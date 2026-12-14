import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateRecipeStepDto {
  @ApiPropertyOptional({ example: 2, description: 'Thứ tự bước mới' })
  stepNumber?: number;

  @ApiPropertyOptional({
    example: 'Ninh xương ở lửa nhỏ trong 4 tiếng và hớt bọt thường xuyên',
  })
  instruction?: string;

  @ApiPropertyOptional({
    example: 'https://res.cloudinary.com/demo/image/upload/step-updated.jpg',
    nullable: true,
  })
  imageUrl?: string | null;
}
