// client/src/lib/useFetch.js
import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "./api";

// Small hook for GET requests: returns { data, loading, error, reload }
export function useFetch(url) {
  const [result, setResult] = useState({ data: null, error: "", key: null });
  const [version, setVersion] = useState(0);

  // A new key means "this exact request has not finished yet"
  const key = `${url}#${version}`;

  useEffect(() => {
    let ignore = false; // stops old requests from overwriting newer ones

    api
      .get(url)
      .then((res) => {
        if (!ignore) setResult({ data: res.data, error: "", key });
      })
      .catch((err) => {
        if (!ignore) setResult({ data: null, error: errorMessage(err), key });
      });

    return () => {
      ignore = true;
    };
  }, [url, key]);

  // Calling reload() changes the key, which runs the effect again
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return {
    data: result.data,
    error: result.error,
    loading: result.key !== key,
    reload,
  };
}
