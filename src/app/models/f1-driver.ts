export interface F1Driver {
  driver_number: number;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string | null;
  headshot_url: string | null;
  country_code?: string | null;
}

export function deduplicateDrivers(drivers: F1Driver[]): F1Driver[] {
  const result: F1Driver[] = [];

  for (const driver of drivers) {
    const index = result.findIndex((d) => d.driver_number === driver.driver_number);

    if (index === -1) {
      result.push(driver);
    } else {
      const existing = result[index];
      if ((!existing.headshot_url && driver.headshot_url) || (!existing.team_name && driver.team_name)) {
        result[index] = driver;
      }
    }
  }

  return result.sort((a, b) => a.driver_number - b.driver_number);
}

export function formatTeamColor(teamColour: string | null | undefined): string {
  if (!teamColour) {
    return '#e10600';
  }

  const color = teamColour.trim();
  if (color.startsWith('#')) {
    return color;
  }

  return '#' + color;
}

export function getDriverInitials(driver: F1Driver): string {
  if (driver.name_acronym) {
    return driver.name_acronym.toUpperCase();
  }

  const parts = driver.full_name.split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  return 'F1';
}
