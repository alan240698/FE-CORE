import { ticketReducer } from "./ticketSlice";

/** This module's reducers - the ONE object passed to `<StoreProvider extraReducers>` and
 * used to type the store (hooks.ts), so the two can't drift. */
export const IT_TICKET_REDUCERS = { ticket: ticketReducer };
