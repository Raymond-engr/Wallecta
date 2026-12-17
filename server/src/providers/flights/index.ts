import { notBuilt, resolveProvider } from '../factory';
import type { ProviderContext } from '../types';
import { fakeFlights } from './fake';
import type { FlightsProvider } from './types';

export { fakeFlights } from './fake';
export type { FlightOffer, FlightSearch, FlightsProvider } from './types';

/** The flights module agent replaces `notBuilt` with the Tiqwa adapter. */
export function getFlightsProvider(context?: ProviderContext): FlightsProvider {
  return resolveProvider<FlightsProvider>(
    'flights',
    fakeFlights,
    () => {
      throw notBuilt('flights');
    },
    context
  );
}
