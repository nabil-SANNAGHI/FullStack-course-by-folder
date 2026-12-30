// file: examples/5.4/thing-dto.mts
import { IsInt, IsString, Min } from "class-validator";

export class ThingDto {
  @IsString() name!: string;
  @IsInt() @Min(1) qty!: number;
}
