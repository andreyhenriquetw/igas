import Image from "next/image";

export default function Loading() {
  return (
    <main
      className="client-site client-loading-page"
      aria-live="polite"
      aria-busy="true"
    >
      <Image
        className="loading-logo-image"
        src="/transigas.png"
        alt=""
        width={260}
        height={243}
        priority
      />
    </main>
  );
}
