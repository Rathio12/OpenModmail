import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { parseFilters, serializeFilters, type FilterState } from "./filters";

/** Filter state stored in the URL query string so views are shareable and survive reloads. */
export function useFilterParams(defaults: Partial<FilterState> = {}) {
  const [params, setParams] = useSearchParams();
  const defaultsKey = JSON.stringify(defaults);
  const stableDefaults = useMemo(
    () => JSON.parse(defaultsKey) as Partial<FilterState>,
    [defaultsKey],
  );
  const filters = useMemo(() => parseFilters(params, stableDefaults), [params, stableDefaults]);
  const setFilters = useCallback(
    (next: Partial<FilterState>) => {
      setParams(
        (prev) =>
          serializeFilters({ ...parseFilters(prev, stableDefaults), ...next }, stableDefaults),
        { replace: true },
      );
    },
    [setParams, stableDefaults],
  );
  return { filters, setFilters, search: params.toString() };
}
