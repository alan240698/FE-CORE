import { useDispatch, useSelector } from "react-redux";
import type { InferRootState, AppDispatch } from "@archetype/core";
import type { IT_TICKET_REDUCERS } from "./reducers";

export type RootState = InferRootState<typeof IT_TICKET_REDUCERS>;
export type { AppDispatch };

// react-redux 9.1's built-in typed hooks.
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
