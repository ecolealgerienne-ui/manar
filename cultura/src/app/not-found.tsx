import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap max-w-xl py-20 text-center">
      <h1 className="text-4xl">Page introuvable</h1>
      <Link href="/explorer" className="btn mt-6">Explorer un sujet</Link>
    </div>
  );
}
