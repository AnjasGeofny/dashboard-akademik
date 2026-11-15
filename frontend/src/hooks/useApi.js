import { useEffect, useState, useCallback } from "react";
import { api } from "../services/api";
export default function useApi(path) {
  const [state, setState] = useState({
      path: null,
      data: null,
      error: null,
      loading: true,
    }),
    [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setState({ path, revision, data, error: null, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ path, revision, data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [path, revision]);
  return {
    ...(state.path === path && state.revision === revision
      ? state
      : { data: null, error: null, loading: !!path }),
    reload,
  };
}
