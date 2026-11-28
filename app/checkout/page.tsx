"use client";
import Link from "next/link";
import AddressFields from "@/components/AddressFields";
import {useState, useRef, useEffect, type FormEvent} from "react";
import provinces from "@/lib/vn-addresses.json";
import {useCart} from "@/lib/cart-context";
import {money} from "@/lib/products";
export default function Checkout() {
 const {items,subtotal,ready}=useCart();
 const [different,setDifferent]=useState(false);
 const [draft,setDraft]=useState<{text:string; cart:string}|null>(null);
 const [feedback,setFeedback]=useState("");
 const [error,setError]=useState("");
 const preview=useRef<HTMLTextAreaElement>(null);
 const cartKey=JSON.stringify(items.map(i=>[i.key,i.quantity,i.unitPrice]));
 const currentDraft=draft?.cart===cartKey ? draft : null;
 useEffect(()=>{if(draft && draft.cart===cartKey) preview.current?.focus();},[draft,cartKey]);
 function summarize(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const field=(name:string)=>String(data.get(name)??"").trim();
  const province=provinces.find(p=>p.name===field("city"));
  if(!province || !province.wards.some(w=>w.name===field("ward"))) {setError("Vui lòng chọn tỉnh/thành và phường/xã tương ứng trong danh sách gợi ý."); setDraft(null); return;}
  if(!field("name") || !field("address") || (different && !field("recipient"))) {setError("Vui lòng điền đầy đủ tên và địa chỉ giao hàng."); return;}
  const validPhone=(s:string)=>/^(0[0-9]{9}|\+84[0-9]{9})$/.test(s.replace(/[\s.-]/g,""));
  if(!validPhone(field("phone")) || (different && !validPhone(field("recipientPhone")))) {setError("Vui lòng nhập số điện thoại Việt Nam hợp lệ, ví dụ 0968198021."); return;}
  const text=["YÊU CẦU ĐẶT HÀNG — AFTER BLOOM", "", ...items.map((i,index)=>`${index+1}. ${i.product.name} · ${i.weight} g · ${i.grind}\nSố lượng: ${i.quantity} · Đơn giá: ${money(i.unitPrice)} · Thành tiền: ${money(i.unitPrice*i.quantity)}`), "", `Tổng tiền sản phẩm: ${money(subtotal)}`, "Phí vận chuyển: chờ After Bloom xác nhận", "", `Người đặt: ${field("name")}`, `Điện thoại: ${field("phone")}`, ...(field("email")?[`Email: ${field("email")}`]:[]), `Người nhận: ${different?field("recipient"):field("name")}`, `SĐT người nhận: ${different?field("recipientPhone"):field("phone")}`, `Địa chỉ: ${field("address")}, ${field("ward")}, ${field("city")}`, ...(field("note")?[`Ghi chú: ${field("note")}`]:[]), "", "Nhờ After Bloom xác nhận đơn, phí giao hàng và cách thanh toán. Chưa thanh toán."].join("\n");
  setError(""); setFeedback(""); setDraft({text,cart:cartKey});
 }
 async function copyOrder() {
  if(!currentDraft) return;
  try {await navigator.clipboard.writeText(currentDraft.text);setFeedback("Đã sao chép. Bấm mở Zalo, dán nội dung và nhấn Gửi cho After Bloom.");}
  catch {preview.current?.focus();preview.current?.select();setFeedback("Trình duyệt chưa cho phép sao chép. Nội dung đã được chọn; hãy sao chép thủ công rồi dán vào Zalo.");}
 }

 return <main id="main" className="section commerce-page"><p className="eyebrow">AFTER BLOOM · CHECKOUT</p><h1>Thông tin đặt hàng.</h1><p className="checkout-notice" role="note">Điền thông tin → tổng hợp đơn → sao chép và gửi qua Zalo. After Bloom sẽ xác nhận đơn và phí giao hàng trong cuộc trò chuyện. Website không tự gửi đơn hoặc thu tiền.</p>{!ready ? <p role="status">Đang tải giỏ hàng…</p> : !items.length ? <div className="empty-state"><p>Giỏ hàng đang trống.</p><Link className="button" href="/shop">Tiếp tục mua hàng ↗</Link></div> : <form className="commerce-grid checkout-grid" onSubmit={summarize} onChange={()=>{setDraft(null);setFeedback("");setError("");}} onClickCapture={e=>{if((e.target as HTMLElement).closest(".address-select")){setDraft(null);setFeedback("");}}}><div><section className="checkout-block"><h2>Thông tin liên hệ</h2><p>Tiếp tục với tư cách khách.</p><div className="checkout-fields"><label>Họ và tên *<input name="name" autoComplete="name" required placeholder="Nhập họ và tên"/></label><label>Số điện thoại *<input name="phone" type="tel" autoComplete="tel" required placeholder="Nhập số điện thoại"/></label><label className="field-wide">Email<input name="email" type="email" autoComplete="email" placeholder="Địa chỉ email (không bắt buộc)"/></label></div></section><section className="checkout-block"><h2>Thông tin giao hàng</h2><label className="checkbox-label"><input type="checkbox" checked={different} onChange={e=>setDifferent(e.target.checked)}/>Giao cho người nhận khác</label><div className="checkout-fields">{different && <><label>Họ tên người nhận *<input name="recipient" autoComplete="shipping name" required/></label><label>Số điện thoại người nhận *<input name="recipientPhone" type="tel" autoComplete="shipping tel" required/></label></>}<label className="field-wide">Địa chỉ *<input name="address" autoComplete="shipping street-address" required placeholder="Số nhà, tên đường, tòa nhà…"/></label><AddressFields /><label className="field-wide">Ghi chú<textarea name="note" rows={3} placeholder="Ghi chú giao hàng hoặc yêu cầu về cách xay"/></label></div></section><Link className="text-link" href="/cart">← Chỉnh sửa giỏ hàng</Link></div><aside className="order-summary"><h2>Chi tiết đơn hàng</h2>{items.map(i=><div className="checkout-line" key={i.key}><span><strong>{i.product.name} × {i.quantity}</strong><small>{i.weight} g · {i.grind}</small></span><span>{money(i.unitPrice*i.quantity)}</span></div>)}<div><span>Tạm tính</span><strong>{money(subtotal)}</strong></div><div><span>Giảm giá</span><span>{money(0)}</span></div><div><span>Phí vận chuyển</span><span>Sẽ xác nhận</span></div><div className="summary-total"><strong>Tổng tiền sản phẩm</strong><strong>{money(subtotal)}</strong></div><p className="small-note">Chưa bao gồm phí vận chuyển. Kiểm tra nội dung đơn ở bước tiếp theo, sau đó sao chép và gửi cho After Bloom qua Zalo.</p><button className="button" type="submit">Tổng hợp đơn hàng ↗</button>{error && <p role="alert" className="order-error">{error}</p>}<Link className="text-link" href="/shop">Tiếp tục mua hàng ↗</Link></aside>{currentDraft && <section className="order-draft" aria-labelledby="order-draft-title"><h2 id="order-draft-title">Kiểm tra và gửi đơn qua Zalo</h2><p>Đơn chưa được gửi. Sao chép nội dung dưới đây, mở Zalo và dán vào cuộc trò chuyện với After Bloom (0968198021), rồi nhấn Gửi.</p><label htmlFor="order-message">Nội dung đơn hàng</label><textarea ref={preview} id="order-message" value={currentDraft.text} readOnly rows={16}/><div className="order-draft-actions"><button type="button" className="button" onClick={copyOrder}>1. Sao chép đơn hàng</button><a className="button" href="https://zalo.me/0968198021" target="_blank" rel="noopener noreferrer">2. Mở Zalo để dán và gửi ↗</a></div><p role="status" aria-live="polite">{feedback}</p><p className="small-note">Giỏ hàng được giữ lại. Thông tin liên hệ chỉ dùng để tạo nội dung tại đây, không được website lưu hoặc tự gửi đi.</p></section>}</form>}</main>;
}
