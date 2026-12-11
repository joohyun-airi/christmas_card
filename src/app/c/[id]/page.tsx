import { Suspense } from "react";
import { CardApp } from "@/components/CardApp";

export default function CardPage({ params }: PageProps<"/c/[id]">) {
  return (
    <Suspense fallback={<p className="flex flex-1 items-center justify-center text-ink-soft">카드를 펼치는 중…</p>}>
      {params.then(({ id }) => (
        <CardApp id={id} />
      ))}
    </Suspense>
  );
}
