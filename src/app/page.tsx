import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <div className="max-w-2xl text-center">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          SpeechStats
        </h1>
        <p className="mt-6 text-lg text-gray-600">
          Upload audio or video files and get instant speech analytics
        </p>

        <ul className="mt-8 space-y-3 text-left text-gray-700 mx-auto max-w-md">
          <li className="flex items-start gap-3">
            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-xs font-bold">
              ✓
            </span>
            <span>Word frequency analysis — see your most-used words</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-xs font-bold">
              ✓
            </span>
            <span>Filler word detection — track &quot;um&quot;, &quot;like&quot;, &quot;basically&quot; and more</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-xs font-bold">
              ✓
            </span>
            <span>Full transcript preview — review exactly what was said</span>
          </li>
        </ul>

        <div className="mt-10">
          <Link
            href="/upload"
            className="inline-block rounded-lg bg-blue-600 px-8 py-3 text-lg font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            Get Started
          </Link>
        </div>

        <p className="mt-6 text-sm text-gray-500">
          Fully local — your files never leave your machine
        </p>
      </div>
    </main>
  );
}
