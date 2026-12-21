import { useQuery } from "@tanstack/react-query";
import { listRoles, listStaff, listTeams } from "../../api/admin";
import { qk } from "../../api/queryKeys";

export const useStaffList = () => useQuery({ queryKey: qk.staff, queryFn: listStaff });
export const useTeamList = () => useQuery({ queryKey: qk.teams, queryFn: listTeams });
export const useRolesQuery = () => useQuery({ queryKey: qk.roles, queryFn: listRoles });
