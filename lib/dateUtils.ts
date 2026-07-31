export function formatDate(dateString: string) {
  if (!dateString) return "-";

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function addDays(dateString: string, days: number) {
  const date = new Date(dateString);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

export function todayIso() {
  return new Date().toISOString().split("T")[0];
}

export function getDaysLeft(endDate: string) {
  const today = new Date(todayIso());
  const end = new Date(endDate);

  const diff = end.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getRenewalStatus(endDate: string) {
  const daysLeft = getDaysLeft(endDate);

  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 2) return "Expiring Soon";
  return "Active";
}