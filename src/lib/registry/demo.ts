import { cookies } from "next/headers";
import { parseId } from "./input";

export const demoCookie = "registry-demo";

export async function demoView() {
  const value = (await cookies()).get(demoCookie)?.value;
  return {
    staff: value === undefined || value === "staff",
    studentId: parseId(value),
  };
}
