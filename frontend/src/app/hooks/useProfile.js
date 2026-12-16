"use client";
import { useState, useEffect } from "react";

export function useProfile() {
  const [profile, setProfile] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("userProfile");
    if (stored) setProfile(JSON.parse(stored));
    setLoaded(true);
  }, []);

  function saveProfile(data) {
    localStorage.setItem("userProfile", JSON.stringify(data));
    setProfile(data);
  }

  function clearProfile() {
    localStorage.removeItem("userProfile");
    setProfile(null);
  }

  return { profile, saveProfile, clearProfile, loaded };
}
