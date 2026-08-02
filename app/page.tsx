export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <div className="max-w-xl text-center space-y-4">
        <h1 className="text-2xl font-bold">wallet-memory</h1>
        <p className="text-sm text-gray-500">
          CockroachDB を記憶層に持つ、財布付き自律購入エージェント(構築中)
        </p>
      </div>
    </main>
  );
}
