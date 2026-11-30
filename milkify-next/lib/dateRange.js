export function getLastTenDaysRange(inputDate = new Date()) {
  const d = new Date(inputDate);
  const day = d.getDate();
  const year = d.getFullYear();
  const month = d.getMonth();

  let startDay = 1;
  let endDay = 10;

  if (day <= 10) {
    startDay = 1;
    endDay = 10;
  } else if (day <= 20) {
    startDay = 11;
    endDay = 20;
  } else {
    startDay = 21;
    // Last day of current month (e.g. 30 Nov, 31 Dec)
    endDay = new Date(year, month + 1, 0).getDate();
  }

  const mm = String(month + 1).padStart(2, "0");
  const sDay = String(startDay).padStart(2, "0");
  const eDay = String(endDay).padStart(2, "0");

  return {
    startDate: `${year}-${mm}-${sDay}`,
    endDate: `${year}-${mm}-${eDay}`,
  };
}

export function buildDateQuery(startDate, endDate) {
  const params = new URLSearchParams();
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  const query = params.toString();
  return query ? `?${query}` : "";
}
