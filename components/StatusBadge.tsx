type StatusBadgeProps = {
  status: string;
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const normalizedStatus = status.toLowerCase();

  const className =
    normalizedStatus.includes("available")
      ? "bg-green-100 text-green-700 border-green-200"
      : normalizedStatus.includes("occupied") || normalizedStatus.includes("active")
      ? "bg-gray-100 text-gray-700 border-gray-200"
      : normalizedStatus.includes("expired")
      ? "bg-red-100 text-red-700 border-red-200"
      : normalizedStatus.includes("pending")
      ? "bg-yellow-100 text-yellow-800 border-yellow-200"
      : normalizedStatus.includes("paid")
      ? "bg-green-100 text-green-700 border-green-200"
      : normalizedStatus.includes("rejected") || normalizedStatus.includes("vacated")
      ? "bg-red-100 text-red-700 border-red-200"
      : "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${className}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}