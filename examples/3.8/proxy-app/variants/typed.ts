// file: examples/3.8/proxy-app/variants/typed.ts
import { NextResponse } from "next/server";
import type { NextProxy } from "next/server";

export const proxy: NextProxy = () => NextResponse.next();
