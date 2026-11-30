"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
type Draft = { text: string; cart: string } | null;
const Context = createContext<{draft: Draft; setDraft: (draft: Draft) => void} | null>(null);
export function CheckoutDraftProvider({children}: {children: ReactNode}) {
 const [draft,setDraft] = useState<Draft>(null);
 return <Context.Provider value={{draft,setDraft}}>{children}</Context.Provider>;
}
export function useCheckoutDraft() {
 const value=useContext(Context);
 if(!value) throw new Error("CheckoutDraftProvider is required");
 return value;
}
