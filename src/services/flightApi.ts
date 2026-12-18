import { parseVnaV5, type VnaItineraryV5 } from '@/lib/vnaV5';

interface SearchFormData {
  from: string;
  to: string;
  departureDate: Date | undefined;
  returnDate: Date | undefined;
  passengers: number;
  tripType: 'one_way' | 'round_trip';
  ptcCode?: 'VFR' | 'ADT' | 'STU';
}

interface VNAFlightResponse {
  status_code: number;
  trang: string;
  tổng_trang: string;
  session_key: string;
  body: Array<{
    chiều_đi: {
      hãng: string;
      id: string;
      nơi_đi: string;
      nơi_đến: string;
      giờ_cất_cánh: string;
      ngày_cất_cánh: string;
      thời_gian_bay: string;
      thời_gian_chờ: string;
      giờ_hạ_cánh: string;
      ngày_hạ_cánh: string;
      số_điểm_dừng: string;
      điểm_dừng_1: string;
      điểm_dừng_2: string;
      loại_vé: string;
    };
    chiều_về?: {
      hãng: string;
      id: string;
      nơi_đi: string;
      nơi_đến: string;
      giờ_cất_cánh: string;
      ngày_cất_cánh: string;
      thời_gian_bay: string;
      thời_gian_chờ: string;
      giờ_hạ_cánh: string;
      ngày_hạ_cánh: string;
      số_điểm_dừng: string;
      điểm_dừng_1: string;
      điểm_dừng_2: string;
      loại_vé: string;
    };
    thông_tin_chung: {
      giá_vé: string;
      giá_vé_gốc: string;
      phí_nhiên_liệu: string;
      thuế_phí_công_cộng: string;
      số_ghế_còn: string;
      hành_lý_vna: string;
      miniFares?: string;
    };
  }>;
}

interface VJFlightResponse {
  status_code: number;
  trang: string;
  tổng_trang: string;
  session_key: string;
  body: Array<{
    'chiều_đi': {
      hãng: string;
      id: string;
      nơi_đi: string;
      nơi_đến: string;
      giờ_cất_cánh: string;
      ngày_cất_cánh: string;
      thời_gian_bay: string;
      thời_gian_chờ: string;
      giờ_hạ_cánh: string;
      ngày_hạ_cánh: string;
      số_điểm_dừng: string;
      điểm_dừng_1: string;
      điểm_dừng_2: string;
      loại_vé: string;
      BookingKey: string;
      số_hiệu_máy_bay:string;
    };
    'chiều_về'?: {
      hãng: string;
      id: string;
      nơi_đi: string;
      nơi_đến: string;
      giờ_cất_cánh: string;
      ngày_cất_cánh: string;
      thời_gian_bay: string;
      thời_gian_chờ: string;
      giờ_hạ_cánh: string;
      ngày_hạ_cánh: string;
      số_điểm_dừng: string;
      điểm_dừng_1: string;
      điểm_dừng_2: string;
      loại_vé: string;
      BookingKey: string;
      số_hiệu_máy_bay:string;
    };
    thông_tin_chung: {
      giá_vé: string;
      giá_vé_gốc: string;
      phí_nhiên_liệu: string;
      thuế_phí_công_cộng: string;
      số_ghế_còn: string;
      hành_lý_vna: string;
    };
  }>;
}

export interface Flight {
  vnaItinerary?: VnaItineraryV5;
  id: string;
  airline: 'VJ' | 'VNA';
  flightNumber: string;
  departure: {
    time: string;
    airport: string;
    city: string;
    date: string;
    stops: number;
  };
  arrival: {
    time: string;
    airport: string;
    city: string;
    date: string;
  };
  return?: {
    departure: {
      time: string;
      airport: string;
      city: string;
      date: string;
      stops: number;
    };
    arrival: {
      time: string;
      airport: string;
      city: string;
      date: string;
    };
    ticketClass: string;
    stops: number;
    stopInfo?: {
      stop1: string;
      waitTime: string;
    };
    landingTime?: string;
    landingDate?: string;
  };
  duration: string;
  price: number;
  currency: string;
  aircraft: string;
  availableSeats: number;
  bookingKey?: string;
  bookingKeyReturn?: string;
  new_flight_no?: string;
  new_flight_arr_no?: string;
  ticketClass: string;
  baggageType: string;
  /** Passenger type (ptc_code) used by the search that produced this flight */
  ptcCode?: 'VFR' | 'ADT' | 'STU';
  stopInfo?: {
    stop1: string;
    waitTime: string;
  };
  landingTime?: string;
  landingDate?: string;
}

