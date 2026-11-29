import { registerDecorator, type ValidationArguments, type ValidationOptions } from 'class-validator';
import { pixelDataError } from '../pixel-data';

interface GridFields {
  width?: unknown;
  height?: unknown;
  palette?: unknown;
}

/** Returns the grid error for the sibling fields, or a message when they are not usable yet. */
function gridCheck(value: unknown, dto: GridFields): string | null {
  if (typeof value !== 'string') return 'pixels must be a string';
  if (typeof dto.width !== 'number' || typeof dto.height !== 'number' || !Array.isArray(dto.palette)) {
    return 'pixels can only be checked once width, height and palette are valid';
  }
  return pixelDataError(value, dto.width, dto.height, dto.palette.length);
}

/**
 * Checks `pixels` against the sibling `width`, `height` and `palette` fields of the same DTO.
 */
export function IsPixelDataForGrid(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isPixelDataForGrid',
      target: target.constructor,
      propertyName: String(propertyName),
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments): boolean {
          return gridCheck(value, args.object as GridFields) === null;
        },
        defaultMessage(args: ValidationArguments): string {
          return gridCheck(args.value, args.object as GridFields) ?? 'pixels are invalid';
        },
      },
    });
  };
}
