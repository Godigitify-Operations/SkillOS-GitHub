import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Emit `.next/standalone` — a self-contained server plus only the `node_modules` the traced
   * routes actually reach.
   *
   * This is what the App Service deployment ships. The alternative, uploading the whole project and
   * letting Oryx run the install and build on the server, spends a single shared B1 worker's CPU on
   * work an agent already did and turns every deploy into a build that can fail in production.
   * Building on the agent and shipping the result means the server only ever starts a process,
   * which is also why the app's startup command is `node server.js` rather than `next start` —
   * `next` itself is not in the standalone output.
   *
   * `server.js` does NOT copy `public/` or `.next/static/`; the pipeline does that after the build.
   * Miss it and the site serves HTML with no CSS and no images rather than failing outright.
   */
  output: "standalone",

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.blob.core.windows.net",
        pathname: "/**",
      },
    ],
  },

  /**
   * `www.techlearns.com` → `https://techlearns.com`, same path, same query, 308.
   *
   * One canonical origin: the site's browser code calls the API directly, and `Cors:AllowedOrigins`
   * (backend stage, `pipelines/vars/prod.yml`) lists the apex and the `azurewebsites.net` hostname
   * — not `www`. Redirecting at the edge of the Node process means the app is never *served* on the
   * `www` origin, so no authenticated call is ever made from it and no second CORS entry is needed.
   *
   * This only fires if the request reaches this server, which means `www.techlearns.com` must be
   * bound as a custom domain (with a managed certificate) on `app-skillos-web-prod-cin`.
   * Unbound, the hostname 404s at App Service's front end and this rule is dead code — harmless,
   * but not a redirect. There is no App Service rules engine on this plan to do it a layer earlier.
   *
   * The `has` value is matched as `^…$` regex, so the dots are escaped: unescaped, `.` would also
   * match `wwwXtechlearns.com`. Next lowercases the `Host` header and strips the port first, so a
   * lowercase, port-less value is the whole match. `/:path*` takes zero or more segments, so `/`
   * redirects too, and query strings are carried over by Next without being named here.
   */
  async redirects() {
    return [
      {
        source: "/forget-password",
        destination: "/forgot-password",
        permanent: true,
      },
      {
        source: "/students",
        destination: "/dashboard",
        permanent: true,
      },
      {
        source: "/students/:path*",
        destination: "/:path*",
        permanent: true,
      },
      {
        // Manage Learners was renamed Manage Students (menu 107's route moved with it).
        source: "/admin/learners",
        destination: "/admin/students",
        permanent: true,
      },
      {
        source: "/explore/universities",
        destination: "/universities",
        permanent: true,
      },
      {
        source: "/explore/universities/:path*",
        destination: "/universities/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www\\.skillos\\.com" }],
        destination: "https://techlearns.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