// Interface for Other Airlines flights from VNA API
export interface OtherAirlineFlight {
  id: string;
  miniFares?: string;
  airline: string; // OZ, TW, LJ, BX, KE, 7C, YP, RS
  airlineName: string;
  departure: {
    time: string;
    airport: string;
    city: string;
    date: string;
    stops: number;
  };
  arrival: {
    time: string;
    airport: string;
    city: string;
    date: string;
  };
  return?: {
    departure: {
      time: string;
      airport: string;
      city: string;
      date: string;
      stops: number;
    };
    arrival: {
      time: string;
      airport: string;
      city: string;
      date: string;
    };
    ticketClass: string;
    stops: number;
    stopInfo?: {
      stop1: string;
      waitTime: string;
    };
    landingTime?: string;
    landingDate?: string;
  };
  duration: string;
  price: number;
  currency: string;
  availableSeats: number;
  ticketClass: string;
  stopInfo?: {
    stop1: string;
    waitTime: string;
  };
  landingTime?: string;
  landingDate?: string;
}

// Airline code to name mapping
const AIRLINE_NAMES: Record<string, string> = {
  'OZ': 'Asiana',
  'TW': 'Tway',
  'LJ': 'Jin Air',
  'BX': 'Air Busan',
  'KE': 'Korean Air',
  '7C': 'Jeju',
  'RS': 'Air Seoul',
  'VNA': 'Vietnam Airlines',
  'WE': 'Parata Air',
};

// Response type for VNA flights including other airlines
export interface VNAFlightsResult {
  vnaFlights: Flight[];
  otherFlights: OtherAirlineFlight[];
}

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getCityName = (code: string): string => {
  const cities: Record<string, string> = {
    // Korean airports
    'ICN': 'Incheon',
    'PUS': 'Busan',
    'TAE': 'Daegu',
    // Vietnamese airports
    'HAN': 'Hà Nội',
    'SGN': 'Hồ Chí Minh',
    'DAD': 'Đà Nẵng',
    'HPH': 'Hải Phòng',
    'VCA': 'Cần Thơ',
    'CXR': 'Nha Trang',
    'DLI': 'Đà Lạt',
    'VDH': 'Đồng Hới',
    'BMV': 'Buôn Ma Thuột',
    'VII': 'Vinh',
    'UIH': 'Quy Nhơn',
    'THD': 'Thanh Hóa',
    'PQC': 'Phú Quốc',
    'PXU': 'Pleiku',
    'HUI': 'Huế',
    'VCL': 'Tam Kỳ',
    'CAH': 'Cà Mau',
    'DIN': 'Điện Biên',
    'VKG': 'Rạch Giá',
    'TBB': 'Tuy Hòa',
    'VDO': 'Vân Đồn',
  };
  return cities[code] || code;
};

const formatDuration = (minutes: string): string => {
  const mins = parseInt(minutes);
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return `${hours}h ${remainingMins}m`;
};

