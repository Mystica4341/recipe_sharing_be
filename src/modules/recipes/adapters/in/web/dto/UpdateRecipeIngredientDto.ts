import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateRecipeIngredientDto {
  @ApiPropertyOptional({ example: 'Thịt bò nạm', description: 'Tên nguyên liệu mới' })
  name?: string;

  @ApiPropertyOptional({ example: 400, description: 'Định lượng mới' })
  amount?: number;

  @ApiPropertyOptional({ example: 'g', description: 'Đơn vị đo lường mới' })
  unit?: string;
}
