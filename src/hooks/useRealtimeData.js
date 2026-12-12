import { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { db } from '../firebase/config';

export function useRealtimeObject(path, fallbackValue = {}) {
  const [data, setData] = useState(fallbackValue);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!path || typeof path !== 'string') {
      setData(fallbackValue);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const dbRef = ref(db, path);
    const unsubscribe = onValue(
      dbRef,
      (snapshot) => {
        if (snapshot.exists() && typeof snapshot.val() === 'object') {
          setData(snapshot.val());
        } else {
          setData(fallbackValue);
        }
        setLoading(false);
      },
      (err) => {
        console.error(`Firebase object error at "${path}":`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [path]);

  return { data, loading, error };
}

export function useRealtimeList(path, fallbackValue = [], options = {}) {
  const { onlyPublished = false } = options;
  const [items, setItems] = useState(Array.isArray(fallbackValue) ? fallbackValue : []);
  const [loading, setLoading] = useState(Boolean(path));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!path || typeof path !== 'string') {
      setItems(Array.isArray(fallbackValue) ? fallbackValue : []);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const dbRef = ref(db, path);
    const unsubscribe = onValue(
      dbRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          setItems(Array.isArray(fallbackValue) ? fallbackValue : []);
          setLoading(false);
          return;
        }

        const raw = snapshot.val();
        let list = Array.isArray(raw)
          ? raw
              .map((val, index) => (val && typeof val === 'object' ? { id: String(index), ...val } : null))
              .filter(Boolean)
          : raw && typeof raw === 'object'
          ? Object.entries(raw).map(([id, val]) =>
              val && typeof val === 'object' ? { id, ...val } : { id, value: val }
            )
          : [];

        if (onlyPublished) {
          list = list.filter((item) => item.published !== false);
        }

        setItems(list);
        setLoading(false);
      },
      (err) => {
        console.error(`Firebase list error at "${path}":`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [path, onlyPublished]);

  return { items, loading, error };
}

export default useRealtimeObject;