import { ISignupDto } from "./dto/authentication.dto";
import User from "../../DB/model/user.model";
import jwt from "jsonwebtoken";
import { comparePassword, hashPassword } from "../../common/utlis/hash";
import { OAuth2Client } from "google-auth-library";
import notificationService from "../notification/notification.service";
import { getRequiredEnv } from "../../common/utlis/environment";
import { sendEmail } from "../../common/utlis/send-email";
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const isMissingEmailConfiguration = (error: unknown) =>
  error instanceof Error &&
  (error.message === "Missing required environment variable: EMAIL_USER" ||
    error.message === "Missing required environment variable: EMAIL_PASS");
export class AuthenticationService {
  constructor() {}
  resendConfirmEmail = async (data: { email: string }) => {
    const user = await User.findOne({ email: data.email });
    if (!user) {
      throw new Error("User not found!");
    }
    if (user.confirmEmail) {
      throw new Error("Email already confirmed!");
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.otp = otp;
    user.otpExpireTime = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendEmail({
      to: data.email,
      subject: "Confirm your SocialApp account",
      html: `<h2>SocialApp Email Confirmation</h2><p>Your new OTP code is: <strong>${otp}</strong></p>`,
    });
    return { message: "Confirmation OTP sent successfully" };
  };
  signup = async (data: ISignupDto) => {
    const username = data.username || data.email?.split("@")[0] || "User";

    const existingUser = await User.findOne({ email: data.email });
    if (existingUser) {
      throw new Error("Email already exists!");
    }
    const hashedPassword = await hashPassword(data.password);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const newUser = (await User.create({
      username: username,
      email: data.email,
      password: hashedPassword,
      phone: String(data.phone),
      otp,
      confirmEmail: false,
    })) as any;

    let emailSent = true;
    try {
      await sendEmail({
        to: data.email,
        subject: "Confirm your SocialApp account",
        html: `<h2>SocialApp Email Confirmation</h2><p>Your OTP code is: <strong>${otp}</strong></p>`,
      });
    } catch (error) {
      if (!isMissingEmailConfiguration(error)) {
        throw error;
      }
      emailSent = false;
    }

    return {
      message: emailSent
        ? "User registered successfully. Please check your email to confirm."
        : "User saved, but the confirmation email was not sent because email settings are missing.",
      userId: newUser._id,
      emailSent,
    };
  };
  confirmEmail = async (data: { email: string; otp: string }) => {
    const { email, otp } = data;
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("User not found!");
    }
    if (user.confirmEmail) {
      throw new Error("Email already confirmed!");
    }
    if (user.otp !== otp) {
      throw new Error("Invalid OTP Code!");
    }
    await User.findOneAndUpdate(
      { email },
      { confirmEmail: true, $unset: { otp: "" } },
    );

    return { message: "Email confirmed successfully" };
  };
  login = async (data: { email: string; password: string }) => {
    const user = await User.findOne({ email: data.email });
    if (!user) {
      throw new Error("Invalid email or password!");
    }
    if (!user.confirmEmail) {
      throw new Error("Please confirm your email first!");
    }
    const isMatch = await comparePassword(data.password, user.password);
    if (!isMatch) {
      throw new Error("Invalid email or password!");
    }
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role },
      getRequiredEnv("TOKEN_SIGNIN_SECRET_KEY"),
      { expiresIn: "1d" },
    );

    const refreshToken = jwt.sign(
      { userId: user._id, role: user.role },
      getRequiredEnv("REFRESH_TOKEN_SECRET_KEY"),
      { expiresIn: "7d" },
    );

    return { message: "Logged in successfully", accessToken, refreshToken };
  };
  refreshToken = async (token: string) => {
    if (!token) {
      throw new Error("Refresh token is required!");
    }
    const secretKey = getRequiredEnv("REFRESH_TOKEN_SECRET_KEY");

    const decoded = jwt.verify(token, secretKey) as unknown as {
      userId: string;
      role: string;
    };

    const accessToken = jwt.sign(
      { userId: decoded.userId, role: decoded.role },
      getRequiredEnv("TOKEN_SIGNIN_SECRET_KEY"),
      { expiresIn: "1d" },
    );

    return { message: "Token refreshed successfully!", accessToken };
  };
  forgotPassword = async (data: { email: string }) => {
    const { email } = data;
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("User not found!");
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpireTime = new Date(Date.now() + 10 * 60 * 1000);
    user.otp = otp;
    user.otpExpireTime = otpExpireTime;
    await user.save();
    await sendEmail({
      to: email,
      subject: "Reset your SocialApp password",
      html: `<h2>SocialApp Password Reset</h2><p>Your OTP code is: <strong>${otp}</strong></p><p>This code expires in 10 minutes.</p>`,
    });
    return {
      message:
        "OTP sent to your email successfully. Please check it to reset password.",
    };
  };
  resetPassword = async (data: {
    email: string;
    otp: string;
    password: string;
  }) => {
    const { email, otp, password } = data;
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error("User not found!");
    }

    if (!user.otp || user.otp !== otp) {
      throw new Error("Invalid OTP Code!");
    }
    if (user.otpExpireTime && new Date() > user.otpExpireTime) {
      throw new Error("OTP has expired!");
    }
    const hashedPassword = await hashPassword(password);
    await User.findOneAndUpdate(
      { email },
      {
        password: hashedPassword,
        $unset: { otp: "", otpExpireTime: "" },
      },
    );

    return { message: "Password reset successfully" };
  };
  googleLogin = async (data: { idToken: string }) => {
    const { idToken } = data;
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID as string,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new Error("Invalid Google Token!");
    }
    const { email, name, picture } = payload;
    let user = await User.findOne({ email });
    if (!user) {
      const generatedUsername = name || email.split("@")[0] || "User";
      user = await User.create({
        username: generatedUsername,
        email,
        password: Math.random().toString(36).slice(-8),
        confirmEmail: true,
        phone: "00000000000",
      });
    }
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role },
      getRequiredEnv("TOKEN_SIGNIN_SECRET_KEY"),
      { expiresIn: "1d" },
    );

    const refreshToken = jwt.sign(
      { userId: user._id, role: user.role },
      getRequiredEnv("REFRESH_TOKEN_SECRET_KEY"),
      { expiresIn: "7d" },
    );

    return { message: "Google login successful", accessToken, refreshToken };
  };
  logout = async (userId: string, fcmToken?: string) => {
    await User.findByIdAndUpdate(userId, {
      changeCredentialsTime: new Date(),
    });
    if (fcmToken) {
      await notificationService.removeFcmToken(userId, fcmToken);
    }
    return { message: "Logged out successfully!" };
  };
} 

export default new AuthenticationService();
