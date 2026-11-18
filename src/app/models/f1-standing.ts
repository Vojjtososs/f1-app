export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driverNumber: number;
  fullName: string;
  code: string;
  teamName: string;
  teamColor: string;
}

export interface ConstructorStanding {
  position: number;
  points: number;
  wins: number;
  constructorId: string;
  name: string;
  nationality: string;
  teamColor: string;
}
