const net = require("net");
const { spawn } = require("child_process");

const reactScriptsStart = require.resolve("react-scripts/scripts/start");

const getFreePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();

    server.once("error", reject);
    server.listen({ port: 0, host: "127.0.0.1" }, () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;

      server.close((closeError) => {
        if (closeError) {
          reject(closeError);
          return;
        }

        resolve(port);
      });
    });
  });

(async () => {
  const selectedPort = await getFreePort();

  if (!selectedPort) {
    throw new Error("Unable to allocate a free port.");
  }

  console.log(`[Client] Using port ${selectedPort}.`);

  const child = spawn(process.execPath, [reactScriptsStart], {
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: String(selectedPort),
    },
  });

  child.on("error", (error) => {
    console.error(`[Client] Failed to start frontend: ${error.message}`);
    process.exit(1);
  });

  child.on("close", (code) => {
    process.exit(code ?? 0);
  });
})().catch((error) => {
  console.error(`[Client] Unable to start frontend: ${error.message}`);
  process.exit(1);
});
