const items = [
  {
    label: "Available",
    className: "bg-green-100 border-green-500",
  },
  {
    label: "Occupied",
    className: "bg-gray-200 border-gray-400",
  },
  {
    label: "Expired",
    className: "bg-red-100 border-red-500",
  },
  {
    label: "Pending",
    className: "bg-yellow-100 border-yellow-400",
  },
  {
    label: "Selected",
    className: "bg-blue-600 border-blue-600",
  },
];

export default function SeatLegend() {
  return (
    <div className="flex flex-wrap gap-3">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2 text-sm text-slate-600">
          <span className={`h-4 w-4 rounded border ${item.className}`} />
          {item.label}
        </div>
      ))}
    </div>
  );
}