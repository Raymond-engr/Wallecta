(() => {
  const HOLD_MS = 10 * 60 * 1000;
  const FARE_CHECK_MS = 650;
  const PIN_ATTEMPTS = 5;
  const PIN_LOCK_MS = 30 * 60 * 1000;

  const nf0 = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money0 = (value) => '₦' + nf0.format(value);
  const money2 = (value) => '₦' + nf2.format(value);
  const round2 = (value) => Math.round(value * 100) / 100;

  const AIRPORTS = {
    LOS: { city: 'Lagos', name: 'Murtala Muhammed Intl', country: 'Nigeria' },
    ABV: { city: 'Abuja', name: 'Nnamdi Azikiwe Intl', country: 'Nigeria' },
    PHC: { city: 'Port Harcourt', name: 'Omagwa Intl', country: 'Nigeria' },
    LHR: { city: 'London', name: 'Heathrow', country: 'United Kingdom' },
    DXB: { city: 'Dubai', name: 'Dubai Intl', country: 'United Arab Emirates' },
    JNB: { city: 'Johannesburg', name: 'O.R. Tambo Intl', country: 'South Africa' },
  };
  const NG_AIRPORTS = new Set(['LOS', 'ABV', 'PHC']);
  const isNG = (code) => NG_AIRPORTS.has(code);

  const CARRIERS = {
    airpeace: { name: 'Air Peace', code: 'P4', logo: 'airline-airpeace' },
    ibom: { name: 'Ibom Air', code: 'QI', logo: 'airline-ibom' },
    united: { name: 'United Nigeria', code: 'UN', logo: 'airline-united' },
    ba: { name: 'British Airways', code: 'BA', logo: 'airline-ba' },
    qatar: { name: 'Qatar Airways', code: 'QR', logo: 'airline-qatar' },
    emirates: { name: 'Emirates', code: 'EK', logo: 'airline-emirates' },
    sa: { name: 'South African Airways', code: 'SA', logo: 'airline-sa' },
  };

  const ROUTE_FLIGHTS = {
    'LOS-ABV': [
      { carrier: 'airpeace', flight: 'P47102', dep: '06:30', minutes: 75, price: 98500 },
      { carrier: 'ibom', flight: 'QI302', dep: '09:10', minutes: 80, price: 106500 },
      { carrier: 'united', flight: 'UN512', dep: '19:20', minutes: 78, price: 124500 },
    ],
    'ABV-LOS': [
      { carrier: 'airpeace', flight: 'P47103', dep: '08:00', minutes: 75, price: 99000 },
      { carrier: 'ibom', flight: 'QI304', dep: '13:20', minutes: 80, price: 108000 },
      { carrier: 'united', flight: 'UN514', dep: '17:45', minutes: 78, price: 121000 },
    ],
    'LOS-PHC': [
      { carrier: 'airpeace', flight: 'P47310', dep: '07:20', minutes: 65, price: 92500 },
      { carrier: 'ibom', flight: 'QI410', dep: '11:30', minutes: 65, price: 97000 },
      { carrier: 'united', flight: 'UN610', dep: '16:10', minutes: 65, price: 104500 },
    ],
    'PHC-LOS': [
      { carrier: 'airpeace', flight: 'P47311', dep: '08:35', minutes: 65, price: 93500 },
      { carrier: 'ibom', flight: 'QI412', dep: '14:05', minutes: 65, price: 97500 },
      { carrier: 'united', flight: 'UN612', dep: '18:20', minutes: 65, price: 103000 },
    ],
    'LOS-LHR': [
      { carrier: 'airpeace', flight: 'P47570', dep: '22:55', minutes: 375, price: 1245000 },
      { carrier: 'ba', flight: 'BA74', dep: '23:10', minutes: 380, price: 1480000 },
      { carrier: 'qatar', flight: 'QR1422', dep: '18:40', minutes: 675, price: 1190000, stops: '1 stop' },
    ],
    'LHR-LOS': [
      { carrier: 'airpeace', flight: 'P47571', dep: '10:35', minutes: 385, price: 1260000 },
      { carrier: 'ba', flight: 'BA75', dep: '21:45', minutes: 390, price: 1495000 },
      { carrier: 'qatar', flight: 'QR1423', dep: '15:20', minutes: 690, price: 1185000, stops: '1 stop' },
    ],
    'LOS-DXB': [
      { carrier: 'emirates', flight: 'EK78', dep: '18:35', minutes: 465, price: 1390000 },
      { carrier: 'qatar', flight: 'QR1401', dep: '14:30', minutes: 525, price: 1120000, stops: '1 stop' },
      { carrier: 'airpeace', flight: 'P47620', dep: '20:10', minutes: 455, price: 1310000 },
    ],
    'DXB-LOS': [
      { carrier: 'emirates', flight: 'EK79', dep: '09:45', minutes: 470, price: 1375000 },
      { carrier: 'qatar', flight: 'QR1402', dep: '12:10', minutes: 535, price: 1135000, stops: '1 stop' },
      { carrier: 'airpeace', flight: 'P47621', dep: '07:25', minutes: 460, price: 1320000 },
    ],
    'LOS-JNB': [
      { carrier: 'sa', flight: 'SA61', dep: '20:15', minutes: 370, price: 1090000 },
      { carrier: 'airpeace', flight: 'P47590', dep: '19:40', minutes: 370, price: 1150000 },
      { carrier: 'qatar', flight: 'QR1407', dep: '13:25', minutes: 770, price: 980000, stops: '1 stop' },
    ],
    'JNB-LOS': [
      { carrier: 'sa', flight: 'SA60', dep: '09:35', minutes: 375, price: 1110000 },
      { carrier: 'airpeace', flight: 'P47591', dep: '10:20', minutes: 375, price: 1160000 },
      { carrier: 'qatar', flight: 'QR1408', dep: '15:40', minutes: 780, price: 995000, stops: '1 stop' },
    ],
  };

  const CABIN_MULTIPLIER = { Economy: 1, Business: 2.45 };
  const FALLBACK_DEPARTURES = ['06:30', '12:15', '19:40'];

  const state = {
    wallet: 204678.33,
    flightSpend: 0,
    trip: 'one-way',
    search: null,
    results: [],
    selected: null,
    passengerData: [],
    booking: null,
    fareLockedUntil: 0,
    pin: '',
    pinAttempts: 0,
    pinLockedUntil: 0,
  };

  const $ = (id) => document.getElementById(id);
  const flowIds = ['stepSearch', 'stepFare', 'stepPassenger', 'stepPay'];

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function dateInputValue(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function parseDateInput(value) {
    if (!value) return null;
    const parts = value.split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  function addYears(date, years) {
    const next = new Date(date);
    next.setFullYear(next.getFullYear() + years);
    return next;
  }

  const weekdayDate = new Intl.DateTimeFormat('en-NG', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const shortDate = new Intl.DateTimeFormat('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formatWeekdayDate = (date) => weekdayDate.format(date);
  const formatShortDate = (date) => shortDate.format(date);
  const formatClock = (ms) => {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  };

  function addMinutes(time, minutes) {
    const [hour, minute] = time.split(':').map(Number);
    const total = hour * 60 + minute + minutes;
    const day = Math.floor(total / 1440);
    const remainder = ((total % 1440) + 1440) % 1440;
    return { time: `${pad(Math.floor(remainder / 60))}:${pad(remainder % 60)}`, day };
  }

  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${pad(mins)}m`;
  }

  const isRoundTrip = () => state.trip === 'round-trip';
  const tripFactor = () => (isRoundTrip() ? 2 : 1);
  const isInternationalRoute = (from, to) => !(isNG(from) && isNG(to));
  const routeLabel = (from, to) => `${AIRPORTS[from].city} → ${AIRPORTS[to].city}`;
  const roundFare = (value) => Math.round(value / 500) * 500;

  function makeFallbackFlights(from, to) {
    const international = isInternationalRoute(from, to);
    const keys = international
      ? to === 'LHR'
        ? ['airpeace', 'ba', 'qatar']
        : to === 'DXB'
          ? ['emirates', 'qatar', 'ba']
          : to === 'JNB'
            ? ['sa', 'airpeace', 'qatar']
            : ['airpeace', 'ba', 'emirates']
      : ['airpeace', 'ibom', 'united'];

    const baseByDestination = {
      ABV: 98500,
      PHC: 92500,
      LHR: 1245000,
      DXB: 1190000,
      JNB: 1050000,
      LOS: 98500,
    };
    const base = baseByDestination[to] || (international ? 1150000 : 98000);
    const baseMinutes = international
      ? to === 'LHR'
        ? 375
        : to === 'DXB'
          ? 465
          : to === 'JNB'
            ? 370
            : 450
      : to === 'PHC'
        ? 65
        : 75;

    return keys.map((key, index) => {
      const carrier = CARRIERS[key];
      const stops = carrier.code === 'QR';
      return {
        carrier: key,
        flight: `${carrier.code}${100 + ((from.charCodeAt(0) + to.charCodeAt(0) + index * 37) % 800)}`,
        dep: FALLBACK_DEPARTURES[index],
        minutes: baseMinutes + (stops ? 210 : index * 5),
        price: roundFare(base * (1 + index * 0.09)),
        stops: stops ? '1 stop' : 'Non-stop',
      };
    });
  }

  function buildFlights(from, to, cabin) {
    const multiplier = CABIN_MULTIPLIER[cabin] || 1;
    const templates = ROUTE_FLIGHTS[`${from}-${to}`] || makeFallbackFlights(from, to);

    return templates.map((template, index) => {
      const carrier = CARRIERS[template.carrier];
      const arrival = addMinutes(template.dep, template.minutes);
      return {
        id: `${from}-${to}-${index}-${template.flight}`,
        carrier: template.carrier,
        carrierName: carrier.name,
        carrierCode: carrier.code,
        logo: carrier.logo,
        flight: template.flight,
        dep: template.dep,
        arr: arrival.time,
        arrivalDay: arrival.day,
        minutes: template.minutes,
        duration: formatDuration(template.minutes),
        stops: template.stops || 'Non-stop',
        price: roundFare(template.price * multiplier),
      };
    });
  }

  function populateAirports() {
    const options = Object.entries(AIRPORTS)
      .map(([code, airport]) => `<option value="${code}">${airport.city} (${code}) — ${airport.name}</option>`)
      .join('');
    $('fromAirport').innerHTML = options;
    $('toAirport').innerHTML = options;
    $('fromAirport').value = 'LOS';
    $('toAirport').value = 'ABV';
  }

  function updateReturnConstraints() {
    const depart = parseDateInput($('departDate').value);
    if (!depart) return;
    $('returnDate').min = dateInputValue(addDays(depart, 1));
    const returning = parseDateInput($('returnDate').value);
    if (!returning || returning <= depart) {
      $('returnDate').value = dateInputValue(addDays(depart, 7));
    }
  }

  function syncTrip() {
    const round = isRoundTrip();
    document.querySelectorAll('.trip-btn').forEach((button) => {
      const active = button.dataset.trip === state.trip;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('returnBlock').hidden = !round;
    $('returnDate').required = round;
    if (round) updateReturnConstraints();
  }

  function setFlow(index) {
    flowIds.forEach((id, stepIndex) => {
      const element = $(id);
      element.classList.toggle('is-active', stepIndex === index);
      element.classList.toggle('is-done', stepIndex < index);
    });
  }

  function setViews(view) {
    $('searchView').hidden = view !== 'search';
    $('passengerView').hidden = view !== 'passenger';
    $('successView').hidden = view !== 'success';
  }

  function renderWallet() {
    $('walletBalance').textContent = money2(state.wallet);
    $('flightSpend').textContent = money2(state.flightSpend);
  }

  function showSearchError(message) {
    $('searchError').textContent = message;
    $('searchError').hidden = false;
  }

  function clearSearchError() {
    $('searchError').hidden = true;
  }

  function resetLockNote() {
    const note = $('lockNote');
    note.classList.remove('is-expired');
    note.dataset.expired = 'false';
    note.innerHTML =
      '<svg class="ico-sm"><use href="#i-clock" /></svg><span>Fare held for <strong id="lockTimer">10:00</strong>. Complete passenger details before it expires.</span>';
  }

  function clearHold() {
    if (holdTimer) {
      clearInterval(holdTimer);
      holdTimer = null;
    }
    state.fareLockedUntil = 0;
  }

  let fareCheckTimer;
  let holdTimer;
  function renderResults() {
    const search = state.search;
    if (!search) return;

    $('resultsTitle').textContent = routeLabel(search.from, search.to);
    const dates = isRoundTrip()
      ? `${formatShortDate(search.depart)} – ${formatShortDate(search.return)}`
      : formatWeekdayDate(search.depart);
    $('resultsSub').textContent = `${dates} · ${search.passengers} adult${search.passengers === 1 ? '' : 's'} · ${search.cabin}`;
    $('resultCount').textContent = `${state.results.length} fare${state.results.length === 1 ? '' : 's'}`;

    $('flightList').innerHTML = state.results
      .map((flight) => {
        const quote = flight.price * tripFactor();
        const arrival = flight.arrivalDay
          ? `${flight.arr} <span class="arrival-day">+${flight.arrivalDay}</span>`
          : flight.arr;
        const priceLabel = isRoundTrip() ? 'per adult return' : 'per adult';
        return `
          <article class="flight-card">
            <div class="flight-airline">
              <span class="airline-logo ${flight.logo}" aria-hidden="true">${flight.carrierCode}</span>
              <div>
                <p class="airline-name">${flight.carrierName}</p>
                <p class="flight-no">${flight.flight} · ${search.cabin}</p>
              </div>
            </div>
            <div class="flight-times">
              <div>
                <p class="flight-time">${flight.dep}</p>
                <p class="flight-airport">${search.from}</p>
              </div>
              <div class="flight-duration">
                <p class="duration">${flight.duration}</p>
                <div class="duration-line"><svg class="ico-xs"><use href="#i-plane" /></svg></div>
                <p class="stops">${flight.stops}</p>
              </div>
              <div>
                <p class="flight-time">${arrival}</p>
                <p class="flight-airport">${search.to}</p>
              </div>
            </div>
            <div class="flight-price">
              <p class="price-label">${priceLabel}</p>
              <p class="price">${money0(quote)}</p>
              <button class="btn btn-primary btn-sm select-btn" type="button" data-flight="${flight.id}" aria-label="Select ${flight.carrierName} ${flight.flight} for ${money0(quote)}">Select</button>
            </div>
          </article>`;
      })
      .join('');
  }

  function searchFlights(options = {}) {
    clearSearchError();
    const from = $('fromAirport').value;
    const to = $('toAirport').value;
    const depart = parseDateInput($('departDate').value);
    const returning = parseDateInput($('returnDate').value);
    const passengers = Number($('passengers').value);
    const cabin = $('cabin').value;
    const today = startOfDay(new Date());

    if (from === to) {
      showSearchError('Choose two different airports.');
      return;
    }
    if (!depart) {
      showSearchError('Choose a departure date.');
      $('departDate').focus();
      return;
    }
    if (depart < today) {
      showSearchError('The departure date cannot be in the past.');
      $('departDate').focus();
      return;
    }
    if (isRoundTrip()) {
      if (!returning) {
        showSearchError('Choose a return date.');
        $('returnDate').focus();
        return;
      }
      if (returning <= depart) {
        showSearchError('The return date must be after the departure date.');
        $('returnDate').focus();
        return;
      }
    }

    clearHold();
    state.selected = null;
    state.booking = null;
    state.search = {
      from,
      to,
      depart,
      return: isRoundTrip() ? returning : null,
      passengers,
      cabin,
      trip: state.trip,
      international: isInternationalRoute(from, to),
    };
    state.results = buildFlights(from, to, cabin);
    resetLockNote();
    $('continueToPay').disabled = false;
    setViews('search');
    setFlow(0);
    renderResults();

    if (options.scroll) {
      $('results').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function hideModalOnly() {
    $('modal').hidden = true;
    document.body.style.overflow = '';
  }

  function syncFlowToView() {
    if (!$('successView').hidden) setFlow(4);
    else if (!$('passengerView').hidden) setFlow(2);
    else setFlow(0);
  }

  function closeModal() {
    clearTimeout(fareCheckTimer);
    fareCheckTimer = null;
    hideModalOnly();
    state.pin = '';
    renderPin();
    $('pinError').hidden = true;
    if (!$('searchView').hidden) {
      clearHold();
      $('continueToPay').disabled = false;
    }
    syncFlowToView();
  }

  function showSheet(stepId, titleId) {
    ['fareStep', 'payStep', 'pinStep'].forEach((id) => {
      $(id).hidden = id !== stepId;
    });
    $('modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('modal').querySelector('.sheet').setAttribute('aria-labelledby', titleId);
  }

  function renderFareSummary() {
    const selected = state.selected;
    $('fareFlight').textContent = `${selected.carrierName} · ${selected.flight}`;
    $('fareRoute').textContent = routeLabel(selected.from, selected.to);
    $('fareDeparture').textContent = `${formatShortDate(selected.depart)} · ${selected.dep}`;
    $('fareTotal').textContent = money0(selected.total);
  }

  function openFare(flight) {
    if (!state.search) return;
    const quote = flight.price * tripFactor();
    state.selected = {
      ...flight,
      ...state.search,
      quotePerAdult: quote,
      total: quote * state.search.passengers,
    };
    clearHold();
    $('fareChecking').hidden = false;
    $('fareLocked').hidden = true;
    $('fareTimer').textContent = '10:00';
    $('fareContinue').disabled = true;
    showSheet('fareStep', 'fareTitle');
    setFlow(1);

    clearTimeout(fareCheckTimer);
    fareCheckTimer = setTimeout(() => {
      if ($('modal').hidden) return;
      state.fareLockedUntil = Date.now() + HOLD_MS;
      $('fareChecking').hidden = true;
      $('fareLocked').hidden = false;
      $('fareContinue').disabled = false;
      renderFareSummary();
      startHoldTimer();
    }, FARE_CHECK_MS);
  }

  function renderHold() {
    const remaining = Math.max(0, state.fareLockedUntil - Date.now());
    const clock = formatClock(remaining);
    const expired = remaining <= 0;

    $('fareTimer').textContent = clock;
    const lockTimer = $('lockTimer');
    if (lockTimer) lockTimer.textContent = clock;

    if (expired) {
      $('fareContinue').disabled = true;
      $('continueToPay').disabled = true;
      $('payProceed').disabled = true;
      const note = $('lockNote');
      note.classList.add('is-expired');
      if (note.dataset.expired !== 'true') {
        note.dataset.expired = 'true';
        note.querySelector('span').innerHTML = 'Fare hold expired. Go back and search again.';
      }
    }
  }

  function startHoldTimer() {
    if (holdTimer) clearInterval(holdTimer);
    renderHold();
    holdTimer = setInterval(() => {
      renderHold();
      if (Date.now() >= state.fareLockedUntil) {
        clearInterval(holdTimer);
        holdTimer = null;
      }
    }, 1000);
  }

  const fareExpired = () => !state.fareLockedUntil || Date.now() >= state.fareLockedUntil;

  function nationalityOptions(selected) {
    return ['Nigerian', 'British', 'American', 'Ghanaian', 'South African', 'Other']
      .map((country) => `<option value="${country}"${country === selected ? ' selected' : ''}>${country}</option>`)
      .join('');
  }

  function renderPassengers() {
    const search = state.search;
    const selected = state.selected;
    const adultDobMax = dateInputValue(addYears(startOfDay(new Date()), -18));
    const passportMin = dateInputValue(addDays(search.depart, 1));

    $('selectedFlightTitle').textContent = `${selected.carrierName} · ${selected.flight}`;
    $('selectedFlightMeta').textContent = `${routeLabel(selected.from, selected.to)} · ${formatShortDate(selected.depart)} · ${selected.dep}`;

    $('passengerList').innerHTML = Array.from({ length: search.passengers }, (_, index) => {
      const lead = index === 0;
      return `
        <section class="passenger-block" data-index="${index}">
          <div class="field-head">
            <p class="field-label">Adult ${index + 1}</p>
            ${lead ? '<span class="tiny muted">Lead passenger</span>' : ''}
          </div>
          <div class="form-grid">
            <div class="field-block">
              <label class="field-label" for="p${index}First">First name</label>
              <div class="field"><input id="p${index}First" data-field="first" type="text" autocomplete="given-name" placeholder="Vivian" /></div>
            </div>
            <div class="field-block">
              <label class="field-label" for="p${index}Last">Last name</label>
              <div class="field"><input id="p${index}Last" data-field="last" type="text" autocomplete="family-name" placeholder="Verem" /></div>
            </div>
            <div class="field-block">
              <label class="field-label" for="p${index}Dob">Date of birth</label>
              <div class="field"><input id="p${index}Dob" data-field="dob" type="date" max="${adultDobMax}" /></div>
            </div>
            ${
              lead
                ? `<div class="field-block">
                    <label class="field-label" for="p${index}Phone">Phone number</label>
                    <div class="field"><input id="p${index}Phone" data-field="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0803 555 0124" /></div>
                  </div>`
                : ''
            }
          </div>
          ${
            search.international
              ? `<div class="passport-block">
                  <div class="field-head">
                    <p class="field-label">Passport details</p>
                    <span class="tiny muted">Required for international travel</span>
                  </div>
                  <div class="form-grid">
                    <div class="field-block">
                      <label class="field-label" for="p${index}Passport">Passport number</label>
                      <div class="field"><input id="p${index}Passport" data-field="passport" type="text" autocomplete="off" placeholder="A1234567" /></div>
                    </div>
                    <div class="field-block">
                      <label class="field-label" for="p${index}Nationality">Nationality</label>
                      <div class="field select-field"><select id="p${index}Nationality" data-field="nationality">${nationalityOptions('Nigerian')}</select></div>
                    </div>
                    <div class="field-block">
                      <label class="field-label" for="p${index}PassportExpiry">Passport expiry</label>
                      <div class="field"><input id="p${index}PassportExpiry" data-field="passportExpiry" type="date" min="${passportMin}" /></div>
                    </div>
                  </div>
                </div>`
              : ''
          }
        </section>`;
    }).join('');

    resetLockNote();
    $('passengerError').hidden = true;
    $('continueToPay').disabled = false;
    hideModalOnly();
    setViews('passenger');
    setFlow(2);
    $('passengerForm').querySelector('input')?.focus();
  }
  function markInvalid(input, valid) {
    if (!input) return;
    if (valid) input.removeAttribute('aria-invalid');
    else input.setAttribute('aria-invalid', 'true');
  }

  function passengerAge(dob) {
    const today = startOfDay(new Date());
    let age = today.getFullYear() - dob.getFullYear();
    const month = today.getMonth() - dob.getMonth();
    if (month < 0 || (month === 0 && today.getDate() < dob.getDate())) age -= 1;
    return age;
  }

  function validatePassengers() {
    const search = state.search;
    const today = startOfDay(new Date());
    const blocks = [...document.querySelectorAll('.passenger-block')];
    const data = [];
    let firstError = '';
    let firstInvalid = null;

    blocks.forEach((block, index) => {
      const firstInput = block.querySelector('[data-field="first"]');
      const lastInput = block.querySelector('[data-field="last"]');
      const dobInput = block.querySelector('[data-field="dob"]');
      const phoneInput = block.querySelector('[data-field="phone"]');
      const passportInput = block.querySelector('[data-field="passport"]');
      const nationalityInput = block.querySelector('[data-field="nationality"]');
      const expiryInput = block.querySelector('[data-field="passportExpiry"]');

      const first = firstInput.value.trim();
      const last = lastInput.value.trim();
      const namePattern = /^[A-Za-z][A-Za-z' -]{1,}$/;
      const firstValid = namePattern.test(first);
      const lastValid = namePattern.test(last);
      const dob = parseDateInput(dobInput.value);
      const dobValid = Boolean(dob) && dob <= today && passengerAge(dob) >= 18;
      const phoneDigits = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';
      const phoneValid = !phoneInput || phoneDigits.length >= 7;
      const passportValid = !passportInput || /^[A-Za-z0-9]{6,12}$/.test(passportInput.value.trim());
      const nationalityValid = !nationalityInput || Boolean(nationalityInput.value);
      const expiry = expiryInput ? parseDateInput(expiryInput.value) : null;
      const expiryValid = !expiryInput || (Boolean(expiry) && expiry > search.depart);

      markInvalid(firstInput, firstValid);
      markInvalid(lastInput, lastValid);
      markInvalid(dobInput, dobValid);
      if (phoneInput) markInvalid(phoneInput, phoneValid);
      if (passportInput) markInvalid(passportInput, passportValid);
      if (nationalityInput) markInvalid(nationalityInput, nationalityValid);
      if (expiryInput) markInvalid(expiryInput, expiryValid);

      const checks = [
        [firstValid, `Enter a valid first name for Adult ${index + 1}.`, firstInput],
        [lastValid, `Enter a valid last name for Adult ${index + 1}.`, lastInput],
        [dobValid, `Adult ${index + 1} must be 18 or older with a valid date of birth.`, dobInput],
        [phoneValid, 'Enter a valid contact phone number for the lead passenger.', phoneInput],
        [passportValid, `Enter a valid passport number for Adult ${index + 1}.`, passportInput],
        [nationalityValid, `Choose a nationality for Adult ${index + 1}.`, nationalityInput],
        [expiryValid, `Passport expiry for Adult ${index + 1} must be after departure.`, expiryInput],
      ];

      checks.forEach(([valid, message, input]) => {
        if (!valid && !firstError) {
          firstError = message;
          firstInvalid = input;
        }
      });

      data.push({
        first,
        last,
        fullName: `${first} ${last}`.trim(),
        dob: dobInput.value,
        phone: phoneInput ? phoneInput.value.trim() : '',
        passport: passportInput ? passportInput.value.trim().toUpperCase() : '',
        nationality: nationalityInput ? nationalityInput.value : '',
        passportExpiry: expiryInput ? expiryInput.value : '',
      });
    });

    if (firstError) {
      $('passengerError').textContent = firstError;
      $('passengerError').hidden = false;
      firstInvalid?.focus();
      return null;
    }

    $('passengerError').hidden = true;
    return data;
  }

  function openPay() {
    if (!state.selected || fareExpired()) {
      showToast('The fare hold expired. Search again.', 'error');
      backToResults();
      return;
    }
    const selected = state.selected;
    const insufficient = selected.total > state.wallet;

    $('payFlight').textContent = `${selected.carrierName} · ${selected.flight}`;
    $('payRoute').textContent = routeLabel(selected.from, selected.to);
    $('payPassenger').textContent = state.passengerData.map((passenger) => passenger.fullName).join(', ');
    $('payTotal').textContent = money0(selected.total);
    $('payWallet').textContent = money2(state.wallet);
    $('fundsAlert').hidden = !insufficient;
    $('fundsShortfall').textContent = money2(Math.max(0, selected.total - state.wallet));
    $('payProceed').disabled = insufficient;
    $('payProceed').textContent = insufficient ? 'Insufficient balance' : 'Continue to PIN';

    showSheet('payStep', 'payTitle');
    setFlow(3);
  }

  function renderPin() {
    document.querySelectorAll('#pinSlots .pin-slot').forEach((slot, index) => {
      slot.textContent = state.pin[index] ? '•' : '';
      slot.classList.toggle('filled', Boolean(state.pin[index]));
    });
  }

  const lockRemaining = () => Math.max(0, state.pinLockedUntil - Date.now());
  let pinLockTimer;

  function renderPinLock() {
    const remaining = lockRemaining();
    const locked = remaining > 0;
    $('pinLocked').hidden = !locked;
    $('payBtn').disabled = locked;
    document.querySelectorAll('.numpad [data-key]').forEach((button) => {
      button.disabled = locked;
    });
    if (!locked) {
      if (state.pinLockedUntil) {
        state.pinLockedUntil = 0;
        state.pinAttempts = 0;
      }
      if (pinLockTimer) {
        clearInterval(pinLockTimer);
        pinLockTimer = null;
      }
      return;
    }
    const seconds = Math.ceil(remaining / 1000);
    $('pinLockTimer').textContent = `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
    if (!pinLockTimer) pinLockTimer = setInterval(renderPinLock, 1000);
  }

  function openPin() {
    if (!state.selected || fareExpired()) {
      showToast('The fare hold expired. Search again.', 'error');
      backToResults();
      return;
    }
    state.pin = '';
    renderPin();
    $('pinCopy').innerHTML = `Pay <strong>${money0(state.selected.total)}</strong> from your NGN wallet for <strong>${state.selected.carrierName} ${state.selected.flight}</strong>.<br />${state.passengerData.length} passenger${state.passengerData.length === 1 ? '' : 's'} · ${state.selected.cabin}.`;
    $('payBtn').innerHTML = `<svg class="ico-sm"><use href="#i-lock" /></svg> Pay ${money0(state.selected.total)}`;
    $('pinError').hidden = true;
    showSheet('pinStep', 'pinTitle');
    setFlow(3);
    renderPinLock();
  }

  function pressKey(key) {
    if (lockRemaining() > 0) return;
    $('pinError').hidden = true;
    if (key === 'clear') state.pin = '';
    else if (key === 'back') state.pin = state.pin.slice(0, -1);
    else if (state.pin.length < 4) state.pin += key;
    renderPin();
  }

  function pay() {
    if (lockRemaining() > 0) {
      renderPinLock();
      return;
    }
    if (state.pin.length < 4) {
      $('pinError').textContent = 'Enter your 4-digit transaction PIN.';
      $('pinError').hidden = false;
      return;
    }
    if (state.pin === '0000') {
      state.pinAttempts += 1;
      state.pin = '';
      renderPin();
      if (state.pinAttempts >= PIN_ATTEMPTS) {
        state.pinLockedUntil = Date.now() + PIN_LOCK_MS;
        $('pinError').hidden = true;
        renderPinLock();
      } else {
        const left = PIN_ATTEMPTS - state.pinAttempts;
        $('pinError').textContent = `Incorrect PIN. ${left} ${left === 1 ? 'attempt' : 'attempts'} remaining.`;
        $('pinError').hidden = false;
      }
      return;
    }
    state.pinAttempts = 0;
    state.pinLockedUntil = 0;
    completeBooking();
  }
  function makeReference() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    if (window.crypto?.getRandomValues) {
      const bytes = new Uint8Array(6);
      window.crypto.getRandomValues(bytes);
      bytes.forEach((byte) => {
        suffix += alphabet[byte % alphabet.length];
      });
    } else {
      for (let index = 0; index < 6; index += 1) {
        suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return `WLT-FL-${suffix}`;
  }

  function completeBooking() {
    const selected = state.selected;
    if (!selected || !state.passengerData.length) return;
    if (selected.total > state.wallet || fareExpired()) {
      showToast('The fare or wallet balance changed. Review the payment again.', 'error');
      return;
    }

    const reference = makeReference();
    const passengers = [...state.passengerData];
    const dateText =
      selected.trip === 'round-trip'
        ? `${formatShortDate(selected.depart)} · return ${formatShortDate(selected.return)}`
        : formatShortDate(selected.depart);

    state.wallet = round2(state.wallet - selected.total);
    state.flightSpend = round2(state.flightSpend + selected.total);
    state.booking = {
      reference,
      total: selected.total,
      flight: selected,
      passengers,
      trip: selected.trip,
      dateText,
    };

    renderWallet();
    clearHold();
    hideModalOnly();
    state.pin = '';
    renderPin();
    showSuccess();
    showToast('Flight booked. Your e-ticket is ready.');
  }

  function showSuccess() {
    const booking = state.booking;
    if (!booking) return;
    const flight = booking.flight;
    const names = booking.passengers.map((passenger) => passenger.fullName);
    const passengerLabel = `${names[0]}${names.length > 1 ? ` +${names.length - 1}` : ''}`;

    setViews('success');
    setFlow(4);
    $('bookingRef').textContent = booking.reference;
    $('ticketFrom').textContent = flight.from;
    $('ticketFromCity').textContent = AIRPORTS[flight.from].city;
    $('ticketTo').textContent = flight.to;
    $('ticketToCity').textContent = AIRPORTS[flight.to].city;
    $('ticketDuration').textContent = flight.duration;
    $('ticketFlight').textContent = `${flight.carrierName} · ${flight.flight}`;
    $('ticketDate').textContent = booking.dateText;
    $('ticketPassenger').textContent = passengerLabel;
    $('ticketTotal').textContent = money0(booking.total);
    $('successView').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function pdfEscape(value) {
    return String(value)
      .replace(/[^\x20-\x7E]/g, '?')
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
  }

  function buildTicketPdf(booking) {
    const flight = booking.flight;
    const names = booking.passengers.map((passenger) => passenger.fullName);
    const pdfDateText =
      booking.trip === 'round-trip'
        ? `${formatShortDate(flight.depart)}; return ${formatShortDate(flight.return)}`
        : formatShortDate(flight.depart);
    const lines = [
      'WALLECTA E-TICKET',
      '',
      `Booking reference: ${booking.reference}`,
      'Status: Confirmed',
      '',
      `Passenger${names.length > 1 ? 's' : ''}: ${names.join(', ')}`,
      `Route: ${AIRPORTS[flight.from].city} to ${AIRPORTS[flight.to].city}`,
      `Flight: ${flight.carrierName} ${flight.flight}`,
      `Date: ${pdfDateText}`,
      `Departure: ${flight.dep}`,
      `Duration: ${flight.duration}`,
      `Cabin: ${flight.cabin}`,
      `Total paid: NGN ${nf2.format(booking.total)}`,
      '',
      'Fare rules: Non-refundable. Date changes and refunds',
      'are reviewed by support as a modification request.',
      'Support is available 24/7 in the Wallecta app.',
      '',
      'This mockup is not a real airline ticket.',
    ];

    const stream = [
      'BT',
      '/F1 12 Tf',
      '50 790 Td',
      '20 TL',
      ...lines.map((line) => `(${pdfEscape(line)}) Tj T*`),
      'ET',
    ].join('\n');

    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];

    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.forEach((offset) => {
      pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return pdf;
  }

  function downloadTicket() {
    if (!state.booking) return;
    const pdf = buildTicketPdf(state.booking);
    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wallecta-eticket-${state.booking.reference}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('E-ticket PDF downloaded.');
  }

  function backToResults() {
    clearHold();
    state.selected = null;
    state.passengerData = [];
    hideModalOnly();
    resetLockNote();
    $('continueToPay').disabled = false;
    setViews('search');
    setFlow(0);
  }

  function bookAnother() {
    clearHold();
    state.selected = null;
    state.passengerData = [];
    state.booking = null;
    hideModalOnly();
    resetLockNote();
    $('continueToPay').disabled = false;
    setViews('search');
    setFlow(0);
    document.querySelector('.flight-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  let toastTimer;
  function showToast(message, type = 'success') {
    const toast = $('toast');
    $('toastText').textContent = message;
    toast.classList.toggle('is-error', type === 'error');
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3600);
  }

  document.querySelectorAll('.trip-btn').forEach((button) => {
    button.addEventListener('click', () => {
      state.trip = button.dataset.trip;
      syncTrip();
      clearSearchError();
      if (state.search) searchFlights();
    });
  });

  $('searchForm').addEventListener('submit', (event) => {
    event.preventDefault();
    searchFlights({ scroll: true });
  });
  $('searchForm').addEventListener('input', clearSearchError);
  $('searchForm').addEventListener('change', clearSearchError);
  $('departDate').addEventListener('change', updateReturnConstraints);

  $('swapBtn').addEventListener('click', () => {
    const from = $('fromAirport').value;
    $('fromAirport').value = $('toAirport').value;
    $('toAirport').value = from;
    clearSearchError();
  });

  $('flightList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-flight]');
    if (!button) return;
    const flight = state.results.find((item) => item.id === button.dataset.flight);
    if (flight) openFare(flight);
  });

  $('fareContinue').addEventListener('click', () => {
    if (fareExpired()) {
      showToast('The fare hold expired. Search again.', 'error');
      return;
    }
    renderPassengers();
  });

  $('backToResults').addEventListener('click', backToResults);
  $('backToResults2').addEventListener('click', backToResults);

  $('passengerForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.selected) return;
    const passengerData = validatePassengers();
    if (!passengerData) return;
    state.passengerData = passengerData;
    openPay();
  });

  $('passengerForm').addEventListener('input', (event) => {
    if (!event.target.matches('input, select')) return;
    event.target.removeAttribute('aria-invalid');
    $('passengerError').hidden = true;
  });
  $('passengerForm').addEventListener('change', (event) => {
    if (!event.target.matches('input, select')) return;
    event.target.removeAttribute('aria-invalid');
    $('passengerError').hidden = true;
  });

  $('payProceed').addEventListener('click', openPin);
  $('backFromPin').addEventListener('click', () => {
    state.pin = '';
    renderPin();
    $('pinError').hidden = true;
    showSheet('payStep', 'payTitle');
    setFlow(3);
  });
  $('closeFare').addEventListener('click', closeModal);
  $('closePay').addEventListener('click', closeModal);
  $('closePin').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (event) => {
    if (event.target === $('modal')) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('modal').hidden) closeModal();
  });

  document.querySelectorAll('.numpad [data-key]').forEach((button) => {
    button.addEventListener('click', () => pressKey(button.dataset.key));
  });
  $('payBtn').addEventListener('click', pay);

  document.querySelectorAll('.route-chip').forEach((button) => {
    button.addEventListener('click', () => {
      state.trip = 'one-way';
      syncTrip();
      $('fromAirport').value = button.dataset.from;
      $('toAirport').value = button.dataset.to;
      searchFlights({ scroll: true });
    });
  });

  $('downloadTicket').addEventListener('click', downloadTicket);
  $('requestChange').addEventListener('click', () => {
    const reference = state.booking?.reference || $('bookingRef').textContent;
    showToast(`Modification request opened for ${reference}. Support will review it.`);
  });
  $('bookAnother').addEventListener('click', bookAnother);
  $('supportBtn').addEventListener('click', () => {
    showToast('Support chat is not wired in this mockup.');
  });
  $('fundWallet').addEventListener('click', () => {
    showToast('Wallet funding is not wired in this mockup.');
  });

  document.querySelectorAll('a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => event.preventDefault());
  });

  populateAirports();
  const today = startOfDay(new Date());
  $('departDate').min = dateInputValue(today);
  $('departDate').value = dateInputValue(addDays(today, 21));
  $('returnDate').value = dateInputValue(addDays(today, 28));
  updateReturnConstraints();
  syncTrip();
  searchFlights();
  renderWallet();
})();
