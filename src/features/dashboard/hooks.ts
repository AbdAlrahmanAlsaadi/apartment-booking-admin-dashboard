import { useQuery } from "@tanstack/react-query";
import { getApartmentsOverview, getBookingStatusCounts, getPendingUsers, getStats, getUnreadCount, getUserStatusCounts } from "./api";

// Live overview data refreshes in the background. Polling pauses while
// the admin is interacting with a modal so the page does not shift
// underneath the dialog.
const live = (paused = false, interval = 20000) => ({
  refetchInterval: paused ? false as const : interval,
});

export const useStats = (paused = false) => useQuery({ queryKey: ["stats"], queryFn: getStats, ...live(paused) });
export const usePendingUsers = (paused = false) => useQuery({ queryKey: ["users", "pending-preview"], queryFn: getPendingUsers, ...live(paused) });
export const useUserStatusCounts = (paused = false) => useQuery({ queryKey: ["users", "status-counts"], queryFn: getUserStatusCounts, ...live(paused) });
export const useApartmentsOverview = (paused = false) => useQuery({ queryKey: ["apartments", "overview"], queryFn: getApartmentsOverview, ...live(paused, 30000) });
export const useBookingStatusCounts = (paused = false) => useQuery({ queryKey: ["bookings", "status-counts"], queryFn: getBookingStatusCounts, retry: false, ...live(paused) });
export const useUnread = (paused = false) => useQuery({ queryKey: ["notifications", "unread-count"], queryFn: getUnreadCount, ...live(paused, 15000) });
