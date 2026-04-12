interface Props {
  message?: string;
  subMessage?: string;
}

export default function EmptyState({
  message = 'No upgrades found',
  subMessage = 'Try a different date or check back after market open.',
}: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-5xl mb-4">📊</div>
      <h3 className="text-lg font-semibold text-white/80">{message}</h3>
      <p className="mt-1 text-sm text-white/40 max-w-sm">{subMessage}</p>
    </div>
  );
}
