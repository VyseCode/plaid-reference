import { NextResponse } from "next/server";
import { AdapterError } from "@/lib/bank-adapter";
import { handleError } from "@/lib/api";

export function handleAdapterError(error: unknown) {
  if (error instanceof AdapterError) {
    const status =
      error.code === "INSTITUTION_NOT_FOUND"
        ? 404
        : error.code === "TOKEN_INVALID"
          ? 409
          : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
  return handleError(error);
}
