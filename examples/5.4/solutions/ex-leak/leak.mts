// file: examples/5.4/solutions/ex-leak/leak.mts
// Solution of examples/5.4/exercises/ex-leak/leak.mts.
import { Body, Controller, Get, Post, SerializeOptions,
  StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe, UseInterceptors,
  ValidationPipe } from "@nestjs/common";
import { IsString, Length } from "class-validator";
import * as z from "zod";

export interface StoredUser { id: string; name: string; passwordHash: string }
const stored: StoredUser = { id: "u1", name: "Ana", passwordHash: "x9f-not-real" };
const publicUser = z.object({ id: z.string(), name: z.string() });

@Controller("leaky")
export class Leaky {
  @Get("me") me(): StoredUser {
    return stored;
  }
}

@Controller("mapped")
export class Mapped {
  @Get("me") me(): { id: string; name: string } {
    return { id: stored.id, name: stored.name };
  }
}

@Controller("serialized")
@UseInterceptors(StandardSchemaSerializerInterceptor)
export class Serialized {
  @Get("me") @SerializeOptions({ schema: publicUser })
  me(): StoredUser {
    return stored;
  }
}

const signup = z.object({ name: z.string().min(1).max(40) });

@Controller("schema")
export class SchemaSignup {
  @Post("signup")
  signup(@Body({ schema: signup, pipes: [StandardSchemaValidationPipe] })
    body: { name: string }): unknown {
    return { created: true, keys: Object.keys(body) };
  }
}

export class SignupDto {
  @IsString() @Length(1, 40) name!: string;
}

@Controller("class")
export class ClassSignup {
  @Post("signup")
  signup(@Body(new ValidationPipe({ whitelist: true, transform: true })) body: SignupDto):
  unknown {
    return { created: true, keys: Object.keys(body) };
  }
}

@Controller("loose")
export class LooseSignup {
  @Post("signup")
  signup(@Body(new ValidationPipe({ transform: true })) body: SignupDto): unknown {
    return { created: true, keys: Object.keys(body) };
  }
}

export const extraKey: Record<"schema" | "whitelisted" | "loose", string[]> = {
  schema: ["name"], whitelisted: ["name"], loose: ["name", "role"],
};
