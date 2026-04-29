import { getFirestore } from "firebase/firestore";
import { useMemo } from "react";
import useFireBase from "./useFireBase";

export default function useDB() {
  const { firebaseApp } = useFireBase();
  return useMemo(() => getFirestore(firebaseApp), [firebaseApp]);
}
