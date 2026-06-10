export function seedDate(base: Date, daysFromBase: number, hour: number, minute = 0) {
  const date = new Date(base);
  date.setDate(date.getDate() + daysFromBase);
  date.setHours(hour, minute, 0, 0);
  return date;
}
