/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  output: "export",
  images: { unoptimized: true },
  allowedDevOrigins: ["10.18.130.255"],
};

export default nextConfig;