export const fetchVietJetFlights = async (searchData: SearchFormData): Promise<Flight[]> => {
  if (!searchData.departureDate) return [];

  const requestBody = {
    dep0: searchData.from,
    arr0: searchData.to,
    depdate0: formatDate(searchData.departureDate),
    depdate1: searchData.returnDate ? formatDate(searchData.returnDate) : '',
    adt: searchData.passengers.toString(),
    chd: '0',
    inf: '0',
    sochieu: searchData.tripType === 'round_trip' ? 'RT' : 'OW',
    bagadd: false
  };

  console.log('Calling VietJet API with:', requestBody);

  try {
    const response = await fetch('https://apilive.hanvietair.com/vj/check-ve-v3', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`VietJet API error: ${response.status}`);
    }

    const data: VJFlightResponse = await response.json();
    console.log('VietJet API response:', data);

    if (data.status_code !== 200 || !data.body) {
      return [];
    }

    return data.body.map((flight, index) => ({
      id: `vj-${flight['chiều_đi'].id}-${index}`,
      airline: 'VJ' as const,
      flightNumber: `VJ${flight['chiều_đi'].id}`,
      departure: {
        time: flight['chiều_đi'].giờ_cất_cánh,
        airport: flight['chiều_đi'].nơi_đi,
        city: getCityName(flight['chiều_đi'].nơi_đi),
        date: flight['chiều_đi'].ngày_cất_cánh,
        stops: parseInt(flight['chiều_đi'].số_điểm_dừng),
      },
      arrival: {
        time: flight['chiều_đi'].giờ_hạ_cánh,
        airport: flight['chiều_đi'].nơi_đến,
        city: getCityName(flight['chiều_đi'].nơi_đến),
        date: flight['chiều_đi'].ngày_hạ_cánh,
      },
      return: flight['chiều_về'] ? {
        departure: {
          time: flight['chiều_về'].giờ_cất_cánh,
          airport: flight['chiều_về'].nơi_đi,
          city: getCityName(flight['chiều_về'].nơi_đi),
          date: flight['chiều_về'].ngày_cất_cánh,
          stops: parseInt(flight['chiều_về'].số_điểm_dừng),
        },
        arrival: {
          time: flight['chiều_về'].giờ_hạ_cánh,
          airport: flight['chiều_về'].nơi_đến,
          city: getCityName(flight['chiều_về'].nơi_đến),
          date: flight['chiều_về'].ngày_hạ_cánh,
        },
        ticketClass: flight['chiều_về'].loại_vé,
        stops: parseInt(flight['chiều_về'].số_điểm_dừng),
        stopInfo: flight['chiều_về'].điểm_dừng_1 ? {
          stop1: flight['chiều_về'].điểm_dừng_1,
          waitTime: flight['chiều_về'].thời_gian_chờ,
        } : undefined,
        landingTime: flight['chiều_về'].giờ_hạ_cánh,
        landingDate: flight['chiều_về'].ngày_hạ_cánh,
      } : undefined,
      duration: formatDuration(flight['chiều_đi'].thời_gian_bay),
      price: parseInt(flight.thông_tin_chung.giá_vé),
      currency: 'VND',
      aircraft: 'Airbus A320',
      availableSeats: parseInt(flight.thông_tin_chung.số_ghế_còn),
      bookingKey: flight['chiều_đi'].BookingKey,
      bookingKeyReturn: flight['chiều_về']?.BookingKey,
      new_flight_arr_no: flight['chiều_về']?.số_hiệu_máy_bay,
      new_flight_no: flight['chiều_đi'].số_hiệu_máy_bay,
      ticketClass: flight['chiều_đi'].loại_vé,
      baggageType: flight.thông_tin_chung.hành_lý_vna,
      stopInfo: flight['chiều_đi'].điểm_dừng_1 ? {
        stop1: flight['chiều_đi'].điểm_dừng_1,
        waitTime: flight['chiều_đi'].thời_gian_chờ,
      } : undefined,
      landingTime: flight['chiều_đi'].giờ_hạ_cánh,
      landingDate: flight['chiều_đi'].ngày_hạ_cánh,
    }));
  } catch (error) {
    console.error('VietJet API error:', error);
    throw error;
  }
};

