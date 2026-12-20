import { InvalidRecipeDataException } from '../../exceptions/recipe/InvalidRecipeDataException.js';

export interface RecipeStepProperties {
  id?: string;
  recipeId?: string;
  stepNumber: number;
  stepLabel?: string | null;
  instruction: string;
  imageUrl?: string | null;
}

export class RecipeStep {
  private readonly _id: string;
  private readonly _recipeId: string | null;
  private _stepNumber: number;
  private _stepLabel: string | null;
  private _instruction: string;
  private _imageUrl: string | null;

  constructor(props: RecipeStepProperties) {
    this.validate(props);
    this._id = props.id ?? crypto.randomUUID();
    this._recipeId = props.recipeId?.trim() ? props.recipeId.trim() : null;
    this._stepNumber = props.stepNumber;
    this._stepLabel = props.stepLabel?.trim() ? props.stepLabel.trim() : null;
    this._instruction = props.instruction.trim();
    this._imageUrl = props.imageUrl ? props.imageUrl.trim() : null;
  }

  private validate(props: RecipeStepProperties): void {
    if (!Number.isInteger(props.stepNumber) || props.stepNumber <= 0) {
      throw new InvalidRecipeDataException('Step number must be a positive integer');
    }
    if (!props.instruction || props.instruction.trim().length === 0) {
      throw new InvalidRecipeDataException('Step instruction cannot be empty');
    }
  }

  get id(): string {
    return this._id;
  }

  get recipeId(): string | null {
    return this._recipeId;
  }

  get stepNumber(): number {
    return this._stepNumber;
  }

  get stepLabel(): string | null {
    return this._stepLabel;
  }

  get instruction(): string {
    return this._instruction;
  }

  get imageUrl(): string | null {
    return this._imageUrl;
  }

  update(params: {
    stepNumber?: number;
    stepLabel?: string | null;
    instruction?: string;
    imageUrl?: string | null;
  }): void {
    if (params.stepNumber !== undefined) {
      if (!Number.isInteger(params.stepNumber) || params.stepNumber <= 0) {
        throw new InvalidRecipeDataException('Step number must be a positive integer');
      }
      this._stepNumber = params.stepNumber;
    }
    if (params.stepLabel !== undefined) {
      this._stepLabel = params.stepLabel?.trim() ? params.stepLabel.trim() : null;
    }
    if (params.instruction !== undefined) {
      if (params.instruction.trim().length === 0) {
        throw new InvalidRecipeDataException('Step instruction cannot be empty');
      }
      this._instruction = params.instruction.trim();
    }
    if (params.imageUrl !== undefined) {
      this._imageUrl = params.imageUrl ? params.imageUrl.trim() : null;
    }
  }
}
