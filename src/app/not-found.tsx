import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="text-5xl" aria-hidden>
        ⛄
      </span>
      <h1 className="font-serif text-2xl font-bold text-xred">페이지를 찾을 수 없어요</h1>
      <p className="text-sm leading-relaxed text-ink-soft">
        주소가 잘못되었거나, 기간이 지나 정리된 카드일 수 있어요.
        <br />
        받은 링크를 다시 확인해 주세요.
      </p>
      <Link href="/" className="mt-2 rounded-full bg-xgreen px-6 py-2.5 text-sm font-semibold text-white hover:bg-xgreen-dark">
        새 카드 만들기
      </Link>
    </main>
  );
}