export const fetchVietnamAirlinesFlights = async (searchData: SearchFormData): Promise<VNAFlightsResult> => {
  if (!searchData.departureDate) return { vnaFlights: [], otherFlights: [] };

  const requestBody = {
    dep0: searchData.from,
    arr0: searchData.to,
    depdate0: formatDate(searchData.departureDate),
    depdate1: searchData.returnDate ? formatDate(searchData.returnDate) : '',
    activedVia: '0,1',
    activedIDT: 'ADT,VFR',
    adt: searchData.passengers.toString(),
    chd: '0',
    inf: '0',
    page: '1',
    sochieu: searchData.tripType === 'round_trip' ? 'RT' : 'OW',
    filterTimeSlideMin0: '5',
    filterTimeSlideMax0: '2355',
    filterTimeSlideMin1: '5',
    filterTimeSlideMax1: '2355',
    session_key: ''
  };

  console.log('Calling Vietnam Airlines API with:', requestBody);

  try {
    const response = await fetch('https://apilive.hanvietair.com/vna/check-ve-v3', {
      method: 'POST',
      headers: {
        'accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Vietnam Airlines API error: ${response.status}`);
    }

    const data: VNAFlightResponse = await response.json();
    console.log('Vietnam Airlines API response:', data);

    if (data.status_code !== 200 || !data.body) {
      return { vnaFlights: [], otherFlights: [] };
    }

    return parseVNAData(data);
  } catch (error) {
    console.error('Vietnam Airlines API error:', error);
    throw error;
  }
}


const parseVNAData = (data: VNAFlightResponse): VNAFlightsResult => {
    const vnaFlights: Flight[] = [];
    const otherFlights: OtherAirlineFlight[] = [];

    data.body.forEach((flight, index) => {
      const airlineCode = flight.chiều_đi.hãng;
      
      if (airlineCode === 'VNA') {
        // VNA flight
        vnaFlights.push({
          id: `vna-${flight.chiều_đi.id}-${index}`,
          airline: 'VNA' as const,
          flightNumber: `VN${flight.chiều_đi.id}`,
          departure: {
            time: flight.chiều_đi.giờ_cất_cánh,
            airport: flight.chiều_đi.nơi_đi,
            city: getCityName(flight.chiều_đi.nơi_đi),
            date: flight.chiều_đi.ngày_cất_cánh,
            stops: parseInt(flight.chiều_đi.số_điểm_dừng),
          },
          arrival: {
            time: flight.chiều_đi.giờ_hạ_cánh,
            airport: flight.chiều_đi.nơi_đến,
            city: getCityName(flight.chiều_đi.nơi_đến),
            date: flight.chiều_đi.ngày_hạ_cánh,
          },
          return: flight.chiều_về ? {
            departure: {
              time: flight.chiều_về.giờ_cất_cánh,
              airport: flight.chiều_về.nơi_đi,
              city: getCityName(flight.chiều_về.nơi_đi),
              date: flight.chiều_về.ngày_cất_cánh,
              stops: parseInt(flight.chiều_về.số_điểm_dừng),
            },
            arrival: {
              time: flight.chiều_về.giờ_hạ_cánh,
              airport: flight.chiều_về.nơi_đến,
              city: getCityName(flight.chiều_về.nơi_đến),
              date: flight.chiều_về.ngày_hạ_cánh,
            },
            ticketClass: flight.chiều_về.loại_vé,
            stops: parseInt(flight.chiều_về.số_điểm_dừng),
            stopInfo: flight.chiều_về.điểm_dừng_1 ? {
              stop1: flight.chiều_về.điểm_dừng_1,
              waitTime: flight.chiều_về.thời_gian_chờ,
            } : undefined,
            landingTime: flight.chiều_về.giờ_hạ_cánh,
            landingDate: flight.chiều_về.ngày_hạ_cánh,
          } : undefined,
          duration: formatDuration(flight.chiều_đi.thời_gian_bay),
          price: parseInt(flight.thông_tin_chung.giá_vé),
          currency: 'VND',
          aircraft: 'Boeing 787',
          availableSeats: parseInt(flight.thông_tin_chung.số_ghế_còn),
          ticketClass: flight.chiều_đi.loại_vé,
          baggageType: flight.thông_tin_chung.hành_lý_vna,
          stopInfo: flight.chiều_đi.điểm_dừng_1 ? {
            stop1: flight.chiều_đi.điểm_dừng_1,
            waitTime: flight.chiều_đi.thời_gian_chờ,
          } : undefined,
          landingTime: flight.chiều_đi.giờ_hạ_cánh,
          landingDate: flight.chiều_đi.ngày_hạ_cánh,
        });
      } else if (AIRLINE_NAMES[airlineCode]) {
        // Other airline flight
        otherFlights.push({
          id: `other-${airlineCode}-${flight.chiều_đi.id}-${index}`,
          miniFares: flight.thông_tin_chung?.miniFares ?? '',
          airline: airlineCode,
          airlineName: AIRLINE_NAMES[airlineCode],
          departure: {
            time: flight.chiều_đi.giờ_cất_cánh,
            airport: flight.chiều_đi.nơi_đi,
            city: getCityName(flight.chiều_đi.nơi_đi),
            date: flight.chiều_đi.ngày_cất_cánh,
            stops: parseInt(flight.chiều_đi.số_điểm_dừng),
          },
          arrival: {
            time: flight.chiều_đi.giờ_hạ_cánh,
            airport: flight.chiều_đi.nơi_đến,
            city: getCityName(flight.chiều_đi.nơi_đến),
            date: flight.chiều_đi.ngày_hạ_cánh,
          },
          return: flight.chiều_về ? {
            departure: {
              time: flight.chiều_về.giờ_cất_cánh,
              airport: flight.chiều_về.nơi_đi,
              city: getCityName(flight.chiều_về.nơi_đi),
              date: flight.chiều_về.ngày_cất_cánh,
              stops: parseInt(flight.chiều_về.số_điểm_dừng),
            },
            arrival: {
              time: flight.chiều_về.giờ_hạ_cánh,
              airport: flight.chiều_về.nơi_đến,
              city: getCityName(flight.chiều_về.nơi_đến),
              date: flight.chiều_về.ngày_hạ_cánh,
            },
            ticketClass: flight.chiều_về.loại_vé,
            stops: parseInt(flight.chiều_về.số_điểm_dừng),
            stopInfo: flight.chiều_về.điểm_dừng_1 ? {
              stop1: flight.chiều_về.điểm_dừng_1,
              waitTime: flight.chiều_về.thời_gian_chờ,
            } : undefined,
            landingTime: flight.chiều_về.giờ_hạ_cánh,
            landingDate: flight.chiều_về.ngày_hạ_cánh,
          } : undefined,
          duration: formatDuration(flight.chiều_đi.thời_gian_bay),
          price: parseInt(flight.thông_tin_chung.giá_vé),
          currency: 'VND',
          availableSeats: parseInt(flight.thông_tin_chung.số_ghế_còn),
          ticketClass: flight.chiều_đi.loại_vé,
          stopInfo: flight.chiều_đi.điểm_dừng_1 ? {
            stop1: flight.chiều_đi.điểm_dừng_1,
            waitTime: flight.chiều_đi.thời_gian_chờ,
          } : undefined,
          landingTime: flight.chiều_đi.giờ_hạ_cánh,
          landingDate: flight.chiều_đi.ngày_hạ_cánh,
        });
      }
    });

    return { vnaFlights, otherFlights };
};

/** Default VNA passenger type: VFR from Korea, ADT from Vietnam (only ADT allowed). */
export const KOREAN_AIRPORT_CODES = ['ICN', 'PUS', 'TAE'];
export const getDefaultPtcCode = (from: string): 'VFR' | 'ADT' =>
  KOREAN_AIRPORT_CODES.includes(from) ? 'VFR' : 'ADT';

/** VNA V5 keeps every segment and the complete selected fare option. */
export const fetchVNAFlightsV5 = async (searchData: SearchFormData): Promise<Flight[]> => {
  if (!searchData.departureDate) return [];
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const isRT = searchData.tripType === 'round_trip' && !!searchData.returnDate;
  const fromKorea = KOREAN_AIRPORT_CODES.includes(searchData.from);
  const ptc = fromKorea ? (searchData.ptcCode || 'VFR') : 'ADT';
  const requestBody: Record<string, unknown> = {
    trip_type: isRT ? 'RT' : 'OW',
    origin: searchData.from,
    destination: searchData.to,
    depart_date: ymd(searchData.departureDate),
    return_date: isRT ? ymd(searchData.returnDate as Date) : '',
    adult: searchData.passengers,
    child: 0,
    infant: 0,
    cabin_class: 'Y',
    ptc_code: ptc,
  };
  const response = await fetch('https://apilive.hanvietair.com/vna/check-ve-v5', {
    method: 'POST',
    headers: { accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });
  if (!response.ok) throw new Error(`Vietnam Airlines v5 API error: ${response.status}`);
  const data: { status_code: number; body: VnaItineraryV5[] } = await response.json();
  if (data.status_code !== 200 || !Array.isArray(data.body)) return [];
  // Stamp every flight with the ptc_code used by this search so downstream
  // flows (hold ticket) reuse the exact same type without user re-selection.
  return parseVnaV5(data.body, ptc, getCityName);
};
