import "server-only";
import { v2 as cloudinary } from "cloudinary";

export function getCloudinary() {
  try {
    const url = new URL(process.env.CLOUDINARY_URL || "");
    if (
      url.protocol !== "cloudinary:" ||
      url.hostname !== "dnfj9dlxr" ||
      !/^\d+$/.test(url.username) ||
      !url.password ||
      url.password.includes("your_")
    )
      return null;
    cloudinary.config({
      cloud_name: url.hostname,
      api_key: decodeURIComponent(url.username),
      api_secret: decodeURIComponent(url.password),
      secure: true,
    });
    return cloudinary;
  } catch {
    return null;
  }
}
