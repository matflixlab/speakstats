'use client';

export default function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      {/* Spinner */}
      <div className="relative w-16 h-16 mb-6">
        <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
        <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin" />
      </div>

      <h2 className="text-lg font-semibold text-gray-900">
        Analyzing your speech...
      </h2>
      <p className="mt-2 text-sm text-gray-500">
        This may take a moment depending on the length of your recording.
      </p>
    </div>
  );
}
