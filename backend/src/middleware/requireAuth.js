import { getAuth } from "firebase-admin/auth";
import firebaseApp from "../firebaseAdmin.js";

export const requireAuth = async (req, res, next) => {
  if (!firebaseApp) {
    return res.status(503).json({
      message: "Firebase authentication is not configured on the server",
    });
  }

  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Unauthorized - token missing",
    });
  }

  const token = authorization.slice(7);

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized - token missing",
    });
  }

  try {
    const decodedToken = await getAuth(firebaseApp).verifyIdToken(token);

    req.user = decodedToken;

    next();
  } catch (error) {
    console.error("Authentication failed:", error.code);

    return res.status(401).json({
      message: "Unauthorized - invalid token",
    });
  }
};
