import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import axios from "axios";
import RecipeBook from "./components/RecipeBook.jsx";

import { auth, isFirebaseConfigured } from "./firebase/firebase.js";

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [backendMessage, setBackendMessage] = useState("");

  // Lyssna på ändringar i inloggningsstatus
  useEffect(() => {
    if (!auth) {
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      setBackendMessage("");
    });

    return () => unsubscribe();
  }, []);

  // Registrera eller logga in
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!auth) {
      setError("Firebase authentication is not configured in frontend/.env.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }

      setPassword("");
    } catch (err) {
      setError(`Authentication failed: ${err.code || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Logga ut
  const handleLogout = async () => {
    try {
      setError("");
      await signOut(auth);
      setBackendMessage("");
    } catch (err) {
      setError(err.message);
    }
  };

  // Testa ett autentiserat anrop till Express
  const testBackend = async () => {
    try {
      setError("");
      setBackendMessage("");

      const token = await user.getIdToken();

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/auth-check`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      setBackendMessage(`${response.data.message} UID: ${response.data.uid}`);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    }
  };

  if (authLoading) {
    return <main className="container">Loading...</main>;
  }

  return (
    <main className="container">
      <h1>Recipe Book</h1>
      <p>Welcome to your digital recipe book!</p>

      {error && <p className="error">{error}</p>}

      {!user ? (
        <section className="panel">
          <h2>{isRegistering ? "Register" : "Login"}</h2>
          {!isFirebaseConfigured && (
            <p className="muted">
              Firebase authentication is not configured yet (add your Firebase
              keys to <code>frontend/.env</code> to enable login). You can still
              browse all public recipes below.
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            <button type="submit" disabled={loading}>
              {loading
                ? "Please wait..."
                : isRegistering
                  ? "Create account"
                  : "Login"}
            </button>
          </form>

          <button
            className="secondary"
            type="button"
            onClick={() => {
              setIsRegistering(!isRegistering);
              setError("");
            }}
          >
            {isRegistering
              ? "Already have an account? Login"
              : "No account? Register"}
          </button>
        </section>
      ) : (
        <section className="panel">
          <h2>Welcome!</h2>
          <p>Logged in as: {user.email}</p>

          <button onClick={testBackend}>Test backend authentication</button>

          {backendMessage && <p className="success">{backendMessage}</p>}

          <button className="secondary" onClick={handleLogout}>
            Logout
          </button>
        </section>
      )}

      <RecipeBook user={user} />
    </main>
  );
}

export default App;
