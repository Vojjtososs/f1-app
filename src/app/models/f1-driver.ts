export interface F1Driver {
  driver_number: number;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string | null;
  headshot_url: string | null;
  country_code?: string | null;
}

/**
 * Removes duplicate driver entries by driver_number (OpenF1 can return multiple rows per driver).
 * Prefers entries that include a headshot URL and team name, then sorts by driver number.
 */
export function deduplicateDrivers(drivers: F1Driver[]): F1Driver[] {
  const byNumber = new Map<number, F1Driver>();

  for (const driver of drivers) {
    const existing = byNumber.get(driver.driver_number);
    if (!existing) {
      byNumber.set(driver.driver_number, driver);
      continue;
    }

    // Replace existing entry only if the newer row has missing details filled in.
    const hasBetterData =
      (!existing.headshot_url && Boolean(driver.headshot_url)) ||
      (!existing.team_name && Boolean(driver.team_name));

    if (hasBetterData) {
      byNumber.set(driver.driver_number, driver);
    }
  }

  return Array.from(byNumber.values()).sort(
    (a, b) => a.driver_number - b.driver_number,
  );
}

/** Ensures a valid CSS hex color string (defaults to F1 red when missing). */
export function formatTeamColor(teamColour: string | null | undefined): string {
  const cleaned = (teamColour ?? '').replace(/^#/, '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned}`;
  }

  return '#e10600';
}

/** Builds short fallback initials for drivers without a headshot image. */
export function getDriverInitials(
  driver: Pick<F1Driver, 'name_acronym' | 'full_name'>,
): string {
  if (driver.name_acronym?.trim()) {
    return driver.name_acronym.trim().slice(0, 3).toUpperCase();
  }

  const parts = driver.full_name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'F1';
}
