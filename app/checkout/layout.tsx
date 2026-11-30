import { CheckoutDraftProvider } from "@/lib/checkout-draft";
export default function CheckoutLayout({children}: {children: React.ReactNode}) {
 return <CheckoutDraftProvider>{children}</CheckoutDraftProvider>;
}
