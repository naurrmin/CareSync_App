import { findUserById, type PublicUser } from "@/lib/auth";
import { listBookingsForUser, type Booking } from "@/lib/store";

export type BookingView = {
  ref: string;
  name: string;
  phone: string;
  doctorName: string;
  date: string;
  time: string;
  reason: string;
  email?: string;
  status: "booked" | "checked-in" | "completed";
  queueNo?: number;
  createdAt: string;
  emiratesIdMasked: string;
};

export type MePayload = {
  user: PublicUser;
  bookings: BookingView[];
  stats: { totalVisits: number; upcoming: number; checkedIn: number; completed: number };
};

/** Booking fields fine to show back to the account owner. */
function publicBooking(b: Booking): BookingView {
  const { emiratesId, ...rest } = b;
  return {
    ...rest,
    emiratesIdMasked: emiratesId
      ? emiratesId.slice(0, 8) + "•".repeat(Math.max(0, emiratesId.length - 8))
      : "",
  };
}

/** Full profile payload for one account (shared by /api/auth/me and /profile). */
export async function getMePayload(userId: string): Promise<MePayload | null> {
  const user = await findUserById(userId);
  if (!user) return null;
  const { passwordSalt: _s, passwordHash: _h, ...publicUser } = user;
  const bookings = await listBookingsForUser(publicUser.phone, publicUser.email);
  return {
    user: publicUser,
    bookings: bookings.map(publicBooking),
    stats: {
      totalVisits: bookings.length,
      upcoming: bookings.filter((b) => b.status === "booked").length,
      checkedIn: bookings.filter((b) => b.status === "checked-in").length,
      completed: bookings.filter((b) => b.status === "completed").length,
    },
  };
}
