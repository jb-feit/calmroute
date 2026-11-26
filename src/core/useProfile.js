import { useEffect, useState } from "react";
import { load, save } from "./storage";
import { emptyProfile } from "./profile";
import { pushProfile } from "./sync";

const KEY = "calmroute.profile";

export function useProfile() {
  const [profile, setProfile] = useState(emptyProfile);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    load(KEY, emptyProfile).then((p) => {
      setProfile({ ...emptyProfile, ...p });
      setLoaded(true);
    });
  }, []);
  const saveProfile = async (p) => {
    setProfile(p);
    await save(KEY, p);
    pushProfile(p); // no-op unless signed in and backup is on
  };
  return { profile, loaded, saveProfile };
}
