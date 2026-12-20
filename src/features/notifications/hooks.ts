
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../../shared/components/ui";
import { useLanguage } from "../../shared/i18n/LanguageContext";
import * as notifApi from "./api";
export const useNotifications = (page: number, unreadOnly: boolean) =>
  useQuery({
    queryKey: ["notifications", page, unreadOnly],
    queryFn: () => notifApi.listNotifications(page, unreadOnly),
    // Match the unread-count poll so a new notification appears in
    // the open list without a manual page refresh.
    refetchInterval: 15000,
  });
export const useUnreadCount = () =>
  useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: notifApi.unreadCount,
    refetchInterval: 15000,
    // Keep polling while the tab is in the background so a new
    // notification can still pop up on the laptop.
    refetchIntervalInBackground: true,
  });

/**
 * Asks for browser-notification permission once, then watches the
 * unread count: any increase after the first (baseline) value means
 * a new notification arrived, so it shows a laptop/browser
 * notification (plus an in-app toast as a fallback when permission
 * was denied). Clicking the browser notification opens the
 * notifications page. Works while the dashboard tab is open.
 */
export function useBrowserNotificationAlerts(unreadCount: number | undefined) {
  const navigate = useNavigate();
  const toast = useToast();
  const { t, lang, dir } = useLanguage();
  const previous = useRef<number | null>(null);
  const permissionAsked = useRef(false);

  useEffect(() => {
    if (permissionAsked.current) return;
    permissionAsked.current = true;
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (unreadCount === undefined) return;
    const before = previous.current;
    previous.current = unreadCount;
    if (before === null || unreadCount <= before) return;

    const arrived = unreadCount - before;
    notifApi
      .listNotifications(1, true)
      .then((page) => page.data[0])
      .catch(() => undefined)
      .then((latest) => {
        const title = latest?.title ?? t("notif.new");
        const extra = arrived > 1 ? t("notif.moreNew", { count: arrived - 1 }) : "";
        const body = `${latest?.body ?? t("notif.arrived")}${extra}`;
        toast(`${title}: ${body}`);
        if ("Notification" in window && Notification.permission === "granted") {
          const notification = new Notification(title, {
            body,
            tag: latest?.id ?? "admin-notification",
            dir,
            lang,
          });
          notification.onclick = () => {
            window.focus();
            navigate("/notifications");
            notification.close();
          };
        }
      });
  }, [unreadCount, navigate, toast, t, lang, dir]);
}

export function useNotificationActions() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["notifications"] });
  return {
    markRead: useMutation({ mutationFn: notifApi.markRead, onSuccess: invalidate }),
    markAllRead: useMutation({ mutationFn: notifApi.markAllRead, onSuccess: invalidate }),
  };
}
