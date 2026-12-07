"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Loads data with fn(). The previous data is kept while reloading, and an older, slower answer
// can never overwrite a newer one (this used to happen when filters changed quickly).
export function useApi(fn, deps = []) {
  const [s, setS] = useState({ data: null, error: "", loading: true });
  const seq = useRef(0);
  const run = useCallback(() => {
    const id = ++seq.current;
    setS((x) => ({ ...x, loading: true, error: "" }));
    Promise.resolve()
      .then(fn)
      .then((data) => { if (id === seq.current) setS({ data, error: "", loading: false }); })
      .catch((e) => {
        if (id === seq.current) setS((x) => ({ data: x.data, error: e?.message || "Алдаа гарлаа.", loading: false }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    run();
    return () => { seq.current++; }; // ignore answers that arrive after the page changed
  }, [run]);
  return { ...s, reload: run };
}

// Waits until a value stops changing (e.g. typing a price) before using it.
export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
