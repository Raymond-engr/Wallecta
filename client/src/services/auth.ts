import { api } from "./api";
import type { LoginPayload, SignupPayload } from "@/lib/validations/auth";

// TODO: align the endpoint and response shape with /server once it exists.
export async function login(payload: LoginPayload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

// TODO: align the endpoint and response shape with /server once it exists.
export async function signup(payload: SignupPayload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}
