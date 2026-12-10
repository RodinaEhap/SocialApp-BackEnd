import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User from "../DB/model/user.model";
import { getRequiredEnv } from "../common/utlis/environment";
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: string;
      };
    }
  }
}

export type AuthPayload = {
  userId: string;
  role: string;
  iat?: number;
};

export const verifyAuthToken = async (
  token: string,
): Promise<AuthPayload> => {
  const secretKey = getRequiredEnv("TOKEN_SIGNIN_SECRET_KEY");
  const decoded = jwt.verify(token, secretKey) as AuthPayload;
  const user = await User.findById(decoded.userId);
  if (!user) {
    throw new Error("User not found!");
  }
  if (
    user.changeCredentialsTime &&
    decoded.iat &&
    decoded.iat * 1000 < user.changeCredentialsTime.getTime()
  ) {
    throw new Error("Token expired due to logout! Please login again!");
  }
  return decoded;
};

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res
        .status(401)
        .json({ message: "Access denied. No token provided!!!!!" });
      return;
    }
    const token = authHeader.split(" ")[1];
    if (!token) {
      res.status(401).json({ message: "Access denied. Token missing!!!!!" });
      return;
    }
    const decoded = await verifyAuthToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid or expired token!!!!", error });
  }
};
