
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as bookingsApi from "./api";
export const useBookings = (q: bookingsApi.BookingsQuery, paused = false) =>
  useQuery({
    queryKey: ["bookings", q],
    queryFn: () => bookingsApi.listBookings(q),
    // Live booking changes, paused during search/dialog interaction.
    refetchInterval: paused ? false : 20000,
  });
export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) => bookingsApi.cancelBooking(v.id, v.reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["bookings"] }); qc.invalidateQueries({ queryKey: ["stats"] }); },
  });
}
