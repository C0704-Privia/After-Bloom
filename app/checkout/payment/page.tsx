"use client";
import Link from "next/link";
import {useRef,useState} from "react";
import {useCheckoutDraft} from "@/lib/checkout-draft";
import {useCart} from "@/lib/cart-context";
export default function PaymentGuide() {
 const {draft}=useCheckoutDraft();
 const {items,ready}=useCart();
 const [feedback,setFeedback]=useState("");
 const preview=useRef<HTMLTextAreaElement>(null);
 const cartKey=JSON.stringify(items.map(i=>[i.key,i.quantity,i.unitPrice]));
 const currentDraft=draft?.cart===cartKey && items.length ? draft : null;
 async function copyOrder() {
  if(!currentDraft) return;
  try {await navigator.clipboard.writeText(currentDraft.text);setFeedback("Đã sao chép. Tiếp tục bước 2: mở Zalo, dán nội dung và nhấn Gửi.");}
  catch {preview.current?.focus();preview.current?.select();setFeedback("Hãy sao chép thủ công phần nội dung đã chọn, sau đó mở Zalo để dán và gửi.");}
 }
 return <main id="main" className="section commerce-page payment-guide"><p className="eyebrow">AFTER BLOOM · BƯỚC TIẾP THEO</p><h1>Hướng dẫn thanh toán.</h1>{!ready ? <p role="status">Đang tải đơn hàng…</p> : !currentDraft ? <div className="empty-state"><p>Chưa có nội dung đơn hoặc giỏ hàng đã thay đổi. Vui lòng điền thông tin và bấm Đặt Hàng để tiếp tục.</p><Link className="button" href="/checkout">Quay lại thông tin đặt hàng ↗</Link></div> : <><p className="checkout-notice">Đơn chưa được gửi và chưa thanh toán. Hoàn tất hai bước dưới đây; After Bloom sẽ xác nhận đơn, phí giao hàng và hướng dẫn thanh toán qua Zalo.</p><section className="order-draft" aria-label="Gửi đơn qua Zalo"><div className="payment-steps"><div className="payment-step"><p className="eyebrow">BƯỚC 1</p><h2>Sao chép đơn hàng</h2><p>Sao chép toàn bộ sản phẩm và thông tin giao hàng của bạn.</p><button type="button" className="button" onClick={copyOrder}>Sao chép đơn hàng</button></div><span className="payment-step-arrow" aria-hidden="true">→</span><div className="payment-step"><p className="eyebrow">BƯỚC 2</p><h2>Mở Zalo để dán và gửi</h2><p>Dán nội dung vào cuộc trò chuyện với After Bloom (0968198021), rồi nhấn Gửi.</p><a className="button" href="https://zalo.me/0968198021" target="_blank" rel="noopener noreferrer">Mở Zalo để dán và gửi ↗</a></div></div><p role="status" aria-live="polite">{feedback}</p><label htmlFor="order-message">Nội dung đơn hàng</label><textarea ref={preview} id="order-message" value={currentDraft.text} readOnly rows={14}/><p className="small-note">Giỏ hàng được giữ lại. Nội dung đơn chỉ giữ tạm trong phiên trang này, không tự gửi đi. Nếu tải lại trang, bạn cần nhập lại thông tin đặt hàng.</p><Link className="text-link" href="/checkout">← Quay lại thông tin đặt hàng</Link></section></>}</main>;
}
