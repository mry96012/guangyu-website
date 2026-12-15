import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const C = {
  ink: "#2B2622",
  muted: "#6E655A",
  gold: "#A67C3D",
  goldDim: "#7E5A2B",
  border: "#E5DCCE",
  surface: "#F1EAE0",
  card: "#FFFFFF",
  error: "#A64B3C",
  success: "#4A7C59",
};

export default function MemberShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Navbar />
      <main className="section-light min-h-screen">
        <section className="pt-32 pb-10 text-center relative overflow-hidden">
          <div className="relative max-w-xl mx-auto px-6 space-y-4">
            <p className="text-xs font-sans font-semibold" style={{ color: C.gold, letterSpacing: "0.22em" }}>
              {eyebrow}
            </p>
            <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-wide" style={{ color: C.ink }}>
              {title}
            </h1>
            <div className="gold-diamond max-w-xs mx-auto"><span /></div>
            {subtitle && (
              <p className="font-sans text-sm leading-relaxed" style={{ color: C.muted }}>
                {subtitle}
              </p>
            )}
          </div>
        </section>
        <div className="pb-20">{children}</div>
      </main>
      <Footer />
    </>
  );
}

export function Card({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`p-6 rounded-sm ${className}`} style={{ background: C.card, border: `1px solid ${C.border}`, ...style }}>
      {children}
    </div>
  );
}

export function NotReady() {
  return (
    <div className="max-w-md mx-auto px-6">
      <Card className="text-center space-y-3">
        <p className="font-serif text-lg font-semibold" style={{ color: C.ink }}>會員系統準備中</p>
        <p className="text-sm font-sans" style={{ color: C.muted }}>
          線上會員功能即將開放。現在想預約諮詢，歡迎直接透過 LINE 聯繫。
        </p>
        <a href="https://lin.ee/QRKXhFn" target="_blank" rel="noopener noreferrer" className="btn-line">
          加入 LINE 預約
        </a>
      </Card>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-sans font-semibold" style={{ color: C.muted, letterSpacing: "0.06em" }}>{label}</span>
      {children}
    </label>
  );
}

export const inputCls = "w-full px-3 py-2.5 text-sm font-sans rounded-sm outline-none focus:ring-2";
export const inputStyle: React.CSSProperties = { background: "#FAF6EF", border: `1px solid ${C.border}`, color: C.ink };
