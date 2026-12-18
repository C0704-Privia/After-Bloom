import Link from "next/link";

import Campaign from "@/components/Campaign";
import Bean from "@/components/Bean";
import Image from "next/image";

const rituals = [
    { n: "01", photo: "roast", t: "Chọn theo gu", p: "Một chút thanh nhẹ, một chút đậm sâu. Bắt đầu từ điều bạn thích.", href: "/shop" },
    { n: "02", photo: "iced", t: "Dành thời gian pha", p: "Ủ một bình cold brew với Morning Light, dành khoảng chờ cho điều bạn thích.", href: "/shop?selection=slow" },
    { n: "03", photo: "crema", t: "Trở lại điều quan trọng", p: "Khám phá Signature Flow và Evening Wind, hai gu đặc trưng cho khoảng riêng của bạn.", href: "/shop?selection=signature" },
];

export default function Home() {
    return <main id="main" className="bloom-home">
    <Campaign />
    <section id="story" className="bloom-statement">
      <div className="compact-caption"><span>MODERN VIETNAMESE SPECIALTY COFFEE</span><Link href="#moments">CHẬM LẠI MỘT NHỊP ↓</Link></div>
      <Bean />
      <div className="bloom-words"><p>Sau khoảnh khắc bloom,<br />hương vị bắt đầu mở ra.<br /><span>Và một ngày mới bắt đầu.</span></p><Link className="text-link" href="/about">Câu chuyện After Bloom ↗</Link></div></section>


    <section id="moments" className="brand-story"><div className="story-panel"><p className="eyebrow">THE AFTER BLOOM MOMENT · GÓC CHIA SẺ</p><h2>Một ly cà phê.<br />Một điều <em>để chia sẻ.</em></h2><p>Những ghi chép nhỏ về cà phê trong ngày làm việc: mang theo một ly, sắp xếp một góc bàn, hay dành vài phút cho mình giữa hai cuộc hẹn.</p><Link className="text-link" href="/journal">Ghé góc chia sẻ ↗</Link></div><div className="story-image story-image-notes"><Image sizes="(max-width:900px) 100vw, 55vw" src="/brand/coffee-notes-rotated-v5.png" alt="Mẫu nam châu Á ghi chép bên cửa sổ, khung hình từ mặt bàn trở lên, cùng túi cà phê và ly giấy After Bloom" width="1536" height="1024" loading="lazy"/><span>THE BEAUTY OF A SIMPLE RITUAL</span></div></section>
    <section className="section ritual-section"><div className="section-heading"><div><p className="eyebrow">YOUR DAILY RITUAL</p><h2>Một ly cà phê.<br />Một khoảng cho mình.</h2></div><Link className="text-link" href="/shop">Tìm cà phê cho nghi thức của bạn ↗</Link></div><div className="ritual-grid">{rituals.map(x => <Link href={x.href} key={x.n} className="ritual-item"><div className="ritual-shot">
          <Image src={`/motion/${x.photo}.png`} width={1672} height={941} sizes="(max-width:760px) 100vw, 32vw" alt="" />
          <span className="eyebrow">{x.n}</span>
        </div><h3>{x.t} <span>↗</span></h3><p>{x.p}</p></Link>)}</div></section></main>;
}
