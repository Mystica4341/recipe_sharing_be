import { InvalidRecipeDataException } from '../../exceptions/recipe/invalid-recipe-data.exception.js';

export interface RecipeStepProperties {
  id?: string;
  stepNumber: number;
  instruction: string;
  imageUrl?: string | null;
}

export class RecipeStep {
  private readonly _id: string;
  private _stepNumber: number;
  private _instruction: string;
  private _imageUrl: string | null;

  constructor(props: RecipeStepProperties) {
    this.validate(props);
    this._id = props.id ?? crypto.randomUUID();
    this._stepNumber = props.stepNumber;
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

  get stepNumber(): number {
    return this._stepNumber;
  }

  get instruction(): string {
    return this._instruction;
  }

  get imageUrl(): string | null {
    return this._imageUrl;
  }
}
