const PANAMA_UTC_HOUR = 5;

/** Start of the current calendar day in America/Panama (UTC-5, no DST), as an instant. */
export const startOfPanamaDay = (now: Date): Date => {
  const panamaNow = new Date(now.getTime() - PANAMA_UTC_HOUR * 3_600_000);
  return new Date(
    Date.UTC(panamaNow.getUTCFullYear(), panamaNow.getUTCMonth(), panamaNow.getUTCDate(), PANAMA_UTC_HOUR),
  );
};
