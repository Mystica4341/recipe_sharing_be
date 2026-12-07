import { InvalidRecipeDataException } from '../../exceptions/recipe/invalid-recipe-data.exception.js';

export interface RecipeIngredientProperties {
  id?: string;
  name: string;
  amount: number;
  unit: string;
}

export class RecipeIngredient {
  private readonly _id: string;
  private _name: string;
  private _amount: number;
  private _unit: string;

  constructor(props: RecipeIngredientProperties) {
    this.validate(props);
    this._id = props.id ?? crypto.randomUUID();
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

  get name(): string {
    return this._name;
  }

  get amount(): number {
    return this._amount;
  }

  get unit(): string {
    return this._unit;
  }
}
