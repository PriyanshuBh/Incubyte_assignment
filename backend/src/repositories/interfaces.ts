import {
  BookingWithEvent,
  EventRecord,
  EventSearchFilters,
  Role,
  UserRecord,
} from '../domain/types';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(data: CreateUserInput): Promise<UserRecord>;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface IEventRepository {
  create(data: CreateEventInput): Promise<EventRecord>;
  findById(id: string): Promise<EventRecord | null>;
  findByCode(eventCode: string): Promise<EventRecord | null>;
  findUpcoming(now: Date): Promise<EventRecord[]>;
  findAll(): Promise<EventRecord[]>;
  search(filters: EventSearchFilters, now: Date): Promise<EventRecord[]>;
  update(id: string, data: UpdateEventInput): Promise<EventRecord | null>;
  delete(id: string): Promise<boolean>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
}

export interface IBookingRepository {
  bookTicketsAtomically(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingWithEvent>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingAtomically(
    bookingId: string,
    userId: string,
    now: Date,
  ): Promise<BookingWithEvent>;
}
