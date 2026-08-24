import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { useAppDispatch } from "../../lib/hook";
import { setUser, setLogout } from "../../features/auth/authSlice";
import { saveUserToFirestore } from "../../services/userService";

export default function AuthProvider({ children }) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        const displayName =
          currentUser.displayName ||
          (currentUser.email ? currentUser.email.split("@")[0] : "User");

        const photoURL =
          currentUser.photoURL ||
          `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1a73e8&color=fff&bold=true&size=128`;

        const authProvider =
          currentUser.providerData && currentUser.providerData[0]?.providerId === "google.com"
            ? "google"
            : "email";

        // Dispatch Redux state IMMEDIATELY so navbar & profile render instantly
        dispatch(
          setUser({
            uid: currentUser.uid,
            email: currentUser.email,
            displayName,
            photoURL,
            authProvider,
            emailVerified: currentUser.emailVerified,
            phoneNumber: currentUser.phoneNumber || "",
            createdAt: currentUser.metadata?.creationTime || new Date().toISOString(),
          })
        );

        // Async sync with Cloud Firestore in the background
        saveUserToFirestore(currentUser, { displayName, photoURL, authProvider })
          .then((fsUser) => {
            if (fsUser && fsUser.displayName) {
              dispatch(
                setUser({
                  uid: currentUser.uid,
                  email: currentUser.email,
                  displayName: fsUser.displayName || displayName,
                  photoURL: fsUser.photoURL || photoURL,
                  authProvider: fsUser.authProvider || authProvider,
                  emailVerified: currentUser.emailVerified,
                  phoneNumber: fsUser.phoneNumber || currentUser.phoneNumber || "",
                  createdAt: fsUser.createdAt || currentUser.metadata?.creationTime || new Date().toISOString(),
                })
              );
            }
          })
          .catch((err) => console.warn("Firestore sync info:", err));
      } else {
        dispatch(setLogout());
      }
    });

    return () => unsubscribe();
  }, [dispatch]);

  return children;
}