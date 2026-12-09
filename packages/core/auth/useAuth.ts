import { useSelector } from "react-redux";
import type { AuthState } from "./authSlice";

/** Works in any app: only needs `state.auth`, which core's StoreProvider always wires. */
export function useAuth(): AuthState {
  return useSelector((state: { auth: AuthState }) => state.auth);
}
