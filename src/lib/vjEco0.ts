import type { Flight } from '@/services/flightApi';

/** Raw loại_vé value the VJ API returns for Eco fares without checked baggage. */
export const VJ_ECO0 = 'ECO0';

type VjFare = Pick<Flight, 'airline' | 'ticketClass'> & { return?: { ticketClass: string } };

/** True when either direction of a VJ fare is the raw class "ECO0". */
export const isVjEco0 = (flight: VjFare) =>
  flight.airline === 'VJ' && (flight.ticketClass === VJ_ECO0 || flight.return?.ticketClass === VJ_ECO0);

export const vjClassLabel = (ticketClass: string) =>
  ticketClass === VJ_ECO0 ? 'ECO (không hành lý)' : ticketClass;

/** Regular fares first, ECO0 fares last; the incoming order is kept inside each group. */
export const eco0Last = <T extends VjFare>(flights: T[]): T[] => [
  ...flights.filter(f => !isVjEco0(f)),
  ...flights.filter(isVjEco0),
];

/** Cheapest VJ fare, taken from regular fares; ECO0 only when no regular fare exists. */
export const cheapestVj = <T extends VjFare & { price: number }>(flights: T[]): T | null => {
  const vj = flights.filter(f => f.airline === 'VJ');
  const regular = vj.filter(f => !isVjEco0(f));
  const pool = regular.length > 0 ? regular : vj;
  return pool.length > 0 ? pool.reduce((prev, current) => (prev.price < current.price ? prev : current)) : null;
};

/** bagadd value for the VJ hold request: false for any ECO0 direction, true otherwise. */
export const vjBagadd = (flight: VjFare) => !isVjEco0(flight);

const REGULAR_BAGGAGE = 'Vietjet 7kg xách tay, 20kg ký gửi';

/** Baggage line for a VJ fare; ECO0 directions have no checked baggage. */
export const vjBaggageText = (flight: VjFare) => {
  if (!isVjEco0(flight)) return REGULAR_BAGGAGE;
  const out = flight.ticketClass === VJ_ECO0;
  if (!flight.return || (out && flight.return.ticketClass === VJ_ECO0)) return 'Vietjet 7kg xách tay, Không có hành lý ký gửi';
  return out
    ? 'Vietjet 7kg xách tay, chiều đi Không có hành lý ký gửi, chiều về 20kg ký gửi'
    : 'Vietjet 7kg xách tay, chiều đi 20kg ký gửi, chiều về Không có hành lý ký gửi';
};
