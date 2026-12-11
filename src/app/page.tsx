import { CreateCardForm } from "@/components/CreateCardForm";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <header className="mb-8 text-center">
          <p className="text-sm tracking-[0.3em] text-gold">MERRY CHRISTMAS</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-xred sm:text-4xl">크리스마스 롤링페이퍼</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            카드를 만들고 링크를 나누면, 팀원들이 이름과 인사말을 한 장에 함께 남겨요.
          </p>
        </header>
        <div className="rounded-2xl border border-gold/40 bg-white/70 p-6 shadow-[0_10px_30px_rgba(58,42,32,0.08)] backdrop-blur-sm sm:p-8">
          <CreateCardForm />
        </div>
        <p className="mt-6 text-center text-xs text-ink-soft">로그인 없이 쓰는 비공개 카드 · 만든 날로부터 90일 동안 보관돼요</p>
      </div>
    </main>
  );
}
