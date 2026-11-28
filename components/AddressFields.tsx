"use client";
import { useId, useState } from "react";
import provinces from "@/lib/vn-addresses.json";

type Option = { code: number; name: string };
const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
function SearchSelect({ label, name, options, value, onChange, disabled = false }: { label: string; name: string; options: Option[]; value: string; onChange: (value: string) => void; disabled?: boolean }) {
 const id = useId();
 const [open, setOpen] = useState(false);
 const [active, setActive] = useState(-1);
 const matches = options.filter(o => normalize(o.name).includes(normalize(value))).sort((a,b) => a.name.localeCompare(b.name,"vi"));
 const choose = (o: Option) => { onChange(o.name); setOpen(false); setActive(-1); };
 return <div className="address-select" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
  <label htmlFor={id}>{label} *</label>
  <input id={id} name={name} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-list`} aria-activedescendant={open && active >= 0 && matches[active] ? `${id}-${matches[active].code}` : undefined} autoComplete="off" value={value} disabled={disabled} required placeholder={disabled ? "Chọn tỉnh / thành phố trước" : `Gõ để tìm ${label.toLowerCase()}`} onFocus={() => setOpen(true)} onChange={e => { onChange(e.target.value); setOpen(true); setActive(-1); }} onKeyDown={e => {
   if (e.key === "Escape") { setOpen(false); setActive(-1); }
   if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive(i => Math.max(0, Math.min(matches.length-1, i + (e.key === "ArrowDown" ? 1 : -1)))); }
   if (e.key === "Enter" && open) { e.preventDefault(); if (matches[active >= 0 ? active : 0]) choose(matches[active >= 0 ? active : 0]); }
  }}/>
  {open && !disabled && <ul id={`${id}-list`} role="listbox" aria-label={label} className="address-options">{matches.map((o,i) => <li id={`${id}-${o.code}`} role="option" aria-selected={value === o.name} key={o.code}><button type="button" tabIndex={-1} className={i === active ? "active" : ""} onMouseDown={e => e.preventDefault()} onClick={() => choose(o)}>{o.name}</button></li>)}{!matches.length && <li role="presentation" className="address-empty">Không tìm thấy. Thử tên khác hoặc bỏ tiền tố tỉnh/phường.</li>}</ul>}
 </div>;
}
export default function AddressFields() {
 const [city,setCity] = useState("");
 const [ward,setWard] = useState("");
 const selected = provinces.find(p => p.name === city);
 return <><SearchSelect label="Tỉnh / Thành phố" name="city" options={provinces} value={city} onChange={value => { setCity(value); setWard(""); }}/><SearchSelect key={selected?.code ?? "none"} label="Phường / Xã" name="ward" options={selected?.wards ?? []} value={ward} onChange={setWard} disabled={!selected}/></>;
}
