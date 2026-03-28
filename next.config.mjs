/** @type {import('next').NextConfig} */
const nextConfig = {
  // 允许 Markdown 编辑器的 SSR 兼容
  transpilePackages: ["@uiw/react-md-editor"],
};

export default nextConfig;
