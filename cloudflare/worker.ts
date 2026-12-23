// Cloudflare Worker entrypoint for the Get Mchongo application.
// The application itself runs unchanged in the Docker-based Cloudflare Container.
// @ts-nocheck -- Cloudflare generates the Container runtime types during deployment.

const APP_PORT = 3000;
const STARTUP_TIMEOUT_MS = 120_000;
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

export class GetMchongoContainer extends DurableObject {
  private starting: Promise<void> | undefined;
  private monitoring: Promise<void> | undefined;

  constructor(ctx, env) {
    super(ctx, env);
    if (ctx.container?.running) {
      ctx.blockConcurrencyWhile(() => ctx.container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS));
      this.observeExit();
    }
  }

  async fetch(request) {
    this.starting ??= this.startAndWaitForPort().finally(() => {
      this.starting = undefined;
    });
    await this.starting;

    const url = new URL(request.url);
    url.protocol = "http:";
    url.host = "container";
    const forwarded = new Request(url, request);
    forwarded.headers.delete("host");
    return this.ctx.container.getTcpPort(APP_PORT).fetch(forwarded);
  }

  async startAndWaitForPort() {
    const container = this.ctx.container;
    if (!container.running) {
      container.start({
        image: container.images.base,
        instance: "lite",
        enableInternet: true,
        env: {
          NODE_ENV: "production",
          PORT: String(APP_PORT),
          // These values are supplied as Worker secrets/vars and are passed only
          // to the private application container at startup.
          DATABASE_URL: this.env.DATABASE_URL,
          ADMIN_PASSWORD: this.env.ADMIN_PASSWORD,
          MEMBER_SESSION_SECRET: this.env.MEMBER_SESSION_SECRET,
          RECRUITER_SESSION_SECRET: this.env.RECRUITER_SESSION_SECRET,
          PUBLIC_SITE_ORIGIN: this.env.PUBLIC_SITE_ORIGIN,
          UPLOAD_DIR: "/data/uploads",
          SMTP_HOST: this.env.SMTP_HOST,
          SMTP_PORT: this.env.SMTP_PORT,
          SMTP_SECURE: this.env.SMTP_SECURE,
          SMTP_USER: this.env.SMTP_USER,
          SMTP_PASSWORD: this.env.SMTP_PASSWORD,
          SMTP_FROM_EMAIL: this.env.SMTP_FROM_EMAIL,
          SMTP_FROM_NAME: this.env.SMTP_FROM_NAME,
        },
      });
    }

    this.observeExit();
    await container.setInactivityTimeout(INACTIVITY_TIMEOUT_MS);

    const port = container.getTcpPort(APP_PORT);
    const deadline = Date.now() + STARTUP_TIMEOUT_MS;
    while (Date.now() < deadline) {
      try {
        const response = await port.fetch("http://container/api/health", {
          signal: AbortSignal.timeout(2_000),
        });
        await response.body?.cancel();
        if (response.ok) return;
      } catch {
        // The container may still be installing its runtime or starting Node.
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error("Get Mchongo container did not become ready on port 3000");
  }

  observeExit() {
    if (this.monitoring) return;
    this.monitoring = this.ctx.container
      .monitor()
      .then(() => console.log("Get Mchongo container exited"))
      .catch(error => console.error("Get Mchongo container failed", error))
      .finally(() => {
        this.monitoring = undefined;
      });
    this.ctx.waitUntil(this.monitoring);
  }
}

export default {
  async fetch(request, env) {
    const id = env.GET_MCHONGO_CONTAINER.idFromName("production");
    return env.GET_MCHONGO_CONTAINER.get(id).fetch(request);
  },
};
