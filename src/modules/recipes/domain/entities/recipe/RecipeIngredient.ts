import { InvalidRecipeDataException } from '../../exceptions/recipe/InvalidRecipeDataException.js';

export interface RecipeIngredientProperties {
  id?: string;
  recipeId?: string;
  name: string;
  amount: number;
  unit: string;
}

export class RecipeIngredient {
  private readonly _id: string;
  private readonly _recipeId: string | null;
  private _name: string;
  private _amount: number;
  private _unit: string;

  constructor(props: RecipeIngredientProperties) {
    this.validate(props);
    this._id = props.id ?? crypto.randomUUID();
    this._recipeId = props.recipeId?.trim() ? props.recipeId.trim() : null;
    this._name = props.name.trim();
    this._amount = props.amount;
    this._unit = props.unit.trim();
  }

  private validate(props: RecipeIngredientProperties): void {
    if (!props.name || props.name.trim().length === 0) {
      throw new InvalidRecipeDataException('Ingredient name cannot be empty');
    }
    if (typeof props.amount !== 'number' || Number.isNaN(props.amount) || props.amount < 0) {
      throw new InvalidRecipeDataException('Ingredient amount must be a non-negative number');
    }
    if (!props.unit || props.unit.trim().length === 0) {
      throw new InvalidRecipeDataException('Ingredient unit cannot be empty');
    }
  }

  get id(): string {
    return this._id;
  }

  get recipeId(): string | null {
    return this._recipeId;
  }

  get name(): string {
    return this._name;
  }

  get amount(): number {
    return this._amount;
  }

  get unit(): string {
    return this._unit;
  }

  update(params: { name?: string; amount?: number; unit?: string }): void {
    if (params.name !== undefined) {
      if (params.name.trim().length === 0) {
        throw new InvalidRecipeDataException('Ingredient name cannot be empty');
      }
      this._name = params.name.trim();
    }
    if (params.amount !== undefined) {
      if (typeof params.amount !== 'number' || Number.isNaN(params.amount) || params.amount < 0) {
        throw new InvalidRecipeDataException('Ingredient amount must be a non-negative number');
      }
      this._amount = params.amount;
    }
    if (params.unit !== undefined) {
      if (params.unit.trim().length === 0) {
        throw new InvalidRecipeDataException('Ingredient unit cannot be empty');
      }
      this._unit = params.unit.trim();
    }
  }
}
