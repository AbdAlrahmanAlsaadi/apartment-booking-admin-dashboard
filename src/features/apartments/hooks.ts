
import { useQuery } from "@tanstack/react-query";
import * as aptApi from "./api";
export const useApartments = (q: aptApi.ApartmentsQuery, paused = false) =>
  useQuery({
    queryKey: ["apartments", q],
    queryFn: () => aptApi.listApartments(q),
    refetchInterval: paused ? false : 30000,
  });
export const useAllApartments = () =>
  useQuery({
    queryKey: ["apartments", "all"],
    queryFn: aptApi.listAllApartments,
    refetchInterval: 30000,
  });
