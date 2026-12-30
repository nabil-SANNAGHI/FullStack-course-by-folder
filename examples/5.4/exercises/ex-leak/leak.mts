// file: examples/5.4/exercises/ex-leak/leak.mts
// Exercise: a leaked field, two fixes, and a class DTO twin (Sections 5.4.8, 5.4.10).
import { Body, Controller, Get, Post, SerializeOptions,
  StandardSchemaSerializerInterceptor, StandardSchemaValidationPipe, UseInterceptors,
  ValidationPipe } from "@nestjs/common";
import { IsString, Length } from "class-validator";
import * as z from "zod";

export interface StoredUser { id: string; name: string; passwordHash: string }
const stored: StoredUser = { id: "u1", name: "Ana", passwordHash: "x9f-not-real" };
const publicUser = z.object({ id: z.string(), name: z.string() });

// Given: it leaks.
@Controller("leaky")
export class Leaky {
  @Get("me") me(): StoredUser {
    return stored;
  }
}

// 1. GET /mapped/me answers {"id":"u1","name":"Ana"} by mapping the fields by hand.
@Controller("mapped")
export class Mapped {
  @Get("me") me(): StoredUser {
    return stored;
  }
}

// 2. GET /serialized/me answers the same with StandardSchemaSerializerInterceptor.
@Controller("serialized")
export class Serialized {
  @Get("me") me(): StoredUser {
    return stored;
  }
}

// 3. POST /schema/signup validates {"name": 1 to 40 characters} with a schema and a
//    pipe. Both signup routes answer {"created":true,"keys":[the keys received]}.
const signup = z.object({ name: z.string().min(1).max(40) });
void signup;
void publicUser;
void StandardSchemaValidationPipe;
void UseInterceptors;
void SerializeOptions;
void StandardSchemaSerializerInterceptor;
@Controller("schema")
export class SchemaSignup {
  @Post("signup") signup(@Body() _body: unknown): unknown {
    return { created: false, keys: [] };
  }
}

export class SignupDto {
  @IsString() @Length(1, 40) name!: string;
}

// 4. POST /class/signup: the same answer from SignupDto and a ValidationPipe with
//    whitelist and transform.
@Controller("class")
export class ClassSignup {
  @Post("signup") signup(@Body() _body: unknown): unknown {
    void ValidationPipe;
    return { created: false, keys: [] };
  }
}

// Given: a class pipe without whitelist.
@Controller("loose")
export class LooseSignup {
  @Post("signup")
  signup(@Body(new ValidationPipe({ transform: true })) body: SignupDto): unknown {
    return { created: true, keys: Object.keys(body) };
  }
}

// 5. Predict, without running: the keys each signup receives for {"name":"Bo","role":
//    "admin"}.
export const extraKey: Record<"schema" | "whitelisted" | "loose", string[]> = {
  schema: [], whitelisted: [], loose: [],
};
